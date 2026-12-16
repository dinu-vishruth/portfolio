import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useGame } from '../src/game/store.ts';
import { runtime } from '../src/game/runtime.ts';
import { freshMission,normalizeMission,nearTimber } from '../src/mission/progress.ts';
import { TIMBER_REST } from '../src/world/harborDesign.ts';
import { guidanceStage,timedHintTier,advanceGuidance } from '../src/mission/guidance.ts';
import { interactionTarget,interactionAim } from '../src/mission/interactions.ts';

const game=()=>useGame.getState();
function ready(){game().replay();useGame.setState({state:'EXPLORING',quickOpen:false,level:'MISSION',reducedMotion:false,mission:{...freshMission(),journalRead:true},unlocked:['about']});runtime.player.grounded=true;runtime.player.position={x:TIMBER_REST.position[0]-.8,y:.905,z:TIMBER_REST.position[2]};}

test('finding timber is separate from placing it and cannot be skipped from the stair or pause menu',()=>{
  ready();const storage={...runtime.player.position};
  assert(Math.hypot(storage.x+7,storage.z+4.2)>14,'Supplies must be away from the broken stair');
  runtime.player.position={x:-7,y:2.305,z:-4.2};assert.equal(game().placePlank(),false);
  game().togglePause();assert.equal(game().finishPlank(true),false);game().togglePause();
  assert.equal(game().takeTimber(),false);runtime.player.position=storage;assert(nearTimber(storage));assert(game().takeTimber());
  assert.equal(game().mission.timberCollected,true);assert.equal(game().mission.plankPlaced,false);assert.equal(game().takeTimber(),false);
  assert.equal(game().placePlank(),false);game().togglePause();assert.equal(game().finishPlank(true),false);game().togglePause();
  runtime.player.position={x:-7,y:2.305,z:-4.2};assert(game().placePlank());
  for(let i=0;i<24;i++)game().tickPlacement(.05);
  assert(game().mission.plankPlaced);assert.equal(game().mission.plankAssisted,false);
});

test('pickup checks range, floor, grounding, journal and active state; recovery preserves the found item',()=>{
  ready();
  for(const patch of [{state:'PAUSED'},{quickOpen:true},{journalSection:'about'},{level:'LAB'},{placement:0},{traversal:{kind:'climb'}},{mission:freshMission()}]){
    const before=game();useGame.setState(patch);assert.equal(game().takeTimber(),false);useGame.setState(before);
  }
  runtime.player.grounded=false;assert.equal(game().takeTimber(),false);runtime.player.grounded=true;
  runtime.player.position.y=4.905;assert.equal(game().takeTimber(),false);runtime.player.position.y=.905;
  assert(game().takeTimber());game().restart();assert(game().mission.timberCollected);assert.equal(game().mission.plankPlaced,false);
  assert.equal(normalizeMission(game().mission).timberCollected,true);game().replay();assert.equal(game().mission.timberCollected,false);
});

test('timber targeting follows its new source; the missing steps have no placement prompt without the item',()=>{
  ready();
  const p=runtime.player.position,aim=interactionAim('timber',p),dx=aim.x-p.x,dz=aim.z-p.z;
  const view={yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(p.y+.745-aim.y,Math.hypot(dx,dz))};
  assert.equal(interactionTarget(p,true,game(),view,()=>true),'timber');
  assert.equal(interactionTarget(p,true,game(),view,()=>false),null);
  game().takeTimber();assert.equal(interactionTarget(p,true,game(),view,()=>true),null);
  ready();runtime.player.position={x:-7,y:2.305,z:-4.2};
  assert.equal(interactionTarget(runtime.player.position,true,game(),{yaw:0,pitch:.65},()=>true),null);
});

test('the required rope event needs an intentional swing release and grounded far-roof landing, including the return arc',()=>{
  ready();useGame.setState(s=>({mission:{...s.mission,timberCollected:true,plankPlaced:true,skillsRead:true}}));
  runtime.player.position={x:3,y:4.905,z:-24};assert.equal(game().finishRopeLanding(),false);
  game().setCheckpoint('crossing');assert.equal(game().checkpoint,'arrival');
  for(const t of [{kind:'mount',elapsed:.2},{kind:'climb',position:{x:-7,y:5,z:-22}}]){
    useGame.setState({traversal:t});game().markRopeRelease();assert.equal(game().ropeFlight,false);
  }
  useGame.setState({traversal:{kind:'swing',angle:.95,omega:-.1}});game().markRopeRelease();assert(game().ropeFlight);
  useGame.setState({traversal:null});runtime.player.grounded=false;assert.equal(game().finishRopeLanding(),false);
  runtime.player.grounded=true;assert(game().finishRopeLanding());assert(game().mission.ropeCrossed);assert.equal(game().ropeFlight,false);
  game().setCheckpoint('crossing');assert.equal(game().checkpoint,'crossing');
});

test('first footfall at the far lip or on the adjoining bridge records the swing before the crank',()=>{
  for(const p of [{x:1.01,y:4.905,z:-24.4},{x:3,y:4.905,z:-26.34}]){
    ready();
    useGame.setState(s=>({mission:{...s.mission,timberCollected:true,plankPlaced:true,skillsRead:true},ropeFlight:true}));
    runtime.player.position=p;
    assert(game().finishRopeLanding());assert(game().mission.ropeCrossed);
  }
});

test('failed landings/recovery clear transient rope credit; old earned saves still load safely',()=>{
  ready();useGame.setState(s=>({mission:{...s.mission,timberCollected:true,plankPlaced:true,skillsRead:true},ropeFlight:true}));
  runtime.player.position={x:-7,y:4.905,z:-21};assert.equal(game().finishRopeLanding(),false);assert.equal(game().ropeFlight,false);
  useGame.setState({ropeFlight:true});game().restart();assert.equal(game().ropeFlight,false);assert.equal(game().mission.ropeCrossed,false);
  const old={version:2,journalRead:true,plankPlaced:true,skillsRead:true,clockSolved:true,checkpoint:'summit'};
  const restored=normalizeMission(old);assert(restored.timberCollected&&restored.ropeCrossed&&restored.workshopEntered);assert.equal(restored.checkpoint,'summit');
  const forged=normalizeMission({...old,ropeCrossed:false});assert.equal(forged.clockSolved,false);assert.equal(forged.checkpoint,'rooftops');
});

test('search hints leave discovery time and never reveal supplies immediately',()=>{
  ready();assert.equal(guidanceStage(game().mission,false),'salvage');
  for(const t of [0,18,34.99])assert.equal(timedHintTier(t,'salvage'),0);
  assert.equal(timedHintTier(35,'salvage'),1);assert.equal(timedHintTier(79.99,'salvage'),1);assert.equal(timedHintTier(80,'salvage'),2);
  assert.equal(advanceGuidance({stage:'salvage',elapsed:79.99},'salvage',.05,true).elapsed,80);
  game().takeTimber();assert.equal(guidanceStage(game().mission,false),'repair');
});
