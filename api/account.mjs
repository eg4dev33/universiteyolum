import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { openStore } from '../server/store.mjs'

const derive = promisify(scrypt)
const digest = text => createHash('sha256').update(text).digest('hex')
const attempts = new Map()
function fail(status, message) { throw Object.assign(new Error(message), { status }) }
function allow(address) {
  const now = Date.now()
  for (const [key, slot] of attempts) if (slot.until <= now) attempts.delete(key)
  const slot = attempts.get(address) || { until: now + 600000, count: 0 }
  if (++slot.count > 20) fail(429, 'Çok fazla deneme. Bir süre sonra tekrar dene.')
  attempts.set(address, slot)
}
async function readBody(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) fail(415, 'JSON bekleniyor.')
  let body = req.body
  if (body === undefined) {
    const parts = []
    let size = 0
    for await (const part of req) {
      size += part.length
      if (size > 32768) fail(413, 'Kayıt çok büyük.')
      parts.push(part)
    }
    body = Buffer.concat(parts).toString('utf8')
  }
  if (Buffer.byteLength(typeof body === 'string' ? body : JSON.stringify(body)) > 32768) fail(413, 'Kayıt çok büyük.')
  try { if (typeof body === 'string') body = JSON.parse(body) } catch { fail(400, 'Geçersiz JSON.') }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Geçersiz kayıt.')
  return body
}
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date())
function validList(value, limit, maxLength) {
  return Array.isArray(value) && value.length <= limit && value.every(s => typeof s === 'string' && s.length <= maxLength)
}
export default async function handler(req, res) {
  const send = (status, data) => {
    res.statusCode = status
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Cache-Control','no-store')
    res.end(JSON.stringify(data))
  }
  try {
    if (process.env.VERCEL) return send(503, { error: 'Hesap hizmeti henüz yayına hazır değil. Favorilerini ve test raporunu bu tarayıcıda kullanabilirsin.' })
    const action = new URL(req.url,'http://localhost').searchParams.get('action') || 'session'
    const write = !['session','events','overview'].includes(action)
    if (req.method !== (write ? 'POST' : 'GET')) fail(405,'İstek yöntemi uygun değil.')
    if (write && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403,'Kaynak doğrulanamadı.')
    const db = openStore()
    if (action === 'events') return send(200, db.prepare('SELECT * FROM events WHERE day >= ? ORDER BY day, title').all(today()))
    const token = /(?:^|;\s*)ur_session=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
    const user = token && db.prepare('SELECT m.id,m.username,m.role FROM members m JOIN sessions s ON s.member=m.id WHERE s.token=? AND s.expires>?').get(digest(token), Date.now())
    const notebook = member => {
      const row = db.prepare('SELECT revision,document FROM notebooks WHERE member=?').get(member)
      return row ? { revision: row.revision, ...JSON.parse(row.document) } : { revision: 0, favorites: [], summary: [] }
    }
    if (action === 'session') return send(200,user ? { user, notebook: notebook(user.id) } : {user:null})
    const secure = req.socket?.encrypted || process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https'
    const cookie = (value, age) => res.setHeader('Set-Cookie', 'ur_session='+value+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(secure ? '; Secure' : ''))
    if (action === 'login' || action === 'register') {
      allow(req.socket.remoteAddress || 'local')
      const body = await readBody(req)
      const username = String(body.username || '').trim().toLowerCase()
      if (!/^[a-z0-9_-]{3,32}$/.test(username) || typeof body.password !== 'string' || body.password.length < 10 || body.password.length > 128) fail(400,'3–32 karakterlik kullanıcı adı ve 10–128 karakterlik parola gir.')
      let member = db.prepare('SELECT * FROM members WHERE username=?').get(username)
      const salt = action === 'register' ? randomBytes(16).toString('hex') : member?.salt || '00000000000000000000000000000000'
      const hash = await derive(body.password,salt,64)
      if (action === 'register') {
        const row = db.prepare('INSERT INTO members(username,salt,digest) VALUES(?,?,?) ON CONFLICT(username) DO NOTHING').run(username,salt,hash.toString('hex'))
        if (!row.changes) fail(409,'Bu kullanıcı adı kullanılıyor.')
        member = { id: Number(row.lastInsertRowid), username, role:'student' }
      } else if (!member || !timingSafeEqual(hash,Buffer.from(member.digest,'hex'))) fail(401,'Kullanıcı adı veya parola hatalı.')
      const session = randomBytes(32).toString('hex')
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
      if (token) db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token))
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session),member.id,Date.now()+604800000)
      cookie(session,604800)
      return send(200,{user:{id:member.id,username,role:member.role},notebook:notebook(member.id)})
    }
    if (!user) fail(401,'Oturum açmalısın.')
    if (action === 'logout') {
      db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token))
      cookie('',0)
      return send(200,{user:null})
    }
    if (action === 'save') {
      const { revision, favorites, summary } = await readBody(req)
      if (!Number.isSafeInteger(revision) || revision < 0 || !validList(favorites,300,100) || !validList(summary,32,900)) fail(400,'Defter biçimi geçersiz.')
      const document = JSON.stringify({ favorites:[...new Set(favorites)], summary })
      const saved = revision === 0
        ? db.prepare('INSERT INTO notebooks VALUES(?,1,?) ON CONFLICT(member) DO NOTHING').run(user.id,document)
        : db.prepare('UPDATE notebooks SET document=?,revision=revision+1 WHERE member=? AND revision=?').run(document,user.id,revision)
      if (!saved.changes) fail(409,'Defter başka bir oturumda güncellendi. Yeniden yükle.')
      return send(200,{user, notebook:notebook(user.id)})
    }
    if (user.role !== 'admin') fail(403,'Yönetici yetkisi gerekiyor.')
    if (action === 'overview') return send(200,{ members:db.prepare('SELECT COUNT(*) AS n FROM members').get().n, events:db.prepare('SELECT * FROM events ORDER BY day DESC').all() })
    if (action === 'publish') {
      const {title,institution,day,source} = await readBody(req)
      if (![title,institution].every(t => typeof t === 'string' && t.trim().length > 1 && t.length <= 160) || typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10)!==day || day < today()) fail(400,'Başlık, kurum ve gelecek tarih gerekli.')
      if (typeof source !== 'string' || source.length>1600 || !URL.canParse(source)) fail(400,'Kaynak bağlantısını kontrol et.')
      const url = new URL(source)
      if (url.protocol !== 'https:' || !url.hostname.endsWith('.edu.tr') || url.username || url.password) fail(400,'Üniversitenin resmî edu.tr bağlantısını kullan.')
      db.prepare('INSERT INTO events(title,institution,day,source) VALUES(?,?,?,?) ON CONFLICT(source) DO UPDATE SET title=excluded.title,institution=excluded.institution,day=excluded.day').run(title.trim(),institution.trim(),day,url.href)
      return send(200,{ok:true})
    }
    if (action === 'unpublish') {
      const { id } = await readBody(req)
      if (!Number.isSafeInteger(id)) fail(400,'Etkinlik seç.')
      db.prepare('DELETE FROM events WHERE id=?').run(id)
      return send(200,{ok:true})
    }
    fail(404,'İşlem bulunamadı.')
  } catch (error) {
    return send(error.status || 503,{error:error.status ? error.message : 'Hesap servisine şu anda ulaşılamıyor.'})
  }
}
