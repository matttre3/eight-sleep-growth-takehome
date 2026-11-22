// Optional zero-dependency browser regression. Start npm run dev first; Node 22+.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
if (typeof WebSocket === 'undefined') throw Error('This optional browser check requires Node 22+.')
const executable = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(path => path && existsSync(path))
if (!executable) throw Error('Set CHROME_PATH to an installed Chrome/Chromium executable.')
const profile = mkdtempSync(join(tmpdir(), 'seven-sleep-smoke-'))
const child = spawn(executable, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
let socket
try {
 const url = await new Promise((resolve, reject) => {
  let text = ''; const timeout = setTimeout(() => reject(Error('Browser launch timed out')), 15000)
  child.stderr.on('data', chunk => { text += chunk; const found = text.match(/DevTools listening on (ws:\/\/\S+)/); if (found) { clearTimeout(timeout); resolve(found[1]) } })
  child.on('exit', () => { clearTimeout(timeout); reject(Error('Browser exited before startup')) })
 })
 socket = new WebSocket(url)
 await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
 let sequence = 0; const pending = new Map()
 socket.onmessage = message => { const data = JSON.parse(String(message.data)); const request = pending.get(data.id); if (request) { clearTimeout(request.timer); pending.delete(data.id); if (data.error) request.reject(Error(data.error.message)); else request.resolve(data.result) } }
 const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++sequence; const timer = setTimeout(() => { pending.delete(id); reject(Error(`CDP timeout: ${method}`)) }, 15000); pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })) })
 const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
 const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
 const call = (method, params) => send(method, params, sessionId)
 const evaluate = async (fn, arg) => { const result = await call('Runtime.evaluate', { expression: `(${fn.toString()})(${arg === undefined ? '' : JSON.stringify(arg)})`, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? 'Browser exception'); return result.result.value }
 const wait = async (label, fn, timeout = 5000) => { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(fn)) return; await new Promise(resolve => setTimeout(resolve, 100)) } throw Error(label) }
 await call('Page.enable'); await call('Runtime.enable')
 await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
 await call('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: () => true });
  try { localStorage.setItem('ss_anon_id', '44444444-1111-4111-8111-111111111111') } catch {}
  const original = window.fetch.bind(window); window.__smoke = { events: [], visible: false, mode: 'ok', documentId: crypto.randomUUID() };
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__smoke.visible ? 'visible' : 'hidden' });
  Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => window.__smoke.visible });
  window.fetch = (url, options = {}) => {
   if (String(url).includes('/api/collect')) { window.__smoke.events.push(JSON.parse(options.body)); if (window.__smoke.mode === 'hang') { window.__smoke.mode = 'ok'; return new Promise(() => {}) } return Promise.resolve(new Response('{"ok":true}', {status:200})) }
   return original(url, options);
  };
 })();` })
 const base = process.env.PREVIEW_URL ?? 'http://localhost:5173/'
 await call('Page.navigate', { url: base + '?utm_source=meta%2Finstagram&utm_medium=paid_social&utm_campaign=Smoke+test&utm_content=A&utm_term=cover' })
 await wait('Page did not boot', () => !!document.querySelector('.email-signup'))
 await wait('Page view missing', () => window.__smoke.events.some(event => event.event === 'page_view'))
 await wait('Experiment enrollment missing', () => window.__smoke.events.some(event => event.event === 'experiment_eligible'))
 if (!await evaluate(() => !!document.querySelector('.purchase-reassurance'))) throw Error('Assigned variant not present on initial render')
 if (!await evaluate(() => !window.__smoke.events.some(event => event.event === 'experiment_exposure'))) throw Error('Off-screen or background experiment exposure')
 await new Promise(resolve => setTimeout(resolve, 300))
 if (!await evaluate(() => window.__smoke.events.filter(event => event.event === 'page_view').length === 1)) throw Error('Duplicate page view')
 if (!await evaluate(() => window.__smoke.events.find(event => event.event === 'page_view').attribution.campaign === 'Smoke test')) throw Error('Incomplete attribution')
 if (!await evaluate(() => !window.__smoke.events.some(event => event.event === 'email_form_view'))) throw Error('Off-screen form exposure')
 await evaluate(() => document.querySelector('.comparison-mobile [role="combobox"]').click())
 await wait('Comparison options missing', () => document.querySelectorAll('.comparison-mobile [role="option"]').length === 2)
 await evaluate(() => document.querySelectorAll('.comparison-mobile [role="option"]')[1].click())
 await wait('Comparison selection did not update', () => document.querySelector('.comparison-mobile .ui-select-value').textContent === 'Smart mattress')
 if (!await evaluate(async () => {
  const { comparison } = await import('/src/content.ts')
  const pairs = [...document.querySelectorAll('.comparison-pair')]
  return document.querySelector('.comparison-reference strong').textContent === 'Drift Pro' && pairs.length === 8 && pairs.every((pair,index) => {
   const values = [...pair.querySelectorAll('dd strong')].map(node=>node.textContent)
   return values[0]===comparison.rows[index].values[0] && values[1]===comparison.rows[index].values[2]
  }) && [...document.querySelectorAll('.comparison-table tbody tr')].every((tr,index)=>[...tr.querySelectorAll('td')].every((td,product)=>td.textContent===comparison.rows[index].values[product]))
 })) throw Error('Comparison values or fixed reference changed')
 await evaluate(() => { history.replaceState({}, '', '/'); window.__smoke.visible = true; document.dispatchEvent(new Event('visibilitychange')); document.querySelectorAll('.tab')[1].click(); document.querySelector('.card').click(); document.querySelector('.email-signup').scrollIntoView({ behavior: 'instant', block: 'center' }) })
 await wait('Form exposure missing', () => window.__smoke.events.some(event => event.event === 'email_form_view'), 4000)
 await wait('Interaction missing', () => window.__smoke.events.some(event => event.event === 'profile_interaction'))
 if (!await evaluate(() => window.__smoke.events.filter(event => event.event === 'profile_interaction').every(event => event.attribution.campaign === 'Smoke test' && Object.keys(event.props).join() === 'action'))) throw Error('Attribution or profile minimization regressed')
 await evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
 await wait('Scroll reach missing', () => window.__smoke.events.some(event => event.event === 'scroll_depth' && event.props.percent === 100))
 await evaluate(() => { window.__smoke.mode = 'hang' })
 await evaluate(async () => { const { track } = await import('/src/lib/analytics.ts'); void track('cta_click', { placement: 'nav' }); void track('feature_change', { feature: 'sound' }) })
 await wait('Parallel event blocked', () => window.__smoke.events.some(event => event.event === 'feature_change' && event.props.feature === 'sound'))
 await wait('Timeout not diagnosed', async () => !!(await import('/src/lib/analytics.ts')).getAnalyticsDiagnostics().counts.request_timeout, 7500)
 await wait('Retry missing', () => { const calls = window.__smoke.events.filter(event => event.event === 'cta_click' && event.props.placement === 'nav'); return calls.length >= 2 && calls[0].event_id === calls[1].event_id }, 4000)
 await evaluate(() => document.querySelector('.purchase-reassurance').scrollIntoView({ behavior: 'instant', block: 'center' }))
 await wait('Actual reassurance exposure missing', () => window.__smoke.events.some(event => event.event === 'experiment_exposure'))
 const enrollmentId = await evaluate(() => window.__smoke.events.find(event => event.event === 'experiment_eligible').event_id)
 if (!await evaluate(() => window.__smoke.events.filter(event => event.event === 'experiment_exposure').length === 1)) throw Error('Duplicate experiment exposure')
 // Reproduce the tall-element threshold gap in a real layout, then a short viewport.
 await evaluate(async () => {
  const { observeQualifiedView } = await import('/src/lib/qualifiedView.ts')
  const element = document.createElement('div'); element.style.cssText = 'height:3000px;width:300px;margin:0 24px'; document.body.append(element)
  window.__smoke.geometry = { element, count: 0 }
  window.__smoke.geometry.stop = observeQualifiedView(element, () => { window.__smoke.geometry.count++ })
  window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 470, behavior: 'instant' })
 })
 await new Promise(resolve => setTimeout(resolve, 1100))
 if (!await evaluate(() => window.__smoke.geometry.count === 0)) throw Error('Tall section qualified before enough was visible')
 await evaluate(() => window.scrollBy({ top: 50, behavior: 'instant' }))
 await wait('Tall section missed qualification between fixed observer thresholds', () => window.__smoke.geometry.count === 1)
 await evaluate(async () => {
  const fixture = window.__smoke.geometry; fixture.stop(); fixture.element.style.height = '900px'; fixture.count = 0
  fixture.stop = (await import('/src/lib/qualifiedView.ts')).observeQualifiedView(fixture.element, () => { fixture.count++ }, 1)
  window.scrollTo({ top: window.scrollY + fixture.element.getBoundingClientRect().top - 65, behavior: 'instant' })
 })
 await new Promise(resolve => setTimeout(resolve, 1100))
 if (!await evaluate(() => window.__smoke.geometry.count === 0)) throw Error('Partial tall treatment counted as complete exposure')
 await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 1100, deviceScaleFactor: 1, mobile: false })
 await wait('Resize did not requalify the now fully visible treatment', () => window.__smoke.geometry.count === 1)
 await evaluate(async () => {
  const fixture = window.__smoke.geometry; fixture.stop(); fixture.count = 0
  fixture.stop = (await import('/src/lib/qualifiedView.ts')).observeQualifiedView(fixture.element, () => { fixture.count++ }, 1)
  document.querySelector('.nav-cart').click()
 })
 await wait('Cart dialog did not open', () => document.querySelector('.cart-panel').open)
 await new Promise(resolve => setTimeout(resolve, 1100))
 if (!await evaluate(() => window.__smoke.geometry.count === 0)) throw Error('Modal-covered content counted as exposure')
 await evaluate(() => document.querySelector('.cart-close').click())
 await wait('Closing modal did not requalify visible content', () => window.__smoke.geometry.count === 1)
 await evaluate(() => { window.__smoke.geometry.stop(); window.__smoke.geometry.element.remove() })
 await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
 // Optional artifacts are from an isolated mocked browser, never the user's cart.
 if (process.env.SCREENSHOT_DIR) {
  mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true })
  for (const width of [1440,390,320]) {
   await call('Emulation.setDeviceMetricsOverride', { width, height: width===1440?1000:844, deviceScaleFactor: 1, mobile: false })
   await evaluate(() => { document.querySelectorAll('.tier')[1].click(); document.querySelectorAll('.size')[1].click(); document.querySelector('.configurator-summary').scrollIntoView({behavior:'instant',block:'start'}) })
   await new Promise(resolve => setTimeout(resolve,150))
   if (!await evaluate(() => document.documentElement.scrollWidth <= innerWidth)) throw Error(`Horizontal overflow at ${width}`)
   const {data} = await call('Page.captureScreenshot', {format:'png'})
   writeFileSync(join(process.env.SCREENSHOT_DIR,`pricing-reassurance-${width}.png`), Buffer.from(data,'base64'))
  }
 }
 const previousDocument = await evaluate(() => window.__smoke.documentId)
 await call('Page.reload')
 const reloadStart = Date.now()
 while (await evaluate(() => window.__smoke?.documentId) === previousDocument) {
  if (Date.now()-reloadStart > 5000) throw Error('Reload did not replace the document')
  await new Promise(resolve=>setTimeout(resolve,100))
 }
 await wait('Enrollment missing after reload', () => window.__smoke?.events.some(event => event.event === 'experiment_eligible'))
 if (!await evaluate(() => !!document.querySelector('.purchase-reassurance'))) throw Error('Variant changed on reload')
 if (enrollmentId !== await evaluate(() => window.__smoke.events.find(event => event.event === 'experiment_eligible').event_id)) throw Error('Enrollment ID changed on reload')
 await call('Page.navigate',{url:base+'?preview_pricing=control'})
 await wait('Control preview did not boot',()=>!!document.querySelector('#pricing button') && !document.querySelector('.purchase-reassurance'))
 await new Promise(resolve=>setTimeout(resolve,150))
 if (!await evaluate(()=>!document.querySelector('.purchase-reassurance') && window.__smoke.events.length===0)) throw Error('Preview changed the analytics population')
 if (!await evaluate(async()=> (await (await import('/src/lib/analytics.ts')).getVisitorContext()).anon_id !== '44444444-1111-4111-8111-111111111111')) throw Error('Preview subscriptions could join an enrolled visitor')
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('Blocked storage fixture')}});`})
 await call('Page.navigate',{url:base})
 await wait('Blocked-storage fallback did not boot',()=>window.__smoke?.events.some(event=>event.event==='page_view'))
 if (!await evaluate(()=>!document.querySelector('.purchase-reassurance') && !window.__smoke.events.some(event=>event.event.startsWith('experiment_')))) throw Error('Unstable identity entered the experiment')
 console.log('PASS browser regression: comparison values/selector/fixed reference, page view, attribution, qualified views including tall sections/short viewports/resize/modal occlusion, scroll, privacy, retry, experiment assignment/reload, off-screen exclusion, real exposure, isolated preview and blocked-storage control. Collector responses were mocked; no contacts were submitted.')
 await send('Target.closeTarget', { targetId })
} finally {
 socket?.close(); child.kill('SIGKILL')
 await new Promise(resolve => setTimeout(resolve, 200))
 rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
