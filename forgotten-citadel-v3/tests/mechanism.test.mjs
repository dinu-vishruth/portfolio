import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useGame } from '../src/game/store.ts';
import { runtime } from '../src/game/runtime.ts';
import { discoveries } from '../src/portfolio/discoveries.ts';
import { advanceMechanism, crankAngle, CRANK_SECONDS, freshMechanism, mechanismPose, REVEAL_SECONDS } from '../src/mission/mechanism.ts';
import { freshMission, normalizeMission } from '../src/mission/progress.ts';
import { ARTIFACTS } from '../src/world/workshopLayout.ts';
import { interactionTarget,interactionAim } from '../src/mission/interactions.ts';
import { nearbyDiscovery } from '../src/portfolio/discoveries.ts';
import { clockSolution } from '../src/portfolio/expedition.ts';
import { clockClue } from '../src/mission/clock.ts';
import { readFile } from 'node:fs/promises';

test('accepted crank completes one turn, rejected crank strains and returns',()=>{
  const angles=Array.from({length:61},(_,i)=>crankAngle(CRANK_SECONDS*i/60,true));
  assert.equal(Math.abs(angles[0]),0);
  assert(angles.every((value,i)=>i===0||value<=angles[i-1]));
  assert(Math.abs(angles[30]+Math.PI)<1e-8);
  assert.equal(angles[60],-Math.PI*2);
  assert.equal(crankAngle(10,true),angles[60]);
  assert(crankAngle(CRANK_SECONDS/2,false)<-.2);
  assert(Math.abs(crankAngle(CRANK_SECONDS,false))<1e-8);
});

function readyClock() {
  useGame.getState().replay();
  useGame.setState({ state:'EXPLORING',level:'MISSION',quickOpen:false,reducedMotion:false,
    mission:{...freshMission(),journalRead:true,timberCollected:true,plankPlaced:true,skillsRead:true,ropeCrossed:true,checkpoint:'chamber'},
    unlocked:['about','skills'],checkpoint:'chamber' });
  const p=discoveries.find(d=>d.id==='projects').position;
  runtime.player.position={...p,y:p.y+.905};
  return useGame.getState();
}

test('a visible crank works from its right-hand reach volume outside the old notebook trigger',()=>{
  readyClock();runtime.player.position={x:7.2,y:4.905,z:-32.7};runtime.player.grounded=true;
  assert.equal(nearbyDiscovery(runtime.player.position),undefined,'Reproduce the former mismatched activation guard');
  runtime.camera.valid=false;runtime.interactionVisible=()=>true;
  const eye={...runtime.player.position,y:runtime.player.position.y+.745},aim=interactionAim('clock-crank',runtime.player.position);
  Object.assign(runtime.look,{yaw:Math.atan2(eye.x-aim.x,eye.z-aim.z),pitch:Math.atan2(eye.y-aim.y,Math.hypot(eye.x-aim.x,eye.z-aim.z))});
  assert.equal(interactionTarget(runtime.player.position,true,useGame.getState(),runtime.look,()=>true),'clock-crank');
  assert.equal(useGame.getState().interact('clock-crank'),false);
  assert.equal(useGame.getState().clockAttempts,1);
  for(const i of [1,1,2])assert(useGame.getState().rotateClockDrum(i));
  assert(useGame.getState().interact('clock-crank'));
  assert.equal(useGame.getState().clockSolved,true);assert.equal(runtime.presentation.kind,'crank');
  useGame.getState().tickMechanism(.05);assert(useGame.getState().mechanism.elapsed>0);
});

test('a successful manual journal turn closes the page, starts the handle and fully opens the gate',()=>{
  readyClock();useGame.getState().openJournal('projects');
  assert.equal(useGame.getState().submitClock(),false);
  assert.equal(useGame.getState().journalSection,'projects');
  for(const [i,n] of clockSolution.entries())for(let j=0;j<n;j++)assert(useGame.getState().rotateClockDrum(i));
  const before=runtime.presentation.serial;
  assert(useGame.getState().submitClock());
  assert.equal(runtime.presentation.serial,before+1);assert.equal(runtime.presentation.kind,'crank');
  assert.equal(useGame.getState().journalSection,null);
  assert.equal(useGame.getState().mission.clockAssisted,false);
  for(let i=0;i<500;i++)useGame.getState().tickMechanism(1/60);
  assert(useGame.getState().mechanism.opened);
  assert(useGame.getState().unlocked.includes('projects'));
});

