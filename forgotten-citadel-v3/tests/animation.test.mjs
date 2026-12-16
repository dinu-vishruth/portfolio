import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Object3D,Vector3 } from 'three';
import { freshBlend,advanceBlend,locomotionIntent } from '../src/animation/locomotion.ts';
import { LimbIK } from '../src/animation/ik.ts';
import { visibleGround } from '../src/animation/ground.ts';
import { advanceMotion,freshMotion } from '../src/player/movement.ts';

test('locomotion blending is continuous, normalized and freezes during paused presentation',()=>{
  let blend=freshBlend();
  for(const speed of [0,.3,1.4,2.5,3.6,5,6.2,3.6,1,0])for(let i=0;i<60;i++){
    const next=advanceBlend(blend,{state:'locomotion',speed,active:true},1/60);
    assert(Math.abs(next.idle+next.walk+next.jog+next.sprint-1)<1e-9);assert(Math.abs(next.speed-blend.speed)<1.5);assert(next.phase>=0&&next.phase<1);blend=next;
  }
  assert.equal(advanceBlend(blend,{state:'journal',speed:6,active:false},1),blend);
  assert.deepEqual(advanceBlend(blend,{state:'locomotion',speed:3,active:true},99),advanceBlend(blend,{state:'locomotion',speed:3,active:true},.05));
});

test('contextual poses override stale movement instead of falling while climbing or walking while reading',()=>{
  const input={state:'EXPLORING',journal:false,quick:false,placement:false,carrying:false,traversal:null,movement:'WALKING',grounded:true,speed:3.6,inspecting:false};
  assert.equal(locomotionIntent({...input,journal:true}).state,'journal');assert.equal(locomotionIntent({...input,journal:true}).speed,0);
  assert.equal(locomotionIntent({...input,traversal:'climb',grounded:false}).state,'climb');
  assert.equal(locomotionIntent({...input,traversal:'swing',grounded:false}).state,'swing');
  assert.equal(locomotionIntent({...input,carrying:true}).state,'carry');
  assert.equal(locomotionIntent({...input,quick:true}).active,false);
});

test('two-bone IK reaches a nearby target without stretching, including a transformed parent',()=>{
  const parent=new Object3D(),upper=new Object3D(),lower=new Object3D(),tip=new Object3D();parent.position.set(2,1,3);parent.rotation.y=.7;parent.add(upper);upper.add(lower);lower.add(tip);lower.position.y=-.45;tip.position.y=-.45;parent.updateMatrixWorld(true);
  const target=new Vector3(2.25,.3,3.1),pole=new Vector3(2.5,.6,3.8),ik=new LimbIK(upper,lower,tip);ik.solve(target,pole);
  const actual=new Vector3();tip.getWorldPosition(actual);assert(actual.distanceTo(target)<.005);
  assert.equal(lower.position.length(),.45);assert.equal(tip.position.length(),.45);
  ik.solve(new Vector3(20,10,30),pole);tip.getWorldPosition(actual);const origin=new Vector3();upper.getWorldPosition(origin);assert(actual.distanceTo(origin)<.901);
});

test('foot grounding uses the visible tread instead of the hidden ramp',()=>{
  assert(Math.abs(visibleGround(6,-40.3,4.1)-4.2)<1e-8);
  assert.equal(visibleGround(3,-44,4),4);
  assert.equal(visibleGround(6,-40.3,0),0,'A tread on another floor cannot capture the foot');
});

test('precision walking has its own steady speed and preserves fine control alongside the faster jog and unchanged sprint',()=>{
  for(const [walk,sprint,expected] of [[true,false,1.45],[false,false,3.95],[false,true,6.2]]){
    const m=freshMotion();m.grounded=true;
    for(let i=0;i<120;i++)advanceMotion(m,{x:0,z:-1,walk,sprint,jumpQueued:false},0,1/60);
    assert(Math.abs(Math.hypot(m.velocity.x,m.velocity.z)-expected)<1e-8);
  }
});
