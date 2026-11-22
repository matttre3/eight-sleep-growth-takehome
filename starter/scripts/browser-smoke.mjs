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
 console.log('PASS browser regression: page view, attribution, qualified views, scroll, privacy, retry, experiment assignment/reload, off-screen exclusion, real exposure, isolated preview and blocked-storage control. Collector responses were mocked; no contacts were submitted.')
 await send('Target.closeTarget', { targetId })
} finally {
 socket?.close(); child.kill('SIGKILL')
 await new Promise(resolve => setTimeout(resolve, 200))
 rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
