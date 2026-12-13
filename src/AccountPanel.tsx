import { useEffect, useState } from 'react'
import { universities } from './data'

type Notebook = { revision: number; favorites: string[]; summary: string[] }
type Session = { user: { username: string; role: string } | null; notebook?: Notebook }
type CampusEvent = { id: number; title: string; institution: string; day: string; source: string }
async function request<T>(action: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/account?action=' + action, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body), signal,
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'İşlem tamamlanamadı.')
  return data
}
function message(error: unknown) { return error instanceof Error ? error.message : 'Servise ulaşılamadı.' }

export function PublishedEvents() {
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    request<CampusEvent[]>('events', undefined, controller.signal).then(setEvents).catch(e => { if (!controller.signal.aborted) setError(message(e)) })
    return () => controller.abort()
  }, [])
  if (error) return <p role="status">Ek etkinlikler alınamadı.</p>
  if (!events.length) return null
  return <section className="account-panel"><h2>Takvime eklenen etkinlikler</h2>{events.map(e => <article key={e.id}><time dateTime={e.day}>{e.day}</time><h3>{e.title}</h3><p>{e.institution}</p><a href={e.source} target="_blank" rel="noreferrer">Resmî duyuru</a></article>)}</section>
}

function Administration() {
  const [overview, setOverview] = useState<{members:number; events:CampusEvent[]}>()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    request<NonNullable<typeof overview>>('overview',undefined,controller.signal).then(setOverview).catch(e => { if (!controller.signal.aborted) setNotice(message(e)) })
    return () => controller.abort()
  }, [])
  async function change(action: string, body: unknown) {
    setBusy(true)
    try {
      await request(action,body)
      setOverview(await request('overview'))
      setNotice('Etkinlik takvimi güncellendi.')
    } catch (e) { setNotice(message(e)) } finally { setBusy(false) }
  }
  return <section><h3>Yönetim paneli</h3>{overview && <p>{overview.members} kayıtlı öğrenci ve yönetici hesabı</p>}
    <form onSubmit={e => { e.preventDefault(); void change('publish',Object.fromEntries(new FormData(e.currentTarget))) }}>
      <label>Etkinlik adı<input required name="title" maxLength={160}/></label><label>Üniversite<input required name="institution" maxLength={160}/></label>
      <label>Tarih<input required type="date" name="day"/></label><label>Resmî duyuru bağlantısı<input required type="url" name="source"/></label>
      <button className="button-primary" disabled={busy}>Etkinliği yayımla</button>
    </form>{overview?.events.map(e => <p key={e.id}>{e.day} · {e.title} <button disabled={busy} onClick={() => void change('unpublish',{id:e.id})}>Yayından kaldır</button></p>)}<p role="status">{notice}</p></section>
}

export default function AccountPanel({favorites,summary}: { favorites:string[]; summary:string[] }) {
  const [session, setSession] = useState<Session>()
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    request<Session>('session', undefined, controller.signal).then(setSession).catch(e => { if (!controller.signal.aborted) setNotice(message(e)) })
    return () => controller.abort()
  }, [])
  async function update(action:string, payload?:unknown) {
    setBusy(true)
    try { setSession(await request<Session>(action,payload)); setNotice(action === 'save' ? 'Defter hesabına kaydedildi.' : '') }
    catch (e) { setNotice(message(e)) } finally { setBusy(false) }
  }
  return <section className="account-panel"><h2>Öğrenci hesabı</h2>{!session ? <button disabled={busy} onClick={() => void update('session')}>Oturumu kontrol et</button> : session.user ? <>
    <p>{session.user.username} olarak giriş yaptın.</p><button disabled={busy} onClick={() => void update('logout',{})}>Çıkış yap</button>
    <h3>Hesabımdaki tercih defteri</h3><p>Kaydettiğinde bu tarayıcıdaki üniversite listen ve rapor özetin hesap defterine aktarılır.</p>
    <div className="account-actions"><button className="button-primary" disabled={busy} onClick={() => void update('save',{revision:session.notebook?.revision || 0,favorites,summary})}>Güncel defterimi kaydet</button>
    <button disabled={busy} onClick={() => void update('session')}>Hesap kaydını yenile</button></div>
    {session.notebook?.revision ? <div><h4>Kaydedilen üniversiteler</h4><ul>{session.notebook.favorites.map(id => <li key={id}>{universities.find(u => u.id===id)?.name || id}</li>)}</ul><h4>Rapor özeti</h4>{session.notebook.summary.map((line,i) => <p key={i}>{line}</p>)}</div> : <p>Hesap defterin henüz boş.</p>}
    {session.user.role === 'admin' && <Administration/>}</> : <>
    <p>Tercih defterine başka bir cihazdan erişmek için kullanıcı adınla giriş yap.</p>
    <form key={String(register)} onSubmit={e => { e.preventDefault(); void update(register?'register':'login',Object.fromEntries(new FormData(e.currentTarget))) }}>
      <label>Kullanıcı adı<input name="username" required autoComplete="username" pattern="[a-zA-Z0-9_\-]{3,32}" title="3–32 harf, rakam, alt çizgi veya kısa çizgi"/></label>
      <label>Parola<input name="password" required minLength={10} maxLength={128} type="password" autoComplete={register?'new-password':'current-password'}/></label>
      <button className="button-primary" disabled={busy}>{register?'Hesap oluştur':'Giriş yap'}</button>
    </form><button className="text-link" disabled={busy} onClick={() => {setRegister(!register); setNotice('')}}>{register?'Mevcut hesabıma giriş yap':'Yeni hesap oluştur'}</button></>}
    <p role="status">{notice}</p></section>
}
