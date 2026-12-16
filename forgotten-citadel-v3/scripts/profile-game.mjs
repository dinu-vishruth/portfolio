// Isolated Chrome profiling fallback. Uses the same CDP pipe and native game
// controls as browser-check; never reads or changes a running user's game.
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const output=resolve(process.env.PROFILE_OUTPUT??'test-results/performance/baseline');
await mkdir(output,{recursive:true});
const chrome=spawn(process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-sandbox','--no-first-run','--no-default-browser-check',
  '--disable-extensions','--disable-background-networking','--remote-debugging-pipe',
  `--user-data-dir=${resolve(output,'chrome-profile')}`,'about:blank',
],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
let serial=0,buffer='',session,log='';
const pending=new Map(),errors=[];
chrome.stderr.on('data',b=>log+=b);
chrome.on('error',e=>{for(const p of pending.values())p.reject(e);});
chrome.stdio[4].on('data',b=>{
  buffer+=b.toString();let end;
  while((end=buffer.indexOf('\0'))!==-1){
    const msg=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
    const p=pending.get(msg.id);
    if(p){pending.delete(msg.id);msg.error?p.reject(new Error(JSON.stringify(msg.error))):p.resolve(msg.result);}
    if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')errors.push(msg.params.args.map(a=>a.value??a.description).join(' '));
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description??msg.params.exceptionDetails.text);
  }
});
function send(method,params={},page=true){
  const id=++serial;
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{pending.delete(id);reject(new Error(`Timeout: ${method}`));},25000);
    pending.set(id,{resolve:r=>{clearTimeout(timeout);resolve(r);},reject:e=>{clearTimeout(timeout);reject(e);}});
    chrome.stdio[3].write(JSON.stringify({id,method,params,...(page&&session?{sessionId:session}:{})})+'\0');
  });
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function waitFor(expression){for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(200);}throw new Error(`Not ready: ${expression}`);}
async function click(text){assert(await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)});b?.click();return !!b;})()`),text);await delay(250);}
async function settings(quality,mode){
  await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);
  await waitFor(`!!document.querySelector('.pause-panel[open]')`);
  await evaluate(`(()=>{for(const [selector,value] of [['.settings select',${JSON.stringify(quality)}],['[aria-label="Camera view"]',${JSON.stringify(mode)}]]){const s=document.querySelector(selector);if(!s)throw new Error(selector);s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
  await click('Continue exploring');await delay(2500);
}
function summarize(profile){
  const nodes=new Map(profile.nodes.map(n=>[n.id,n])),totals=new Map();
  for(let i=0;i<(profile.samples?.length??0);i++){
    const n=nodes.get(profile.samples[i]),fn=n.callFrame.functionName||'(anonymous)',url=n.callFrame.url;
    const key=fn+' '+url;const row=totals.get(key)??{fn,url,selfMs:0};row.selfMs+=(profile.timeDeltas?.[i]??0)/1000;totals.set(key,row);
  }
  return [...totals.values()].sort((a,b)=>b.selfMs-a.selfMs).slice(0,25);
}
async function capture(name,walking=false){
  if(walking)await send('Input.dispatchKeyEvent',{type:'keyDown',key:'d',code:'KeyD'});
  await send('Profiler.enable');await send('Profiler.setSamplingInterval',{interval:500});await send('Profiler.start');
  const frames=await evaluate(`new Promise(resolve=>{const times=[],start=performance.now();let prior;function frame(now){if(prior!==undefined)times.push(now-prior);prior=now;if(now-start<${walking?1200:6000})requestAnimationFrame(frame);else{times.sort((a,b)=>a-b);resolve({frames:times.length,elapsedMs:now-start,meanMs:times.reduce((a,b)=>a+b,0)/times.length,p50Ms:times[Math.floor(times.length*.50)],p95Ms:times[Math.floor(times.length*.95)],over33Ms:times.filter(t=>t>33.34).length});}}requestAnimationFrame(frame);})`);
  const {profile}=await send('Profiler.stop');await send('Profiler.disable');
  if(walking)await send('Input.dispatchKeyEvent',{type:'keyUp',key:'d',code:'KeyD'});
  const diagnostics=await evaluate(`Object.fromEntries([...document.querySelectorAll('.debug dl>div')].map(e=>[e.querySelector('dt').textContent,e.querySelector('dd').textContent]))`);
  await writeFile(resolve(output,name+'.cpuprofile'),JSON.stringify(profile));
  const pixels=await evaluate("(()=>{const c=document.querySelector('canvas');return [c.width,c.height]})()");
  const sample={name,...frames,pixels,diagnostics,cpu:summarize(profile)};
  console.log(JSON.stringify({name,...frames,pixels,speed:diagnostics.Speed}));return sample;
}
const samples=[];
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'},false);
  ({sessionId:session}=await send('Target.attachToTarget',{targetId,flatten:true},false));
  await send('Page.enable');await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.removeItem('engineers-legacy-v2');localStorage.removeItem('forgotten-citadel-discoveries-v1');"});
  await send('Page.navigate',{url:process.env.PREVIEW_URL??'http://127.0.0.1:5174/'});
  await waitFor(`!!document.querySelector('.arrival .primary')&&!document.querySelector('.scene-loading')`);
  await click('Start mission');
  await waitFor(`!document.querySelector('.scene-loading')`);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'F3',code:'F3'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'F3',code:'F3'});
  await waitFor(`!!document.querySelector('[data-testid="position"]')`);
  await settings('MEDIUM','THIRD_PERSON');
  // Store a clean frame before profiling without adding readback to samples.
  if(process.env.PROFILE_FRAME==='1'){
    const toggle=async()=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'F3',code:'F3'});await delay(300);};
    await toggle();
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(output,'harbor.png'),Buffer.from(data,'base64'));
    await toggle();
  }
  samples.push(await capture('medium-third-idle'));
  // The notebook pot blocks W at spawn. The clear lane to the right
  // gives a reproducible translation for the full measurement window.
  samples.push(await capture('medium-third-walk',true));
  await evaluate(`document.querySelector('[aria-label="Settings and pause"]').click()`);await click('Return to last landmark');await delay(500);
  await settings('HIGH','THIRD_PERSON');samples.push(await capture('high-third-idle'));
  await settings('LOW','THIRD_PERSON');samples.push(await capture('low-third-idle'));
  await settings('LOW','FIRST_PERSON');samples.push(await capture('low-first-idle'));
  assert.equal(errors.length,0,errors.join('\n'));
}finally{
  await writeFile(resolve(output,'result.json'),JSON.stringify({samples,errors,conditions:{viewport:[1440,900],dpr:1,headless:true,concurrentGameRuns:false,cpuProfilerIntervalUs:500,note:'Same fixed harbor start and camera; built game; frame timings include CPU profiler overhead.'}},null,2));
  await writeFile(resolve(output,'chrome.log'),log);
  try{await send('Browser.close',{},false);}catch{chrome.kill();}
}
