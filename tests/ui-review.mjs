import { writeFileSync, mkdirSync } from 'node:fs'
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
  await call('Page.navigate', { url:'http://127.0.0.1:4173/' })
  await wait(1300)
  mkdirSync('project-docs/redesign/screenshots',{recursive:true})
  for (const theme of ['warm','midnight','light']) {
    await evaluate("document.querySelectorAll('.header-actions .theme-options button')[" + ['warm','midnight','light'].indexOf(theme) + "].click()")
    for (const width of [360,390,768,1024,1366,1440,1920]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
      await wait(150)
      await evaluate("scrollTo({top:0,behavior:'instant'})")
      await wait(120)
      const overflow=await evaluate("Array.from(document.querySelectorAll('.chapter h1,.chapter h2,.chapter button,.header-actions,.program-index,.sample-question')).filter(el=>{const r=el.getBoundingClientRect();return r.width && (r.right>innerWidth+1||r.left< -1)}).map(el=>el.className||el.tagName)")
      assert.deepEqual(overflow,[],theme+' '+width+' overflow')
      assert.equal(await evaluate("document.querySelectorAll('.chapter').length"),9)
      if (width===390 || width===1440) {
        const shot=await call('Page.captureScreenshot',{format:'png'})
        writeFileSync('project-docs/redesign/screenshots/'+theme+'-'+width+'.png',Buffer.from(shot.result.data,'base64'))
      }
    }
    console.log(theme+' · 7 sizes passed')
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
  await evaluate("document.querySelector('.header-actions .theme-select summary').focus()")
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  assert.equal(await evaluate("document.querySelector('.header-actions .theme-select').open"),true)
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  assert.equal(await evaluate("document.querySelector('.header-actions .theme-select').open"),false)
  assert.equal(await evaluate("document.activeElement.matches('.theme-select summary')"),true)
  await evaluate("document.querySelectorAll('.header-actions .theme-options button')[0].click()")
  for (const index of [1,2,3,4,5,6,7,8]) {
    await evaluate("document.querySelectorAll('.chapter')["+index+"].scrollIntoView({behavior:'instant',block:'start'})")
    await wait(160)
    const shot=await call('Page.captureScreenshot',{format:'png'})
    writeFileSync('project-docs/redesign/screenshots/chapter-'+index+'.png',Buffer.from(shot.result.data,'base64'))
  }
  await click('.chapter-current')
  assert.equal(await evaluate("document.querySelectorAll('.chapter-menu button').length"),9)
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await click('.chapter-menu button')
  await wait(150)
  assert.equal(await evaluate("document.querySelector('.chapter-current b').textContent"),'01')
  await click('.chapter-2 .program-index button')
  assert.equal(await evaluate("document.querySelectorAll('.department-card').length"),1)
  await click('.brand')
  await click('.chapter-6 .button-primary')
  assert.ok(await evaluate("document.querySelector('#campus-events-heading') !== null"))
  await click('.brand')
  await evaluate("scrollTo({top:0,behavior:'instant'})")
  await call('Emulation.setEmulatedMedia',{features:[]})
  for (const width of [390,1440]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
    await click('.chapter-1 .city-photo-row button')
    await evaluate("scrollTo({top:0,behavior:'instant'})")
    await wait(150)
    let shot=await call('Page.captureScreenshot',{format:'png'})
    writeFileSync('project-docs/redesign/screenshots/directory-'+width+'.png',Buffer.from(shot.result.data,'base64'))
    await click('.university-name-link')
    assert.ok(await evaluate("!!document.querySelector('.university-profile')"))
    await wait(120)
    shot=await call('Page.captureScreenshot',{format:'png'})
    writeFileSync('project-docs/redesign/screenshots/university-'+width+'.png',Buffer.from(shot.result.data,'base64'))
    await click('.profile-programs button')
    assert.equal(await evaluate("document.querySelectorAll('.department-card').length"),1)
    await click('.brand')
    await click('.sample-question button')
    await wait(120)
    shot=await call('Page.captureScreenshot',{format:'png'})
    writeFileSync('project-docs/redesign/screenshots/quiz-'+width+'.png',Buffer.from(shot.result.data,'base64'))
    await click('.quiz-exit-link')
    await click('.chapter-7 .question-list button')
    await wait(120)
    shot=await call('Page.captureScreenshot',{format:'png'})
    writeFileSync('project-docs/redesign/screenshots/assistant-'+width+'.png',Buffer.from(shot.result.data,'base64'))
    await click('.assistant-panel header button')
  }
  assert.deepEqual(errors,[])
  console.log('PASS keyboard theme menu, chapter navigation, reduced motion, university, department and event links; no runtime exceptions')
} finally { socket.close() }


