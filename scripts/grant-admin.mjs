import { openStore } from '../server/store.mjs'
const username = process.argv[2]?.toLowerCase()
if (!username) throw Error('Kullanım: node scripts/grant-admin.mjs kullanıcı_adı')
const result = openStore().prepare("UPDATE members SET role='admin' WHERE username=?").run(username)
if (!result.changes) throw Error('Kayıtlı kullanıcı bulunamadı.')
console.log('Yönetici rolü tanımlandı.')