test('dedicated crank action checks the current drums without turning the one under the reticle',()=>{
  readyClock();runtime.camera.valid=false;runtime.player.grounded=true;
  runtime.player.position={x:5.7,y:4.905,z:-33.35};
  Object.assign(runtime.look,{yaw:0,pitch:.28});
  runtime.interactionVisible=()=>true;
  assert.equal(interactionTarget(runtime.player.position,true,useGame.getState(),runtime.look,()=>true),'clock-drum-1');
  assert.equal(useGame.getState().turnNearbyCrank(),false);
  assert.equal(useGame.getState().clockAttempts,1);
  for(const [i,n] of clockSolution.entries())for(let j=0;j<n;j++)assert(useGame.getState().rotateClockDrum(i));
  runtime.interactionVisible=()=>false;
  assert.equal(useGame.getState().turnNearbyCrank(),false);
  assert.deepEqual(useGame.getState().clockAlignment,clockSolution);
  runtime.interactionVisible=()=>true;
  assert(useGame.getState().turnNearbyCrank());
  assert.equal(useGame.getState().mission.clockSolved,true);
});

test('the crank sign and the grip both target the wheel, even at short range',()=>{
  readyClock();const p={x:7.04,y:4.905,z:-33.94},eye={...p,y:5.65};
  for(const target of [{x:7.1,y:5.7,z:-34.55},{x:7.28,y:5.08,z:-34.25}]){
    const view={yaw:Math.atan2(eye.x-target.x,eye.z-target.z),pitch:Math.atan2(eye.y-target.y,Math.hypot(eye.x-target.x,eye.z-target.z))};
    assert.equal(interactionTarget(p,true,useGame.getState(),view,()=>true),'clock-crank');
  }
});

test('puzzle clues and public controls never print the solution or offer an automatic solve',async()=>{
  assert(!/sun|moon|compass/i.test([...clockClue.lines,clockClue.hint].join(' ')));
  for(const file of ['ui/ClockControls.tsx','ui/FieldJournal.tsx','ui/Interface.tsx','world/ClockInscription.tsx']){
    const source=await readFile(new URL('../src/'+file,import.meta.url),'utf8');
    assert(!/Sun\s*[·,]\s*Compass\s*[·,]\s*Moon/i.test(source),file+' reveals the solution');
    assert(!source.includes('Open the mechanism for me'),file+' bypasses the puzzle');
    assert(!source.includes('submitClock(true)'),file+' bypasses the puzzle');
    assert(!source.includes('The light is Sun'),file+' reveals symbol meanings');
  }
});

test('only one of all 27 physical drum alignments unlocks; wrong attempts preserve the drums',()=>{
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
    readyClock();const code=[a,b,c];
    code.forEach((turns,i)=>{for(let n=0;n<turns;n++)assert(useGame.getState().rotateClockDrum(i));});
    assert.deepEqual(useGame.getState().clockAlignment,code);
    const solved=a===0&&b===2&&c===1;
    assert.equal(useGame.getState().submitClock(),solved);
    assert.equal(useGame.getState().mission.clockSolved,solved);
    assert.equal(useGame.getState().mission.clockAssisted,false);
    assert.deepEqual(useGame.getState().clockAlignment,code);
    assert.equal(useGame.getState().clockAttempts,solved?0:1);
    assert.equal(useGame.getState().journalSection,null);
  }
});

test('physical and journal drums share one alignment; disabled contexts cannot solve or rotate',()=>{
  readyClock();useGame.getState().rotateClockDrum(1);
  useGame.getState().openJournal('projects');useGame.getState().rotateClockDrum(1);useGame.getState().rotateClockDrum(2);
  assert.deepEqual(useGame.getState().clockAlignment,[0,2,1]);
  for(const overrides of [{state:'PAUSED'},{quickOpen:true},{level:'LAB'},{journalSection:'about'},{placement:0},{traversal:{kind:'climb'}}]){
    const before=useGame.getState();useGame.setState(overrides);
    assert.equal(useGame.getState().rotateClockDrum(0),false);assert.equal(useGame.getState().submitClock(true),false);
    useGame.setState(before);
  }
  assert.equal(useGame.getState().rotateClockDrum(-1),false);
  assert.equal(useGame.getState().rotateClockDrum(.5),false);
  runtime.player.position={x:30,y:.905,z:30};assert.equal(useGame.getState().submitClock(true),false);
  readyClock();assert.equal(useGame.getState().submitClock(true),true);
  assert.equal(useGame.getState().mission.clockAssisted,true);assert.deepEqual(useGame.getState().clockAlignment,[0,2,1]);
});

