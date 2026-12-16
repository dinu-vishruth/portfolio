import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orbitPose,recoverDistance } from '../src/camera/orbit.ts';
import { THIRD_PERSON } from '../src/core/config.ts';
import { interactionTarget,interactionAim } from '../src/mission/interactions.ts';
import { freshMission } from '../src/mission/progress.ts';

test('third-person orbit follows all four camera-relative headings with a bounded shoulder/zoom',()=>{
  const p={x:3,y:.905,z:4};
  for(let i=0;i<4;i++){
    const yaw=i*Math.PI/2,pose=orbitPose(p,yaw,.18,3.3);
    const eye=pose.eye,along=(eye.x-p.x)*Math.sin(yaw)+(eye.z-p.z)*Math.cos(yaw);
    assert(Math.abs(along-3.3*Math.cos(.18))<1e-8);
    assert(Math.abs(Math.hypot(eye.x-p.x,eye.z-p.z)-Math.hypot(3.3*Math.cos(.18),THIRD_PERSON.shoulder))<1e-8);
    assert(pose.eye.y>pose.pivot.y);
  }
  assert.deepEqual(orbitPose(p,0,99,99),orbitPose(p,0,THIRD_PERSON.maxPitch,THIRD_PERSON.maxDistance));
  assert.deepEqual(orbitPose(p,0,-99,-99),orbitPose(p,0,THIRD_PERSON.minPitch,THIRD_PERSON.minDistance));
});

test('camera obstruction pulls in immediately, eases back out and cannot use a long frame to jump',()=>{
  assert.equal(recoverDistance(3,.3,1/60),.3);
  const back=recoverDistance(.3,3,1/60);assert(back>.3&&back<.7);
  assert.equal(recoverDistance(.3,3,99),recoverDistance(.3,3,.05));
  assert.equal(recoverDistance(.3,3,1/60,true),3);
  assert.equal(recoverDistance(.3,3,NaN),.3);
});

test('third-person interaction uses actual lens/FOV while preserving character reach and both visibility rays',()=>{
  const game={state:'EXPLORING',level:'MISSION',quickOpen:false,journalSection:null,traversal:null,placement:null,mission:{...freshMission(),skillsRead:true}};
  const p={x:5.7,y:4.905,z:-33.35},target=interactionAim('clock-drum-1',p),eye={x:6.02,y:6.1,z:-30};
  const dx=target.x-eye.x,dz=target.z-eye.z;
  const view={eye,fov:60,aspect:16/9,yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(eye.y-target.y,Math.hypot(dx,dz))};
  let rays=0;
  assert.equal(interactionTarget(p,true,game,view,()=>{rays++;return true;}),'clock-drum-1');assert.equal(rays,2);
  assert.equal(interactionTarget(p,true,game,view,origin=>origin!==eye),null,'A lens blocked by a wall cannot show the prompt');
  assert.equal(interactionTarget(p,true,game,view,origin=>origin===eye),null,'A camera around a corner cannot grant reach through a wall');
  assert.equal(interactionTarget({...p,z:-29},true,game,view,()=>true),null,'Moving the lens close never extends physical reach');
});
