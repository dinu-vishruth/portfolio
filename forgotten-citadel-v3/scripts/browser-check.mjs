// Local Chrome fallback when the in-app Browser is unavailable. Drives a separate
// headless instance over an anonymous pipe; it never accesses a user's browser.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { cpus, platform, release, totalmem } from 'node:os';
import {createInterface} from 'node:readline';

const output = resolve(process.env.BROWSER_OUTPUT ?? 'test-results/browser'); await mkdir(output, { recursive: true });
const reducedMotion = process.env.REDUCED_MOTION === '1';
const lowGraphics = process.env.LOW_GRAPHICS === '1';
const expectCharacter=process.env.EXPECT_CHARACTER!=='0';
// The rope is the mission crossing; every full route must exercise it.
const adventureRoute = process.env.FULL_ROUTE === '1' || process.env.ADVENTURE_ROUTE === '1';
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const graphics = process.env.USE_SOFTWARE_WEBGL==='1' ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : ['--enable-unsafe-swiftshader'];
const child = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', ...graphics, '--remote-debugging-pipe', `--user-data-dir=${resolve(process.env.BROWSER_PROFILE ?? 'test-results/chrome-profile')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], windowsHide: true });
let serial = 0, buffer = '', browserLog = '', session;
const pending = new Map(), errors = [];
const requests = [];
let heldCharacterRequest;
const audioStates = [];
let mouseControl = 'not-checked';
const performanceBaseline = {
  capturedAt: new Date().toISOString(),
  conditions: {
    headless: true, browserCacheDisabled: true, networkThrottling: 'none (localhost)',
    cpuThrottling: 'none', desktopViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
    portraitViewport: { width: 390, height: 844, deviceScaleFactor: 1 },
    requestedQuality: lowGraphics ? 'LOW' : 'MEDIUM', reducedMotion,
    initialLoadingQuality: 'MEDIUM (Low is selected after initial load)',
    url: process.env.PREVIEW_URL ?? 'http://127.0.0.1:5173/',
    softwareWebglRequested: process.env.USE_SOFTWARE_WEBGL === '1',
    concurrentFunctionalQa:process.env.CONCURRENT_QA==='1',
    host: { platform: platform(), release: release(), cpu: cpus()[0]?.model ?? 'unavailable', logicalProcessors: cpus().length, memoryBytes: totalmem(), node: process.version },
    sampling: 'Rounded existing 4 Hz diagnostics immediately before screenshots; point samples, not a sustained FPS benchmark. Capture/automation overhead is included.',
  },
  loading: null,
  samples: [],
};
child.stderr.on('data', chunk => { browserLog += chunk; });
child.on('error', error => { for (const p of pending.values()) p.reject(error); });
child.on('exit', code => { for (const p of pending.values()) p.reject(new Error(`Chrome exited (${code}): ${browserLog.slice(-1200)}`)); });
child.stdio[4].on('data', chunk => {
  buffer += chunk.toString();
  let end;
  while ((end = buffer.indexOf('\0')) !== -1) {
    const message = JSON.parse(buffer.slice(0, end)); buffer = buffer.slice(end + 1);
    if (message.id && pending.has(message.id)) { const p = pending.get(message.id); pending.delete(message.id); message.error ? p.reject(new Error(JSON.stringify(message.error))) : p.resolve(message.result); }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    if (message.method === 'Fetch.requestPaused') heldCharacterRequest = message.params.requestId;
    if (message.method === 'WebAudio.contextCreated' || message.method === 'WebAudio.contextChanged') audioStates.push(message.params.context.contextState);
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  }
});
function send(method, params = {}, inPage = true) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}. ${browserLog.slice(-600)}`)); }, 25000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
    child.stdio[3].write(JSON.stringify({ id, method, params, ...(inPage && session ? { sessionId: session } : {}) }) + '\0');
  });
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  // CDP encodes -0, NaN and infinities outside `value`. Turning north commonly
  // rounds the yaw to -0; dropping it made route steering silently use undefined.
  return r.result.type === 'number' && r.result.unserializableValue !== undefined
    ? Number(r.result.unserializableValue) : r.result.value;
}
async function waitFor(expression, label, attempts = 35) { for(let i=0;i<attempts;i++){if(await evaluate(expression))return;await delay(150);}throw new Error(`Timed out: ${label}`); }
async function closeInWorldJournal() { await evaluate(`document.querySelector('[aria-label="Close field journal"]').click()`); await waitFor(`!document.querySelector('dialog[open]')&&document.activeElement?.tagName==='CANVAS'`, 'return focus to exploration'); }
async function click(text) { assert(await evaluate(`(()=>{const el=[...document.querySelectorAll('button,a')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!el)return false;el.click();return true})()`), `Missing action: ${text}`); await delay(180); }
async function facePoint(x, y, z) {
  // Exercise the actual pointer-drag look path. Pen input selects the same drag
  // handler as touch without changing Chrome's keyboard emulation state.
  const captured = await evaluate(`!!document.pointerLockElement`);
  if (captured) {
    await evaluate(`document.exitPointerLock()`);
    await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'release mouse before drag look');
    await click('Continue exploring');
  }
  try {
    for (let attempt = 0; attempt < 7; attempt++) {
      const [px, py, pz] = await playerPosition();
      const yaw = await evaluate(`Number(document.querySelector('[data-testid="look-yaw"]').textContent)`);
      const pitch = await evaluate(`Number(document.querySelector('[data-testid="look-pitch"]').textContent)`);
      const third=await evaluate(`document.querySelector('[data-testid="camera-mode"]')?.textContent==='THIRD_PERSON'`);
      const radius=Math.hypot(x-px,z-pz),shoulder=third?.32:0;
      let targetYaw = Math.atan2(px - x, pz - z)+(third?Math.asin(Math.min(.99,shoulder/Math.max(radius,.01))):0);
      let targetPitch = Math.max(third?-.45:-1.25, Math.min(third?1.1:1.25, Math.atan2(py + (third?.48:.745) - y, Math.sqrt(Math.max(.01,radius*radius-shoulder*shoulder)))));
      if(attempt>0&&third){
        // Closed-loop aim from the diagnostics' actual lens, including camera
        // compression against a wall. The full-distance shoulder formula alone
        // cannot predict that parallax. This still drives ordinary pointer input.
        const [ex,ey,ez]=await evaluate(`document.querySelector('[data-testid="camera-position"]').textContent.split(',').map(Number)`);
        const tx=px+Math.cos(yaw)*.32-Math.sin(yaw)*Math.cos(pitch)*1.1;
        const ty=py+.48-Math.sin(pitch)*1.1,tz=pz-Math.sin(yaw)*.32-Math.cos(yaw)*Math.cos(pitch)*1.1;
        const actualYaw=Math.atan2(ex-tx,ez-tz),actualPitch=Math.atan2(ey-ty,Math.hypot(tx-ex,tz-ez));
        const wantedYaw=Math.atan2(ex-x,ez-z),wantedPitch=Math.atan2(ey-y,Math.hypot(x-ex,z-ez));
        targetYaw=yaw+Math.atan2(Math.sin(wantedYaw-actualYaw),Math.cos(wantedYaw-actualYaw));
        targetPitch=Math.max(-.45,Math.min(1.1,pitch+wantedPitch-actualPitch));
      }
      const dyaw = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
      const dpitch = targetPitch - pitch;
      if (Math.abs(dyaw) < .012 && Math.abs(dpitch) < .012){if(attempt>0||!third)return;await delay(300);continue;}
      const chunks = Math.ceil(Math.max(Math.abs(dyaw / .0022) / 280, Math.abs(dpitch / .0022) / 160));
      for (let i = 0; i < chunks; i++) {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 450, pointerType: 'pen' });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 720, y: 450, pointerType: 'pen', button: 'left', buttons: 1, clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720 - dyaw / .0022 / chunks, y: 450 + dpitch / .0022 / chunks, pointerType: 'pen', button: 'left', buttons: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 720 - dyaw / .0022 / chunks, y: 450 + dpitch / .0022 / chunks, pointerType: 'pen', button: 'left', buttons: 0, clickCount: 1 });
      }
      await delay(300);
    }
    const status = await evaluate(`({yaw:document.querySelector('[data-testid="look-yaw"]')?.textContent,pitch:document.querySelector('[data-testid="look-pitch"]')?.textContent,locked:!!document.pointerLockElement,center:document.elementFromPoint(720,450)?.tagName})`);
    throw new Error(`Drag look did not converge toward ${x},${y},${z}: ${JSON.stringify(status)}`);
  } finally {
    await evaluate(`document.querySelector('canvas').focus({preventScroll:true})`);
    await waitFor(`document.activeElement?.tagName==='CANVAS'`, 'canvas focus after changing look input');
  }
}
async function faceNorth() {
  const [x, y, z] = await playerPosition();
  const third=await evaluate(`document.querySelector('[data-testid="camera-mode"]')?.textContent==='THIRD_PERSON'`);
  await facePoint(x+(third?.32:0), y + (third?.48:.745), z - 5);
}
async function centerOnStair() {
  await faceNorth();
  // The general walker permits a .75 m arrival radius. The repaired plank is
  // only 1.35 m wide, so brake between short strafe taps before crossing it.
  for (let i = 0; i < 20; i++) {
    const [x] = await playerPosition();
    if (Math.abs(x + 7) < .12) return;
    await keys([x < -7 ? 'KeyD' : 'KeyA']); await delay(60);
    await keys([]); await delay(320);
  }
  throw new Error(`Could not center on the stair: ${await playerPosition()}`);
}
async function grabTraversal() {
  await waitFor(`!!document.querySelector('.traversal-grab')`, 'attachment prompt available');
  const rect = await evaluate(`(()=>{const r=document.querySelector('.traversal-grab').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...rect, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...rect, button: 'left', clickCount: 1 });
  await waitFor(`document.activeElement?.tagName==='CANVAS'`, 'keyboard focus after clicking Grab');
}
async function screenshot(name) {
  const sample = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('.debug dl > div')];
    const value = label => rows.find(row => row.querySelector('dt')?.textContent === label)?.querySelector('dd')?.textContent;
    const fps = value('Render FPS'), draws = value('Draws / triangles');
    if (!fps || !draws) return null;
    const [calls, triangles] = draws.split('/').map(v => Number(v.replaceAll(',', '').trim()));
    const canvas = document.querySelector('canvas');
    return { elapsedMs: performance.now(), fps: Number(fps), drawCalls: calls, triangles,
      position: value('Position'), state: value('App state'), movement: value('Movement'),
      viewport: { width: innerWidth, height: innerHeight }, drawingBuffer: { width: canvas?.width, height: canvas?.height } };
  })()`);
  if (sample) performanceBaseline.samples.push({ checkpoint: name, ...sample });
  if(expectCharacter&&sample&&sample.state==='EXPLORING')assert(await evaluate(`document.querySelector('[data-testid="character-ready"]')?.textContent==='YES'`),'The replacement rig must be mounted, not merely requested');
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(resolve(output, `${name}.png`), Buffer.from(data, 'base64'));
  return data;
}

const desktop = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const portrait = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true };

async function captureCanvas(name) {
  // Isolate the canvas while leaving layout and the renderer's drawing buffer intact.
  await evaluate(`(() => {
    const style = document.createElement('style');
    style.id = 'qa-isolate-canvas';
    style.textContent = 'body, body * { visibility:hidden !important } .scene-layer canvas { visibility:visible !important; background:#000 !important }';
    document.head.append(style);
  })()`);
  try {
    if (process.env.CAPTURE_COAST === '1' && name.startsWith('harbor-')) {
      // Capture the game's own menu camera for the lightweight first paint.
      const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 65 });
      await writeFile(resolve(output, `${name}.webp`), Buffer.from(data, 'base64'));
    }
    return await screenshot(name);
  } finally {
    await evaluate("document.getElementById('qa-isolate-canvas').remove()");
  }
}

// Decode the actual screenshot. Warm, textured stone occupies a broad part of
// the harbor view, while an ocean-only frame has little of either characteristic.
async function verifyHarborFrame(data, name, fromRight = false) {
  const coverage = await evaluate(`(async () => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + ${JSON.stringify(data)};
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 160; canvas.height = 96;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let samples = 0, warm = 0, textured = 0;
    for (let y = 15; y < 90; y++) {
      for (let x = ${fromRight ? 88 : 3}; x < 157; x++) {
        const i = (y * canvas.width + x) * 4;
        const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
        samples++;
        if (r > g + 10 && g > b + 10) {
          warm++;
          if (Math.abs(r - pixels[i - 4]) > 12) textured++;
        }
      }
    }
    return { warm: warm / samples, textured: textured / samples };
  })()`);
  assert(coverage.warm > .08 && coverage.textured > .008,
    `${name} is missing the textured harbor scenery: ${JSON.stringify(coverage)}`);
}

async function resizeArrival(viewport) {
  await send('Emulation.setDeviceMetricsOverride', viewport);
  await waitFor(`(() => {
    const canvas = document.querySelector('.scene-layer canvas');
    return canvas && innerWidth === ${viewport.width} && innerHeight === ${viewport.height}
      && Math.abs(canvas.width / canvas.height - innerWidth / innerHeight) < .01;
  })()`, 'resized harbor canvas');
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
}
const held = new Set();
const recoveryInput=process.env.INTERACTIVE_QA==='1'?createInterface({input:process.stdin,crlfDelay:Infinity}):null;
const recoveryLines=recoveryInput?.[Symbol.asyncIterator]();
async function recoverWithNativeInput(){
  const status=()=>evaluate(`Object.fromEntries([...document.querySelectorAll('.debug dl>div')].map(e=>[e.querySelector('dt').textContent,e.querySelector('dd').textContent]))`);
  await keys([]);console.log('QA_INPUT_REQUIRED',JSON.stringify(await status()));
  for(;;){
    const line=await recoveryLines.next();if(line.done)throw new Error('QA input closed');
    const cmd=JSON.parse(line.value);
    if(cmd.action==='retry')return;
    if(cmd.action==='look')await travelHeading(cmd.yaw);
    else if(cmd.action==='keys'){await keys(cmd.codes);await delay(Math.min(3000,Math.max(0,cmd.ms)));await keys([]);await delay(350);}
    else if(cmd.action==='capture')await screenshot('manual-'+String(cmd.label).replace(/[^a-z0-9-]/gi,''));
    console.log('QA_STATUS',JSON.stringify(await status()));
  }
}
const keyName = code => code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : 'Shift';
async function keys(next) {
  for (const code of [...held]) if (!next.includes(code)) { await send('Input.dispatchKeyEvent', { type:'keyUp', key:keyName(code), code }); held.delete(code); }
  for (const code of next) if (!held.has(code)) { await send('Input.dispatchKeyEvent', { type:'keyDown', key:keyName(code), code }); held.add(code); }
}
async function playerPosition() { const text = await evaluate(`document.querySelector('[data-testid="position"]')?.textContent`); assert(text, 'Diagnostics unavailable'); return text.split(',').map(Number); }
async function travelHeading(target){
  const yaw=await evaluate(`Number(document.querySelector('[data-testid="look-yaw"]').textContent)`);
  const turn=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));if(Math.abs(turn)<.025)return;
  const chunks=Math.ceil(Math.abs(turn/.0022)/260);
  for(let i=0;i<chunks;i++){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:720,y:450,pointerType:'pen'});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:720,y:450,pointerType:'pen',button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:720-turn/.0022/chunks,y:450,pointerType:'pen',button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:720-turn/.0022/chunks,y:450,pointerType:'pen',button:'left',buttons:0,clickCount:1});
  }
  await delay(280);
}
function assertStill(actual, before, message) {
  // Diagnostics are rounded to centimeters and refresh at 4 Hz. Permit only
  // sub-skin settling/reporting error, not meaningful locomotion while reading.
  assert(Math.hypot(...actual.map((value, i) => value - before[i])) < .025, `${message}: ${before} -> ${actual}`);
}
async function walkTo(x, z, contactAtEnd = false,precision,stopAtPrompt) {
  await evaluate(`document.querySelector('canvas').focus({preventScroll:true})`);
  await keys([]);
  const [startX,,startZ]=await playerPosition();await travelHeading(Math.atan2(startX-x,startZ-z));
  let stationary=0,lastPosition;
  for (let i=0; i<450; i++) {
    if(stopAtPrompt&&await evaluate(`document.querySelector('.discovery-prompt')?.textContent.includes(${JSON.stringify(stopAtPrompt)})`)){await keys([]);await delay(300);return;}
    if (contactAtEnd && await evaluate(`!!document.querySelector('.field-journal')`)) { await keys([]); return; }
    const [px, , pz]=await playerPosition(), dx=x-px, dz=z-pz;
    stationary=lastPosition&&Math.hypot(px-lastPosition[0],pz-lastPosition[1])<.015?stationary+1:0;lastPosition=[px,pz];
    if(stationary>50){if(recoveryLines){await recoverWithNativeInput();stationary=0;lastPosition=null;continue;}break;}
    if (Math.hypot(dx,dz)<.25) {
      await keys([]);
      await waitFor(`(${contactAtEnd}&&!!document.querySelector('.field-journal[open]'))||[...document.querySelectorAll('.debug dl>div')].find(e=>e.querySelector('dt')?.textContent==='Movement')?.querySelector('dd')?.textContent==='IDLE'`, 'player braking');
      if(contactAtEnd&&await evaluate(`!!document.querySelector('.field-journal[open]')`))return;
      const [sx,,sz]=await playerPosition();
      if(Math.hypot(x-sx,z-sz)<.4)return;
      continue;
    }
    const next=[];
    if(precision===true||(precision!==false&&(Math.hypot(dx,dz)<2||pz<-38)))next.push('KeyC');
    if(i>0&&i%8===0)await travelHeading(Math.atan2(-dx,-dz));
    const yaw = await evaluate(`Number(document.querySelector('[data-testid="look-yaw"]')?.textContent ?? 0)`);
    const localX = dx * Math.cos(yaw) - dz * Math.sin(yaw), localZ = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    // Select the closest of the eight real keyboard directions. Treating any
    // tiny projected component as a full second key produces a 45-degree zigzag
    // into nearby exhibits when the camera is looking sideways.
    const axisThreshold=Math.max(Math.abs(localX),Math.abs(localZ))*.4142135624;
    if (Math.abs(localX)>Math.max(.08,axisThreshold)) next.push(localX>0?'KeyD':'KeyA');
    if (Math.abs(localZ)>Math.max(.08,axisThreshold)) next.push(localZ>0?'KeyS':'KeyW');
    await keys(next); await delay(160);
    if (i === 15) console.log('Route input check', { target: [x, z], yaw, next, held: [...held], position: await playerPosition(), context: await evaluate(`({facing:document.querySelector('[data-testid="body-yaw"]')?.textContent,precision:document.querySelector('[data-testid="precision-input"]')?.textContent,focus:document.activeElement?.tagName,lastKey:window.__qaLastKey,locked:!!document.pointerLockElement,state:[...document.querySelectorAll('.debug dl>div')].find(e=>e.querySelector('dt')?.textContent==='App state')?.querySelector('dd')?.textContent})`) });
  }
  await keys([]); await screenshot('route-failure');
  throw new Error(`Could not reach ${x}, ${z}; actual=${await playerPosition()}`);
}
async function checkSummitReturn() {
  for (const [name, viewport] of [['desktop', desktop], ['mobile', portrait]]) {
    await resizeArrival(viewport);
    await screenshot('saved-menu-' + name);
    assert(await evaluate(`!!document.querySelector('.arrival .primary') &&
      !document.querySelector('.summit-contact, .at-summit')`), 'Saved summit leaked onto the start menu');
  }
  await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`);
  await click('Contact');
  assert(await evaluate(`!!document.querySelector('.field-journal a[download]')`), 'Earned contact page missing');
  await evaluate(`document.querySelector('[aria-label="Close field journal"]').click()`);
  await waitFor(`!!document.querySelector('.arrival') && !document.querySelector('.summit-contact')`, 'return to menu');
  await click('Start mission');
  await waitFor(`!!document.querySelector('.summit-contact a[download]') && !document.querySelector('.scene-loading')`, 'resume summit', 100);
  assert(await evaluate(`!document.querySelector('.arrival, .at-arrival') &&
    JSON.parse(localStorage.getItem('engineers-legacy-v2')).checkpoint === 'summit'`), 'Resume failed to keep the summit');
  await screenshot('resumed-summit-mobile');
  await resizeArrival(desktop);
  await screenshot('resumed-summit-desktop');
  await send('Page.reload');
  await waitFor(`!!document.querySelector('.arrival') && !document.querySelector('.scene-loading')`, 'return after reload', 200);
  assert.equal(await evaluate(`!!document.querySelector('.summit-contact, .at-summit')`), false);
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log('Saved summit passed on desktop, mobile, journal close, resume and reload.');
}