test('the eight-second reveal bounds time, freezes, resets and fully clears its door',()=>{
  let m=freshMechanism();
  for(const dt of [-1,NaN,Infinity])assert.equal(advanceMechanism(m,true,true,false,dt).elapsed,0);
  assert.equal(advanceMechanism(m,true,true,false,99).elapsed,.05);
  for(let i=0;i<159;i++)m=advanceMechanism(m,true,true,false,.05);
  assert.equal(m.opened,false);assert(m.elapsed<REVEAL_SECONDS);
  assert.equal(advanceMechanism(m,true,false,false,1),m);
  for(let i=0;i<2;i++)m=advanceMechanism(m,true,true,false,.05);
  assert.deepEqual(m,{elapsed:8,opened:true});assert.equal(advanceMechanism(m,true,true,false,.05),m);
  assert.deepEqual(advanceMechanism(m,false,true,false,.05),freshMechanism());
  assert.equal(mechanismPose(0).lift,0);assert.equal(mechanismPose(8).lift,3.1);
  assert.deepEqual(advanceMechanism(freshMechanism(),true,true,true,0),freshMechanism(true));
});

test('reading, Q and pause freeze the actual reveal; skip and recovery produce a safe destination',()=>{
  readyClock();assert(useGame.getState().submitClock(true));useGame.getState().tickMechanism(.05);
  const elapsed=useGame.getState().mechanism.elapsed;
  for(const overrides of [{state:'PAUSED'},{quickOpen:true},{journalSection:'projects'}]){
    const before=useGame.getState();useGame.setState(overrides);
    useGame.getState().tickMechanism(.05);assert.equal(useGame.getState().mechanism.elapsed,elapsed);useGame.setState(before);
  }
  useGame.getState().restart();assert.deepEqual(useGame.getState().mechanism,freshMechanism(true));
  readyClock();assert.equal(useGame.getState().skipMechanism(),false);useGame.getState().submitClock(true);
  useGame.setState({state:'PAUSED'});assert(useGame.getState().skipMechanism());
  assert.deepEqual(useGame.getState().mechanism,freshMechanism(true));
  useGame.getState().replay();assert.deepEqual(useGame.getState().mechanism,freshMechanism());
  assert.deepEqual(useGame.getState().clockAlignment,[0,0,0]);assert.equal(useGame.getState().mission.workshopEntered,false);
});

test('workshop entry and each artifact require the open passage, correct floor and local position',()=>{
  readyClock();useGame.getState().submitClock(true);
  runtime.player.position={x:2,y:4.905,z:-40};
  assert.equal(useGame.getState().enterWorkshop(),false);useGame.getState().skipMechanism();
  runtime.player.position.y=8.905;assert.equal(useGame.getState().enterWorkshop(),false);
  runtime.player.position.y=4.905;assert(useGame.getState().enterWorkshop());
  for(const a of ARTIFACTS){
    runtime.player.position={x:2,y:8.905,z:a.position.z};assert.equal(useGame.getState().inspectArtifact(a.index),false);
    runtime.player.position.y=4.905;assert(useGame.getState().inspectArtifact(a.index));
    assert.equal(useGame.getState().selectedProject,a.index);assert.equal(useGame.getState().journalSection,'projects');useGame.getState().closeJournal();
  }
  runtime.player.position={x:6,y:4.905,z:-40};assert.equal(useGame.getState().inspectArtifact(0),false);
});

test('additive version-two saves retain old earned Contact and reject unearned workshop/assistance',()=>{
  const old={version:2,journalRead:true,plankPlaced:true,skillsRead:true,clockSolved:true,checkpoint:'summit'};
  assert.equal(normalizeMission(old).workshopEntered,true);assert.equal(normalizeMission(old).clockAssisted,false);
  assert.equal(normalizeMission({...old,checkpoint:'chamber'}).workshopEntered,false);
  const forged=normalizeMission({...old,skillsRead:false,workshopEntered:true,clockAssisted:true});
  assert.equal(forged.clockSolved,false);assert.equal(forged.clockAssisted,false);assert.equal(forged.workshopEntered,false);
});
