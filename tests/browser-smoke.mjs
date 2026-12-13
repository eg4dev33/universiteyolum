import assert from 'node:assert/strict'

const tabs = await (await fetch('http://127.0.0.1:9334/json/list')).json()
const tab = tabs.find(item => ['http://127.0.0.1:5173/', 'http://127.0.0.1:4173/'].includes(item.url))
assert.ok(tab, 'Özel test profilinde yerel uygulamayı açın.')
const socket = new WebSocket(tab.webSocketDebuggerUrl)
await new Promise(resolve => { socket.onopen = resolve })
let sequence = 0
const pending = new Map()
const errors = []
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text)
  if (message.id) {
    pending.get(message.id)?.(message)
    pending.delete(message.id)
  }
}
function call(method, params = {}) {
  return new Promise(resolve => {
    pending.set(++sequence, resolve)
    socket.send(JSON.stringify({ id: sequence, method, params }))
  })
}
async function evaluate(expression) {
  const { result } = await call('Runtime.evaluate', { expression, returnByValue: true })
  assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description)
  return result.result.value
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function click(selector) {
  await evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()')
  await wait(110)
}
try {
  await call('Runtime.enable')
  await call('Page.navigate', { url: 'http://127.0.0.1:4173/' })
  for (let attempt = 0; attempt < 50; attempt++) { if (await evaluate("!!document.querySelector('.chapter')")) break; await wait(100) }
  console.log(await evaluate('document.title'), await evaluate('document.body.innerText.slice(0,180)'))
  for (const width of [360, 390, 768, 1024, 1366, 1440, 1920]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 840, deviceScaleFactor: 1, mobile: false })
    await wait(100)
    assert.ok(await evaluate('document.documentElement.scrollWidth') <= width)
    assert.equal(await evaluate("document.querySelectorAll('.chapter').length"), 9)
    assert.ok(await evaluate("document.querySelector('.campus-photo img').naturalWidth"))
    const right = await evaluate("document.querySelector('.header-actions').getBoundingClientRect().right")
    assert.ok(right <= width, 'Başlık taşıyor: ' + width + ' / ' + right)
    console.log(width + 'px OK')
  }
  await click('.chapter-1 .story-list button')
  assert.equal(await evaluate("document.querySelector('.directory-tools select').value"), 'İstanbul')
  await click('.save-button')
  await click('.compare-toggle')
  await click('.compare-bar button')
  assert.ok(await evaluate("document.querySelector('.compare-card') !== null"))
  await click('.brand')
  await click('.chapter-2 .program-index button')
  assert.equal(await evaluate("document.querySelectorAll('.department-card').length"), 1)
  await click('.brand')
  await click('.chapter-7 .story-list button')
  assert.equal(await evaluate("document.querySelectorAll('.assistant-message').length"), 3)
  await click('.assistant-panel header button')
  await click('.sample-question button')
  assert.ok(await evaluate("document.querySelector('textarea') !== null"))
  await click('.quiz-exit-link')
  await click('.header-actions .nav-quiz')
  assert.ok(await evaluate("document.querySelector('textarea') !== null"), 'Taslak kaldığı sorudan açılmalı')
  await click('.quiz-exit-link')
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 840, deviceScaleFactor: 1, mobile: true })
  await click('.menu-toggle')
  assert.equal(await evaluate("document.querySelector('.menu-toggle').getAttribute('aria-expanded')"), 'true')
  await click('.main-nav .nav-link.mobile-theme-toggle')
  assert.ok(await evaluate("document.querySelector('.page-intro').innerText.includes('KAYDETTİKLERİN')"))
  await click('.brand')
  for (const theme of ['midnight','light','warm']) {
    await evaluate("document.querySelectorAll('.header-actions .theme-options button')["+ ['warm','midnight','light'].indexOf(theme) +"].click()")
    await wait(80)
    assert.equal(await evaluate('document.documentElement.dataset.theme'), theme)
  }
  await click('.sample-question button')
  for (let step = 0; step < 40 && await evaluate("!!document.querySelector('.quiz-question')"); step++) {
    const mode = await evaluate("document.querySelector('.quiz-question textarea') ? 'text' : document.querySelector('.quiz-question select') ? 'select' : 'option'")
    if (mode === 'text') {
      await evaluate("var field=document.querySelector('textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,'Üniversitede araştırma ve uygulama olanaklarını karşılaştırmak istiyorum.'); field.dispatchEvent(new Event('input',{bubbles:true}))")
      await click('.quiz-text-answer button')
    } else if (mode === 'select') {
      await evaluate("var field=document.querySelector('.quiz-question select'); field.selectedIndex=1; field.dispatchEvent(new Event('change',{bubbles:true}))")
      await click('.quiz-select-answer button')
    } else {
      await click('.quiz-options button')
    }
  }
  assert.ok(await evaluate("!!document.querySelector('.report-complete')"), 'Tamamlanan testin raporu açılmalı')
  for (let attempt = 0; attempt < 120 && await evaluate("!!document.querySelector('.program-search-status')"); attempt++) await wait(250)
  assert.ok(await evaluate("!!document.querySelector('.recommendation-slide')"), 'Canlı program önerisi görünmeli')
  console.log('PASS · tam test, kayıtlı rapor, canlı program önerisi')
  assert.deepEqual(errors, [])
  console.log('PASS · şehir, favori, karşılaştırma, bölüm, asistan, test, temalar')
} finally {
  socket.close()
}