async function run(){
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, false);
  ({ sessionId: session } = await send('Target.attachToTarget', { targetId, flatten: true }, false));
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  performanceBaseline.conditions.browser = await send('Browser.getVersion', {}, false);
  await send('WebAudio.enable');
  // Keep each run independent of the host's accessibility setting.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] });
  const resetSave = await send('Page.addScriptToEvaluateOnNewDocument', { source: process.env.RESUME_WORKSHOP==='1'?'':"localStorage.removeItem('forgotten-citadel-discoveries-v1'); localStorage.removeItem('engineers-legacy-v2')" });
  if (process.env.SAVED_SUMMIT === '1') {
    // Load an earned checkpoint in the disposable browser, then use normal persistence on reload.
    await send('Page.removeScriptToEvaluateOnNewDocument', resetSave);
    const fixture = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      localStorage.setItem('engineers-legacy-v2', JSON.stringify({
        version: 2, checkpoint: 'summit', journalRead: true, timberCollected: true, plankPlaced: true,
        skillsRead: true, ropeCrossed: true, clockSolved: true, workshopEntered: true
      }));
    ` });
    await send('Emulation.setDeviceMetricsOverride', desktop);
    await send('Page.navigate', { url: performanceBaseline.conditions.url });
    await waitFor(`!!document.querySelector('.arrival') && !document.querySelector('.scene-loading')`, 'saved menu', 200);
    await send('Page.removeScriptToEvaluateOnNewDocument', fixture);
    return await checkSummitReturn();
  }
  await send('Emulation.setDeviceMetricsOverride', desktop);
  if (process.env.BAKE_LIGHT === '1') {
    await send('Page.navigate', { url: 'http://127.0.0.1:5173/scripts/bake-light.html' });
    await waitFor(`!!document.querySelector('a[download="coastal-light.png"]')`, 'filtered reflection map', 120);
    const png = await evaluate(`document.querySelector('a[download="coastal-light.png"]').href.split(',')[1]`);
    await writeFile(resolve(output, 'coastal-light.png'), Buffer.from(png, 'base64'));
    return;
  }
  if (process.env.PROFILE_STARTUP === '1') {
    await send('Profiler.enable');
    await send('Profiler.start');
  }
  if (process.env.DELAY_CHARACTER === '1') {
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/models/adventurer.glb' }] });
  }
  await send('Page.navigate', { url: process.env.PREVIEW_URL ?? 'http://127.0.0.1:5173/' });
  let ready = false;
  for (let i = 0; i < 100; i++) { if (await evaluate(`!!document.querySelector('canvas')&&!document.querySelector('.scene-loading')`)) { ready = true; break; } await delay(300); }
  if (!ready) { await screenshot('loading-failure'); await writeFile(resolve(output, 'loading-failure.txt'), await evaluate('document.body.innerText')); }
  assert(ready, `Scene did not finish loading: ${errors.join('; ')}`);
  if (process.env.PROFILE_STARTUP === '1') {
    const { profile } = await send('Profiler.stop');
    await writeFile(resolve(output, 'startup.cpuprofile'), JSON.stringify(profile));
  }
  if(process.env.RESUME_WORKSHOP==='1'){
    // Continue the same isolated QA profile's earned save after an interrupted
    // run. No mission facts, player position or puzzle solution are injected.
    const initial=await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')??'null')`);
    assert(initial?.clockSolved&&initial?.ropeCrossed&&initial?.plankPlaced,'Continuation requires the previous run to have earned the gate opening');
    assert.notEqual(initial.checkpoint,'summit','Continuation must start before the finish');
    await click('Start mission');await waitFor(`!document.querySelector('.scene-loading')`);await delay(600);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'F3',code:'F3'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'F3',code:'F3'});
    await waitFor(`!!document.querySelector('[data-testid="position"]')`);await screenshot('resumed-chamber');
    await walkTo(3,-39.5);await faceNorth();await captureCanvas('hidden-workshop');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).workshopEntered`),true);
    for(const [i,z] of [-40.5,-44,-47.5].entries()){
      await walkTo(2,z);await facePoint(0,5.1,z);
      await waitFor(`document.querySelector('.discovery-prompt')?.textContent.includes('Inspect')`,'workshop artifact');
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE'});
      await waitFor(`!!document.querySelector('.field-journal[open]')`,'artifact case study');
      assert(await evaluate(`document.querySelector('.project-detail').textContent.includes(${JSON.stringify(['Examly','MediaPipe','DealerDesk'][i])})`));
      await screenshot('workshop-project-'+i);await closeInWorldJournal();
    }
    await walkTo(3,-47.5);await faceNorth();await walkTo(3,-39.2);await walkTo(6,-39.2);await faceNorth();await walkTo(6,-53);await walkTo(3,-53,true);
    await waitFor(`document.querySelector('.journal-content')?.textContent.includes('Get in touch')`,'summit contact');
    const resume=await evaluate(`document.querySelector('a[download]')?.href`);assert(resume?.endsWith('.pdf'));
    assert.equal(await evaluate(`(async()=>{const r=await fetch(${JSON.stringify(resume)});return r.status})()`),200);
    await screenshot('summit-contact');await send('Page.reload');
    await waitFor(`!!document.querySelector('.arrival')&&!document.querySelector('.scene-loading')`,'saved summit reload',200);
    await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`);await click('Contact');
    assert.equal(await evaluate(`!!document.querySelector('[data-testid="locked-chapter"]')`),false);
    assert.equal(await evaluate(`document.querySelectorAll('.journal-nav [data-unlocked="true"]').length`),4);
    await screenshot('summit-contact-recovered');assert.equal(errors.length,0,errors.join('\n'));
    const result={passed:true,resumedEarnedSave:true,fullRoute:false,workshopArtifacts:3,summitContact:true,savedProgressRecovery:true,initialMission:initial,errors};
    await writeFile(resolve(output,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));return;
  }
  performanceBaseline.loading = await evaluate(`(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource').filter(r => r.name.startsWith(location.origin));
    return {
      sceneReadyObservedMs: performance.now(),
      firstContentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      sceneReadyDefinition: 'First poll observing canvas present and loading overlay absent; 300 ms polling resolution. Not time to first input or a user playtime measurement.',
      navigation: navigation ? { domContentLoadedMs: navigation.domContentLoadedEventEnd, loadEventEndMs: navigation.loadEventEnd, transferBytes: navigation.transferSize } : null,
      localResources: resources.map(r => ({ url: r.name, startMs: r.startTime, durationMs: r.duration, transferBytes: r.transferSize, encodedBodyBytes: r.encodedBodySize, decodedBodyBytes: r.decodedBodySize })),
      completedResourceTransferBytes: resources.reduce((sum, r) => sum + r.transferSize, 0),
      note: 'Initial navigation only; new profile by default, HTTP cache disabled, local server, no network throttling. Excludes unfinished requests and later optional requests.'
    };
  })()`);
  const arrival = await screenshot('arrival');
  const loadedFonts = await evaluate(`document.fonts.ready.then(fonts => Array.from(fonts)
    .filter(font => font.status === 'loaded').map(font => font.family.replace(/["']/g, '')))`);
  for (const family of ['Cinzel', 'Caveat', 'Source Sans 3']) {
    assert(loadedFonts.includes(family), 'Missing portfolio typeface: ' + family);
  }
  const liveDesktop = await captureCanvas('harbor-desktop');
  await verifyHarborFrame(arrival, 'First arrival frame', true);
  await verifyHarborFrame(liveDesktop, 'Desktop WebGL canvas');
  if (process.env.DELAY_CHARACTER === '1') {
    assert(heldCharacterRequest, 'Expected a pending character download while the harbor is visible');
    await click('Start mission');
    assert(await evaluate(`!!document.querySelector('.scene-loading')`), 'Movement started without the character');
    await send('Fetch.continueRequest', { requestId: heldCharacterRequest });
    await waitFor(`!document.querySelector('.scene-loading')`, 'mission after delayed character', 160);
    await send('Input.dispatchKeyEvent', {type:'keyDown',key:'F3',code:'F3'});
    await send('Input.dispatchKeyEvent', {type:'keyUp',key:'F3',code:'F3'});
    await waitFor(`document.querySelector('[data-testid="character-ready"]')?.textContent==='YES'`, 'delayed character mounted');
    assert.equal(errors.length, 0, errors.join('\n'));
    console.log('The coast appeared before the character. Starting during the download succeeded.');
    return;
  }
  if (process.env.STARTUP_ONLY === '1') {
    for (const model of ['citadel-environment.glb', 'adventurer.glb']) {
      assert.equal(requests.filter(url => url.endsWith('/' + model)).length, 1, model + ' request count');
    }
    console.log(JSON.stringify(performanceBaseline.loading));
    assert.equal(errors.length, 0, errors.join('\n'));
    return;
  }
  try {
    await resizeArrival(portrait);
    await screenshot('arrival-mobile');
    assert(await evaluate(`(() => {
      const title = document.querySelector('.arrival h1');
      return title.scrollWidth <= title.clientWidth + 1 && title.clientHeight < parseFloat(getComputedStyle(title).lineHeight) * 1.5;
    })()`), 'The mobile title wraps or overflows');
    assert(await evaluate(`(()=>{const b=document.querySelector('.arrival .primary');const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&!!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button.primary');})()`),'Start mission is outside the visible portrait viewport');
    const livePortrait = await captureCanvas('harbor-portrait');
    await verifyHarborFrame(livePortrait, 'Portrait WebGL canvas');
  } finally {
    await resizeArrival(desktop);
  }
  const renderer = await evaluate(`(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'})()`);
  performanceBaseline.conditions.renderer = renderer;
  console.log('Renderer',renderer);
  assert(await evaluate(`document.querySelector('.arrival').textContent.includes("The Engineer's Legacy")`));
  await evaluate(`document.querySelector('[aria-label="Open quick portfolio"]').click()`);
  await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'quick portfolio before mission');
  await evaluate(`[...document.querySelectorAll('.quick-nav button')].find(b=>b.textContent==='Projects').click()`);
  assert(await evaluate(`document.querySelector('.quick-portfolio .project-detail').textContent.includes('Examly')`));
  await evaluate(`[...document.querySelectorAll('.quick-portfolio .project-tabs button')].find(b=>b.textContent==='DealerDesk').click()`);
  assert(await evaluate(`document.querySelector('.quick-portfolio .project-detail').textContent.includes('Django')`));
  await screenshot('quick-projects');
  await evaluate(`[...document.querySelectorAll('.quick-nav button')].find(b=>b.textContent==='Contact').click()`);
  const quickResume = await evaluate(`document.querySelector('.quick-portfolio a[download]').href`);
  assert.equal(await evaluate(`(async()=>{const r=await fetch(${JSON.stringify(quickResume)});return r.status})()`), 200);
  await resizeArrival(portrait); await screenshot('quick-mobile');
  assert(await evaluate(`document.querySelector('.quick-portfolio').getBoundingClientRect().right<=innerWidth`));
  await resizeArrival({ ...portrait, width: 320, height: 640 });
  assert(await evaluate(`(() => {
    const nav = document.querySelector('.quick-nav');
    return nav.scrollWidth <= nav.clientWidth && [...nav.children].every(button => button.scrollWidth <= button.clientWidth);
  })()`), 'Quick portfolio navigation clipped on a narrow phone');
  await resizeArrival(desktop);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
  assert.equal(await evaluate(`!!document.querySelector('.quick-portfolio[open]')`), false);
  assert.equal(await evaluate(`document.body.textContent.includes('View portfolio')`), false);
  await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`); assert(await evaluate(`!!document.querySelector('[data-testid="locked-chapter"]')`));
  await click('Skills'); await screenshot('skills');
  await click('Projects'); await screenshot('projects');
  assert.equal(await evaluate(`!!document.querySelector('.project-detail')`), false, 'Project details leaked before discovery');
  await click('Contact');
  assert.equal(await evaluate(`!!document.querySelector('a[download]')`), false, 'Resume appeared before summit discovery');
  assert.equal(await evaluate(`document.querySelectorAll('.journal-nav [data-unlocked="true"]').length`), 0);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
  await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'quick portfolio over journal');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
  await waitFor(`!document.querySelector('.quick-portfolio[open]') && !!document.querySelector('.field-journal[open]') && !!document.activeElement.closest('.field-journal')`, 'restore underlying journal after quick close');
  await evaluate(`document.querySelector('[aria-label="Close field journal"]').click()`);
  await click('Start mission');
  for (let i=0;i<40;i++) { if(!await evaluate(`!!document.querySelector('.scene-loading')`)) break; await delay(150); }
  await delay(600);
  await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
  await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'initial settings');
  assert.equal(await evaluate(`document.querySelector('.settings input[type="checkbox"]').checked`), reducedMotion, 'Motion preference did not reach settings');
  if (lowGraphics) {
    await evaluate(`(()=>{const select=document.querySelector('.settings select');select.value='LOW';select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    assert.equal(await evaluate(`document.querySelector('.settings select').value`), 'LOW');
  }
  await click('Continue exploring');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'F3', code: 'F3', windowsVirtualKeyCode: 114 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'F3', code: 'F3', windowsVirtualKeyCode: 114 }); await delay(300);
  if(expectCharacter){
    await waitFor(`document.querySelector('[data-testid="character-ready"]')?.textContent==='YES'`,'replacement skeleton mounted');
    await captureCanvas('character-back');
    const [x,y,z]=await playerPosition();await facePoint(x-.32,y+.48,z+5);
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:720,y:450,deltaX:0,deltaY:-2000});await delay(500);
    await captureCanvas('character-front');
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:720,y:450,deltaX:0,deltaY:617});await delay(400);await faceNorth();
  }
  const before = await evaluate(`document.querySelector('[data-testid="position"]')?.textContent`);
  await send('Input.dispatchKeyEvent', { type:'keyDown',key:'w',code:'KeyW' });
  await send('Input.dispatchKeyEvent', { type:'keyDown',key:'q',code:'KeyQ' }); await send('Input.dispatchKeyEvent', { type:'keyUp',key:'q',code:'KeyQ' });
  await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'Q while moving');
  await delay(300); const quickPosition = await playerPosition(); await delay(400);
  assertStill(await playerPosition(), quickPosition, 'Quick portfolio did not pause the motor');
  await send('Input.dispatchKeyEvent', { type:'keyDown',key:'q',code:'KeyQ' }); await send('Input.dispatchKeyEvent', { type:'keyUp',key:'q',code:'KeyQ' });
  await send('Input.dispatchKeyEvent', { type:'keyUp',key:'w',code:'KeyW' });
  await waitFor(`document.activeElement?.tagName==='CANVAS'`, 'canvas focus after quick portfolio');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  for(let i=0;i<25;i++){await delay(200);if(await evaluate(`document.querySelector('[data-testid="position"]')?.textContent`)!==before)break;}
  await screenshot('walking');
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 }); await delay(400);
  const after = await evaluate(`document.querySelector('[data-testid="position"]')?.textContent`); assert.notEqual(before, after, 'Keyboard movement did not change the player position');
  await screenshot('exploration');
  if(expectCharacter){
    // The preceding walking screenshot keeps W held for variable capture time.
    // Start speed checks in the clear stair aisle, away from the notebook's
    // backing wall, so a legitimate collision cannot masquerade as a speed cap.
    await walkTo(-7,10.7);await faceNorth();
    const freezePose=async name=>{
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'});
      await waitFor(`!!document.querySelector('.pause-panel[open]')`,'freeze pose through normal pause');await keys([]);await captureCanvas(name);await click('Continue exploring');
    };
    for(const [modifier,name,speed] of [['KeyC','precision-walk',1.45],['ShiftLeft','sprint',6.2]]){
      const start=await playerPosition();await keys([modifier,'KeyW']);await delay(700);
      const actual=await evaluate(`Number([...document.querySelectorAll('.debug dl>div')].find(r=>r.querySelector('dt')?.textContent==='Speed')?.querySelector('dd')?.textContent.replace(' m/s',''))`);
      await freezePose(name);
      assert(Math.abs(actual-speed)<.4,`${name} actual motor speed ${actual}`);
      await walkTo(start[0],start[2]);await faceNorth();
    }
    await keys(['Space']);await delay(180);await freezePose('jump-rising');await delay(250);await freezePose('jump-falling');await delay(700);
    await waitFor(`document.querySelector('[data-testid="character-pose"]')?.textContent==='locomotion'`,'landing returns to locomotion');
  }
  assert.equal(await evaluate(`document.querySelector('[data-testid="camera-mode"]').textContent`),'THIRD_PERSON');
  const cameraDistance=await evaluate(`Number(document.querySelector('[data-testid="camera-distance"]').textContent)`);
  assert(cameraDistance>.25&&cameraDistance<5.7,`Unsafe third-person camera clearance: ${cameraDistance}`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74 }); await delay(300);
  assert(await evaluate(`!!document.querySelector('dialog[open].field-journal')`), 'J did not open the journal');
  if(expectCharacter){await delay(500);await captureCanvas('journal-inspection');}
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await screenshot('journal-mobile');
  assert(await evaluate(`document.querySelector('.field-journal').getBoundingClientRect().right <= innerWidth`), 'Journal overflow on narrow viewport');
  if (process.env.FULL_ROUTE === '1') {
    await send('Emulation.setDeviceMetricsOverride', { width:1440,height:900,deviceScaleFactor:1,mobile:false });
    await closeInWorldJournal();
    await evaluate(`document.querySelector('.hint-request')?.click()`);
    await evaluate(`document.querySelector('.hint-request')?.click()`);
    assert(await evaluate(`document.querySelector('.mission-guidance p')?.textContent.includes('stone bench')`), 'Requested harbor hint did not appear');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('forgotten-citadel-discoveries-v1')??'[]').length`), 0, 'Hints granted a discovery');
    await screenshot('mission-guidance');
    // Approach the notebook from the open south side, around its solid bench.
    await walkTo(-6.3,10);
    await walkTo(-4.2,9.2);
    const [readerX,readerY,readerZ]=await playerPosition();
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:720,y:450,deltaX:0,deltaY:-2000});
    await facePoint(readerX, readerY+.745, readerZ+4);
    assert.equal(await evaluate(`!!document.querySelector('.discovery-prompt')`), false, 'Offscreen notebook still has a prompt');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE'});
    assert.equal(await evaluate(`!!document.querySelector('.field-journal[open]')`), false, 'E inspected an offscreen notebook');
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:720,y:450,deltaX:0,deltaY:617});
    await facePoint(-4.2, .72, 8);
    await waitFor(`!!document.querySelector('.discovery-prompt')`, 'facing harbor notebook');
    await captureCanvas('harbor-notebook-detail');
    await resizeArrival(portrait);
    assert(await evaluate(`!!document.querySelector('.discovery-prompt')`), 'Centered notebook unavailable in portrait');
    await screenshot('notebook-target-portrait');
    await resizeArrival(desktop);
    console.log('Harbor notebook approach', await playerPosition(), await evaluate(`document.querySelector('.discovery-prompt')?.innerText`));
    await evaluate(`window.addEventListener('keydown',e=>{window.__qaLastKey={code:e.code,key:e.key,target:e.target.tagName,prevented:e.defaultPrevented,repeat:e.repeat}})`);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE',windowsVirtualKeyCode:69}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE',windowsVirtualKeyCode:69}); await delay(300);
    console.log('Notebook key', await evaluate(`window.__qaLastKey`));
    console.log('Interaction', await evaluate(`document.querySelector('[data-testid="interaction"]')?.textContent`));
    await waitFor(`!!document.querySelector('.field-journal[open]')`, 'E opens the harbor notebook');
    assert(await evaluate(`document.querySelector('.journal-content').textContent.includes('What I build.')`));
    await closeInWorldJournal();
    await facePoint(-7, 2.3, .4);
    await captureCanvas('harbor-entrance-detail');
    await faceNorth();
    await walkTo(-6.6,9.3);await walkTo(-6.6,3);await walkTo(-7,.8); await walkTo(-7,-4.2);
    await facePoint(-7,2.02,-5.5);
    assert.equal(await evaluate(`!!document.querySelector('.discovery-prompt')`),false,'The stair revealed a ready-made solution before finding timber');
    assert.equal(await evaluate(`!![...document.querySelectorAll('button')].find(b=>b.textContent.includes('Place the stair plank for me'))`),false);
    await screenshot('damaged-stair-search');
    await walkTo(-7,.8);await walkTo(-6.3,10);await walkTo(-.4,10.7);
    await facePoint(1.25,.88,10.7);
    await waitFor(`document.querySelector('.discovery-prompt')?.textContent.includes('Take the timber')`,'find stored timber');
    await captureCanvas('harbor-timber-detail');
    await evaluate(`document.querySelector('.discovery-prompt').click()`);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).timberCollected`),true);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).plankPlaced`),false,'Picking up the timber remotely repaired the stair');
    await delay(900);await screenshot('carrying-timber');
    // Withdraw into open ground before turning the long timber past the pots.
    // Leave clearance for the full corner sweep when changing direction.
    const pickupPosition=await playerPosition();await walkTo(pickupPosition[0],13.62,false,true);
    if(process.env.EXERCISE_EFFORT==='1'){
      await walkTo(-3,12.3,false,false);await keys(['KeyW','ShiftLeft']);await delay(700);
      const loadSpeed=await evaluate(`Number([...document.querySelectorAll('.debug dl>div')].find(r=>r.querySelector('dt')?.textContent==='Speed')?.querySelector('dd')?.textContent.replace(' m/s',''))`);
      await keys([]);assert(loadSpeed>2.3&&loadSpeed<2.7,`Heavy timber sprint speed ${loadSpeed}`);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'});
      await waitFor(`!!document.querySelector('.pause-panel[open]')`,'pause while holding timber');await captureCanvas('carry-paused');await click('Continue exploring');
    }
    // Finish in precision mode. A full-speed overshoot followed by a
    // corrective turn can wedge the timber broadside against the pottery.
    if(process.env.EXERCISE_CARRY_COLLISION==='1')await walkTo(-6.6,12.3,false,false);
    else await walkTo(-6.3,13.25);
    if(process.env.EXERCISE_CARRY_COLLISION==='1'){
      // Approach the solid clay pot along the already-aligned panel's normal.
      // This isolates contact/backing from the separate crowded-corner test.
      await keys(['KeyW']);await delay(1200);
      await waitFor(`document.querySelector('.carry-status')?.textContent.includes('Timber blocked')`,'full-size timber stops at solid pottery');
      await keys([]);await delay(300);const blocked=await playerPosition();await captureCanvas('carry-obstacle');
      await keys(['KeyW']);await delay(700);await keys([]);await delay(300);
      assertStill(await playerPosition(),blocked,'Timber passed through the obstacle while pushing forward');
      await walkTo(blocked[0]+.7,blocked[2],false,true);await captureCanvas('carry-backed-away');
    }
    await walkTo(-6.3,10,false,true);
    if(process.env.EXERCISE_CARRY_COLLISION==='1'){
      await send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});
      await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      assert(await evaluate(`[...document.querySelectorAll('.touch-controls button')].some(b=>b.textContent==='Sidestep')`),'Touch carry needs a sidestep control');
      const touch=await evaluate(`(()=>{const b=document.querySelector('.touch-carry'),r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
      assert(await evaluate(`document.elementFromPoint(${touch.x},${touch.y})?.closest('button')===document.querySelector('.touch-carry')`),'Sidestep button must be visible and reachable');
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...touch,id:1}]});
      await waitFor(`document.querySelector('.touch-carry').getAttribute('aria-pressed')==='true'`,'hold touch sidestep');
      await screenshot('carry-touch-control');await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await waitFor(`document.querySelector('.touch-carry').getAttribute('aria-pressed')==='false'`,'release touch sidestep');
      await send('Emulation.setTouchEmulationEnabled',{enabled:false});await send('Emulation.setDeviceMetricsOverride',desktop);
    }
    await captureCanvas('carry-grip');
    await walkTo(-6.3,3,false,true);await captureCanvas('carry-edge-on');
    // Complete the turn between the pottery and the arch, before sliding
    // the aligned timber into the middle of the opening.
    await walkTo(-6.12,2.75,false,true);await walkTo(-6.12,2.05,false,false);
    await walkTo(-7,2.05,false,true);await walkTo(-7,.8,false,false);await walkTo(-7,-4.2,false,false,'Set the timber');
    await facePoint(-7,2.02,-5.5);
    await waitFor(`document.querySelector('.discovery-prompt')?.textContent.includes('Set the timber')`,'carry timber back to broken steps');
    await screenshot('damaged-stair');
    await evaluate(`document.querySelector('.discovery-prompt').click()`);
    if (!reducedMotion) {
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'Q during plank placement');
      const placementPosition = await playerPosition();
      await delay(1250);
      assertStill(await playerPosition(), placementPosition, 'Q did not freeze movement during placement');
      assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')??'{}').plankPlaced`), false, 'Plank settled while Q was open');
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`!document.querySelector('.quick-portfolio[open]')&&document.activeElement?.tagName==='CANVAS'`, 'canvas focus after placement Q');
      await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
      await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'pause during plank placement');
      await delay(1250);
      assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')??'{}').plankPlaced`), false, 'Plank settled while paused');
      await click('Continue exploring');
    } else {
      assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')??'{}').plankPlaced`), true, 'Reduced motion must settle the plank immediately');
    }
    await waitFor(`JSON.parse(localStorage.getItem('engineers-legacy-v2')??'{}').plankPlaced===true`, 'plank settles', 100);
    await screenshot('placed-plank');
    await centerOnStair();
    await walkTo(-7,-16);
    await facePoint(-9.1, 5.05, -16);
    await waitFor(`!!document.querySelector('.discovery-prompt')`, 'facing rooftop notebook');
    await evaluate(`document.querySelector('.discovery-prompt').click()`); await waitFor(`!!document.querySelector('.field-journal[open]')`, 'rooftop skills journal'); await delay(1200); await screenshot('rooftop-skills');
    assert(await evaluate(`document.querySelector('.journal-content').textContent.includes('Sentence-Transformers')`));
    await closeInWorldJournal();
    await faceNorth();
    if (adventureRoute) {
      await walkTo(-7.85,-21); await facePoint(-2,5,-21);await captureCanvas('rope-required-gap');
      await walkTo(-7.85,-21.8); await walkTo(-7.85,-22.5);
      const [handholdX] = await playerPosition();
      await facePoint(Math.max(-8.5, Math.min(-6.95, handholdX)), 5.3, -23.17);
      await screenshot('climbing-ruin');
      await grabTraversal();
      await waitFor(`!!document.querySelector('[aria-label="Climbing controls"]')`, 'grab handholds');
      await keys(['KeyW']); await delay(150); await keys([]);
      await screenshot('climbing-wall');
      await resizeArrival(portrait); await screenshot('climbing-mobile');
      assert(await evaluate(`(()=>{const r=document.querySelector('.traversal-overlay').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;})()`), 'Traversal controls overflow the narrow viewport');
      await resizeArrival(desktop);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'Q during climb');
      await delay(300); const climbPause = await playerPosition(); await delay(800);
      assertStill(await playerPosition(), climbPause, 'Climb moved while Q was open');
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`document.activeElement?.tagName==='CANVAS'`, 'climb focus return');
      if(process.env.EXERCISE_EFFORT==='1'){
        await keys(['KeyW']);await waitFor(`Number(document.querySelector('[data-testid="position"]').textContent.split(',')[1])>5.25`,'pull from planted ledges');
        await keys([]);await captureCanvas('climb-supported');await keys(['KeyW']);
        await waitFor(`document.querySelector('[data-testid="character-pose"]')?.textContent==='mantle'`,'enter crouched mantle');
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'});
        await waitFor(`!!document.querySelector('.pause-panel[open]')`,'freeze mantle pose');await keys([]);await captureCanvas('mantle-supported');await click('Continue exploring');
      }else await keys(['KeyW']);
      await waitFor(`!document.querySelector('.traversal-overlay')`, 'mantle onto roof', 100);
      await keys([]); await delay(400);
      const climbed = await playerPosition(); assert(climbed[1] > 6.8 && climbed[2] < -23.8, `Climb did not reach roof: ${climbed}`);
      await screenshot('ruin-rooftop');
      // Use short, fully braked steps on this small launch roof. The general
      // walker samples rounded 4 Hz diagnostics and can overshoot a ledge.
      for (let i = 0; i < 20 && (await playerPosition())[0] < -7.15; i++) {
        await keys(['KeyD']); await delay(80); await keys([]); await delay(350);
      }
      await facePoint(-6.78,7.14,-24.99);
      await waitFor("document.querySelector('.traversal-grab')?.textContent.includes('Untie the rope')",'pillar knot');
      await screenshot('rope-tied');
      await grabTraversal();
      await waitFor("document.querySelector('.traversal-grab')?.textContent.includes('Swing across')",'untie the rope');
      await screenshot('rope-in-hand');
      await grabTraversal();
      await waitFor(`!!document.querySelector('[aria-label="Rope swing controls"]')`, 'grab rope');
      await keys(['KeyW']); await delay(250); await keys([]);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'Q during swing');
      await delay(300); const swingPause = await playerPosition(); await delay(800);
      assertStill(await playerPosition(), swingPause, 'Rope moved while Q was open');
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
      await waitFor(`document.activeElement?.tagName==='CANVAS'`, 'swing focus return');
      await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
      await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'pause during rope swing');
      // Let the 4 Hz diagnostic snapshot catch up to the final pre-pause motor
      // step. Paused diagnostics now continue reporting the actual frozen pose.
      await delay(300);
      const ropePaused = await playerPosition(); await delay(800);
      assertStill(await playerPosition(), ropePaused, 'Rope moved while paused');
      await click('Continue exploring');
      await screenshot('rope-swing');
      await keys(['KeyW']);
      await waitFor(`Number(document.querySelector('[data-testid="position"]')?.textContent.split(',')[0])>2.3`, 'swing reaches far roof', 100);
      await keys([]);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space'});
      await waitFor(`!document.querySelector('.traversal-overlay')`, 'release rope');
      await waitFor(`[...document.querySelectorAll('.debug dl>div')].find(e=>e.querySelector('dt')?.textContent==='Grounded')?.querySelector('dd')?.textContent==='YES'`, 'land on far building', 100);
      const landed = await playerPosition(); assert(landed[0] > 1.2 && landed[0] < 7.8 && Math.abs(landed[1]-4.905)<.1, `Unsafe rope landing: ${landed}`);
      await screenshot('rope-landing');
      assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).ropeCrossed`),true,'A rope landing did not record the required crossing');
    }
    await walkTo(3,-24); await walkTo(3,-25.2); await screenshot('repaired-crossing'); await walkTo(3,-35);
    await walkTo(5.7,-33.35);
    const useClock = async (point,label) => {
      await facePoint(...point);
      await waitFor(`document.querySelector('.discovery-prompt')?.textContent.includes(${JSON.stringify(label)})`,label);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE'});await delay(150);
    };
    await useClock([7.1,5.2,-34.55],'Turn the crank');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).clockSolved`),false,'Wrong physical code unlocked the passage');
    assert(await evaluate(`document.querySelector('.clock-feedback')?.textContent.includes('latch holds')`));
    await useClock([5.7,5.3,-34.55],'Rotate drum 2: sun');
    await useClock([5.7,5.3,-34.55],'Rotate drum 2: moon');
    await waitFor("!!document.querySelector('.crank-action')",'dedicated crank action');
    await keys(['KeyF']);await keys([]);
    await waitFor("document.querySelector('.clock-feedback')?.textContent.includes('latch holds')",'F tests without rotating');
    await useClock([6.6,5.3,-34.55],'Rotate drum 3: sun');
    await captureCanvas('physical-clock');
    await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`);await click('Projects');
    assert(await evaluate(`!!document.querySelector('[aria-label="Dial 2: compass"]')&&!!document.querySelector('[aria-label="Dial 3: moon"]')`),'Journal did not share the physical alignment');
    assert.equal(await evaluate(`document.querySelector('.locked-chapter').textContent.includes('Sun · Compass · Moon')`),false,'Journal revealed the ordered answer');
    assert.equal(await evaluate(`[...document.querySelectorAll('.locked-chapter button')].some(b=>b.textContent==='Open the mechanism for me')`),false,'Journal bypassed manual solving');
    await click('Consider a hint');await screenshot('clock-hint');
    assert.equal(await evaluate(`document.querySelector('.locked-chapter .inscription')?.textContent.includes('Match each part to a mark')`),true,'Hint should guide interpretation');
    await screenshot('clock-cipher');
    await evaluate(`document.querySelector('[aria-label="Dial 2: compass"]').click()`);
    await closeInWorldJournal();
    await useClock([5.7,5.3,-34.55],'Rotate drum 2: sun');
    await useClock([5.7,5.3,-34.55],'Rotate drum 2: moon');
    await walkTo(7.25,-32.7);
    const crankPlayer=await playerPosition();assert(Math.hypot(crankPlayer[0]-4.7,crankPlayer[2]+35)>3.2,'Crank regression must be tested outside the old notebook radius');
    await captureCanvas('crank-right-side');
    if(process.env.JOURNAL_CRANK==='1'){
      await facePoint(7.1,5.2,-34.55);
      await evaluate("document.querySelector('[aria-label=\"Open field journal\"]').click()");await click('Projects');
      await click('Turn the crank');
      await waitFor("!document.querySelector('.field-journal[open]')",'correct journal submission returns to the room');
    }else if(process.env.SHORTCUT_CRANK==='1'){
      await facePoint(6.6,5.3,-34.55);
      await waitFor("!!document.querySelector('.crank-action')",'drum remains targeted before F');
      await keys(['KeyF']);await keys([]);
      await waitFor("!!document.querySelector('.mechanism-reveal')",'F starts the gate with the current alignment');
    }else await useClock([7.1,5.2,-34.55],'Turn the crank');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).clockSolved`),true);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).clockAssisted`),false);
    assert.equal(await evaluate(`!!document.querySelector('.field-journal[open]')`),false,'The physical crank forced a reading dialog');
    // Observe simulation time as well as the door: it does not lift until 2.4s.
    await evaluate(`document.querySelector('[aria-label="Open quick portfolio"]').click()`);
    await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'Q during gate opening');
    await delay(400);
    const frozenGate = await evaluate(`Number(document.querySelector('[data-testid="gate-angle"]').textContent)`);
    const frozenTime = await evaluate(`Number(document.querySelector('[data-testid="mechanism-time"]').textContent)`);
    if (!reducedMotion) assert(frozenGate > -1.56, `Gate opened while reading: ${frozenGate}`);
    await delay(1100);
    assert.equal(await evaluate(`Number(document.querySelector('[data-testid="gate-angle"]').textContent)`), frozenGate, 'Gate advanced while Q was open');
    await evaluate(`document.querySelector('[aria-label="Close quick portfolio"]').click(); document.querySelector('[aria-label="Settings and pause"]').click()`);
    await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'pause during gate opening');
    await delay(1100);
    assert.equal(await evaluate(`Number(document.querySelector('[data-testid="gate-angle"]').textContent)`), frozenGate, 'Gate advanced while paused');
    assert.equal(await evaluate(`Number(document.querySelector('[data-testid="mechanism-time"]').textContent)`), frozenTime, 'Reveal advanced during Q/pause');
    await screenshot('gate-paused');
    await click('Continue exploring');
    await waitFor(`Number(document.querySelector('[data-testid="gate-angle"]').textContent)===-1.571`, 'door reaches safe clearance',100);
    await screenshot('gate-open');
    await faceNorth();
    await walkTo(3,-33);await faceNorth();await walkTo(3,-39.5);await faceNorth();await captureCanvas('hidden-workshop');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('engineers-legacy-v2')).workshopEntered`),true);
    for(const [i,z] of [-40.5,-44,-47.5].entries()) {
      await walkTo(2,z);await facePoint(0,5.1,z);
      await waitFor(`document.querySelector('.discovery-prompt')?.textContent.includes('Inspect')`,'workshop artifact prompt');
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'e',code:'KeyE'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'e',code:'KeyE'});
      await waitFor(`!!document.querySelector('.field-journal[open]')`,'artifact case study');
      assert(await evaluate(`document.querySelector('.project-detail').textContent.includes(${JSON.stringify(['Examly','MediaPipe','DealerDesk'][i])})`));
      await screenshot(`workshop-project-${i}`);await closeInWorldJournal();
    }
    await walkTo(3,-47.5);await faceNorth();await walkTo(3,-39.2);await walkTo(6,-39.2);await faceNorth();await walkTo(6,-53);
    // Summit contact opens automatically after the workshop and side stair.
    await walkTo(3,-53,true);
    for (let i=0;i<15;i++) { if(await evaluate(`!!document.querySelector('.field-journal[open]')`)) break; await delay(150); }
    assert(await evaluate(`document.querySelector('.journal-content')?.textContent.includes('Get in touch')`),'Summit contact was not presented');
    const resume = await evaluate(`document.querySelector('a[download]')?.href`); assert(resume?.endsWith('.pdf'));
    assert.equal(await evaluate(`(async()=>{const r=await fetch(${JSON.stringify(resume)});return r.status})()`), 200);
    await closeInWorldJournal(); await delay(1500);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'F3',code:'F3'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'F3',code:'F3'}); await delay(300); await screenshot('summit-contact');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('forgotten-citadel-discoveries-v1')).length`), 4);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: resetSave.identifier });
    await send('Page.reload');
    await waitFor(`!!document.querySelector('.arrival')&&!document.querySelector('.scene-loading')`, 'reload after saving discoveries', 200);
    await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`); await click('Projects');
    assert(await evaluate(`!!document.querySelector('.project-detail')`), 'Saved pages were locked after reload');
    assert.equal(await evaluate(`document.querySelectorAll('.journal-nav [data-unlocked="true"]').length`), 4);
    await evaluate(`localStorage.removeItem('forgotten-citadel-discoveries-v1')`);
    await send('Page.reload');
    await waitFor(`!!document.querySelector('.arrival')&&!document.querySelector('.scene-loading')`, 'reload summit without legacy pages', 200);
    assert.equal(await evaluate(`!!document.querySelector('.summit-contact, .at-summit')`), false, 'Finish panel appeared on the start menu');
    await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`); await click('Contact');
    assert.equal(await evaluate(`!!document.querySelector('[data-testid="locked-chapter"]')`), false, 'Contact locked after restoring completed mission without page cache');
    assert.equal(await evaluate(`document.querySelectorAll('.journal-nav [data-unlocked="true"]').length`), 4);
    const recoveredResume = await evaluate(`document.querySelector('.field-journal a[download]')?.href`);
    assert(recoveredResume?.endsWith('.pdf'), 'Restored Contact did not expose the resume');
    assert.equal(await evaluate(`(async()=>{const r=await fetch(${JSON.stringify(recoveredResume)});return r.status})()`), 200);
    await screenshot('summit-contact-recovered');
    await evaluate(`document.querySelector('[aria-label="Close field journal"]').click()`);
    await click('Start mission'); await delay(600);
    await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
    await evaluate(`document.querySelector('.expedition-options summary').click()`);
    await click('Reset discoveries and restart');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('forgotten-citadel-discoveries-v1')).length`), 0);
    await evaluate(`document.querySelector('[aria-label="Open field journal"]').click()`);
    assert.equal(await evaluate(`document.querySelectorAll('.journal-nav [data-unlocked="true"]').length`), 0);
    assert(await evaluate(`!!document.querySelector('[data-testid="locked-chapter"]')`));
    await closeInWorldJournal();
    await send('Input.dispatchKeyEvent', { type:'keyDown',key:'F3',code:'F3' }); await send('Input.dispatchKeyEvent', { type:'keyUp',key:'F3',code:'F3' });
    await waitFor(`!!document.querySelector('[data-testid="look-yaw"]')`, 'orbit controls diagnostics');
    const yawBefore = await evaluate(`Number(document.querySelector('[data-testid="look-yaw"]').textContent)`);
    await send('Input.dispatchMouseEvent', { type:'mouseMoved',x:720,y:450 });
    await send('Input.dispatchMouseEvent', { type:'mousePressed',x:720,y:450,button:'left',clickCount:1 }); await delay(200);
    const locked = await evaluate(`document.pointerLockElement===document.querySelector('canvas')`);
    mouseControl = locked ? 'pointer-lock' : 'drag-fallback';
    await send('Input.dispatchMouseEvent', { type:'mouseMoved',x:800,y:475,button:'left',buttons:1 });
    await send('Input.dispatchMouseEvent', { type:'mouseReleased',x:800,y:475,button:'left',clickCount:1 }); await delay(400);
    const yawAfter = await evaluate(`Number(document.querySelector('[data-testid="look-yaw"]').textContent)`);
    assert(Math.abs(yawAfter-yawBefore) > .01, 'Mouse movement did not turn the third-person view');
    if (locked) await evaluate('document.exitPointerLock()');
    else { await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'}); }
    await waitFor(`!!document.querySelector('.pause-panel[open]')`, 'mouse release pauses exploration');
    await evaluate(`[...document.querySelectorAll('.pause-panel button')].find(b=>b.textContent==='Quick portfolio').click()`);
    await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'quick portfolio over pause');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'q',code:'KeyQ'}); await send('Input.dispatchKeyEvent',{type:'keyUp',key:'q',code:'KeyQ'});
    await waitFor(`!document.querySelector('.quick-portfolio[open]') && !!document.querySelector('.pause-panel[open]') && !!document.activeElement.closest('.pause-panel')`, 'restore pause after quick close');
    const soundRect = await evaluate(`(()=>{const button=document.querySelector('.pause-panel .settings button');button.scrollIntoView({block:'center'});const r=button.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',...soundRect,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',...soundRect,button:'left',clickCount:1});
    for(let i=0;i<20&&!audioStates.includes('running');i++)await delay(100);
    assert(audioStates.includes('running'), `Sound did not start after a real click: ${audioStates}`);
    await evaluate(`document.querySelector('.pause-panel .settings button').click()`); await delay(100);
    await evaluate(`(()=>{const view=document.querySelector('[aria-label="Camera view"]');view.value='FIRST_PERSON';view.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await click('Continue exploring');
    await delay(400);assert.equal(await evaluate(`document.querySelector('[data-testid="camera-mode"]').textContent`),'FIRST_PERSON');
    assert(Math.abs(await evaluate(`Number(document.querySelector('[data-testid="camera-distance"]').textContent)`)-.745)<.01);
    await screenshot('first-person-fallback');
    await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
    await evaluate(`(()=>{const view=document.querySelector('[aria-label="Camera view"]');view.value='THIRD_PERSON';view.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await click('Continue exploring');await delay(400);
    assert.equal(await evaluate(`document.querySelector('[data-testid="camera-mode"]').textContent`),'THIRD_PERSON');
    await evaluate(`document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))`);
    await waitFor(`!!document.querySelector('.failure')`, 'controlled scenery failure');
    await evaluate(`document.querySelector('.failure button').click()`);
    await waitFor(`!!document.querySelector('.quick-portfolio[open]')`, 'quick portfolio after scenery failure');
    await evaluate(`[...document.querySelectorAll('.quick-nav button')].find(b=>b.textContent==='Contact').click()`);
    assert(await evaluate(`!!document.querySelector('.quick-portfolio a[download]')`), 'Graphics failure blocked professional access');
  }
  assert.equal(errors.length, 0, errors.join('\n'));
  const avatarRequested=requests.some(url=>url.includes('adventurer.glb'));
  assert(!requests.some(url=>url.includes('explorer.glb')),'The rejected primitive character was loaded');
  if(expectCharacter)assert(avatarRequested,'The replacement character was not requested');
  const result={passed:true,thirdPerson:true,firstPerson:false,quickPortfolio:true,avatarRequested,characterRequired:expectCharacter,mouseControl,audioStarted:audioStates.includes('running'),fullRoute:process.env.FULL_ROUTE==='1',adventureRoute:adventureRoute&&process.env.FULL_ROUTE==='1',plankPauseAndQuick:process.env.FULL_ROUTE==='1'&&!reducedMotion,gatePauseAndQuick:process.env.FULL_ROUTE==='1',summitContactRecovery:process.env.FULL_ROUTE==='1',reducedMotion,quality:lowGraphics?'LOW':'MEDIUM',renderer,screenshots:output,movement:{before,after},errors};
  await writeFile(resolve(output,'result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
} catch (error) {
  await screenshot('failure').catch(()=>{});
  await writeFile(resolve(output,'failure.txt'),await evaluate('document.body.innerText').catch(()=>''));
  await writeFile(resolve(output,'result.json'),JSON.stringify({passed:false,error:String(error),errors},null,2));
  throw error;
} finally {
  await writeFile(resolve(output, 'performance.json'), JSON.stringify(performanceBaseline, null, 2));
  await writeFile(resolve(output, 'chrome.log'), browserLog);
  await writeFile(resolve(output, 'errors.json'), JSON.stringify(errors, null, 2));
  try { await send('Browser.close', {}, false); } catch { child.kill(); }
  recoveryInput?.close();
}
}
await run();
