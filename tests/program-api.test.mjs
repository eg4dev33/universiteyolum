import assert from 'node:assert/strict'
import test from 'node:test'
import handler from '../api/yok-programs.mjs'
test('API sends only selected cities upstream and rejects out-of-region rows', async () => {
 const original = globalThis.fetch
 const sent = []
 globalThis.fetch = async (url, init) => {
   let body
   if (url.endsWith('universite-programlar')) body = [{birimGrupAdi:'Bilgisayar',birimGrupId:1}]
   else if (url.endsWith('universite-iller')) body = [{ilAdi:'Ankara',ilKodu:6},{ilAdi:'Konya',ilKodu:42}]
   else {
     sent.push(JSON.parse(init.body).filters.ilKodu)
     body={yil:2026,totalPages:1,content:[6,42,65].map(code=>({kilavuzKodu:code,uniIlKodu:code,universiteId:code,universiteAdi:'TEST ÜNİVERSİTESİ',universiteTuru:'DEVLET',ilAdi:code===6?'Ankara':code===42?'Konya':'Van',birimAdi:'Bilgisayar'}))}
   }
   return {ok:true,json:async()=>body}
 }
 try {
   let status, result
   const res={setHeader(){},status(code){status=code;return this},json(data){result=data}}
   await handler({method:'GET',url:'/api/yok-programs?keyword=bilgisayar&city=Ankara&city=Konya',headers:{host:'localhost'}},res)
   assert.equal(status,200)
   assert.deepEqual(sent,[[6],[42]])
   assert.deepEqual(result.programs.map(p=>p.city),['Ankara','Konya'])
 } finally { globalThis.fetch=original }
})
