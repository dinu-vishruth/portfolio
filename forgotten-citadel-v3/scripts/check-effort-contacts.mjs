import {readFile,writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Group,Object3D,Vector3} from 'three';
import {characterRig} from '../src/animation/rig.ts';
import {EffortRig} from '../src/animation/effortRig.ts';
import {CLIMB,ROPE,swingPosition,advanceTraversal} from '../src/player/traversal.ts';
const bytes=await readFile('public/assets/models/adventurer.glb'),n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n));
doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;
delete doc.images;delete doc.textures;delete doc.samplers;delete doc.extensionsRequired;delete doc.extensionsUsed;
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const bin=bytes.subarray(20+n),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
const raw=Buffer.concat([header,json,bin]),gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const rig=characterRig(gltf.scene),effort=new EffortRig(rig),body=new Group(),p=new Group(),v=new Vector3();body.add(p);p.add(gltf.scene);
const mixer=new AnimationMixer(gltf.scene),idle=mixer.clipAction(gltf.animations.find(a=>a.name==='Idle')).play();idle.timeScale=0;
const reset=position=>{body.position.copy(position);p.position.set(0,-.905,0);p.quaternion.identity();rig.reset();idle.time=.1;mixer.update(0);body.updateMatrixWorld(true);};
const distance=(bone,target)=>{bone.getWorldPosition(v);return v.distanceTo(new Vector3(target.x,target.y,target.z));};
const report={carry:[],climb:[],mantle:[],swing:[]};
for(const angle of [-.84,-.44,0,.52,.87]){
  const centre=swingPosition(angle);
  reset(centre);p.rotation.set(0,-Math.PI/2,0,'YXZ');
  effort.swing(p,angle,.83,-1,1);
  for(const [side,arm] of [[-1,rig.leftArm],[1,rig.rightArm]]){
    const grip=p.localToWorld(new Vector3(side*.046,.905+ROPE.gripOffset+side*.068,-.15));
    const error=distance(arm.tip,grip);
    report.swing.push({angle,side,error});
    assert(error<.025,'Rope wrist outside grip by '+error+' at '+angle);
  }
}
reset({x:0,y:.905,z:0});const panel=new Object3D();panel.position.set(0,.92,-.39);panel.rotation.set(Math.PI/2,Math.PI/2,0);gltf.scene.add(panel);effort.lean(p,.055);effort.carryHands(p,panel,null,1);
for(const [i,arm] of [rig.leftArm,rig.rightArm].entries()){const target=panel.localToWorld(new Vector3(.71,.10,i===0?-.27:.27));const error=distance(arm.tip,target);report.carry.push({hand:i,error});assert(error<.035,`Carry hand ${i} floats ${error}m from panel`);}
let t={kind:'climb',position:{x:CLIMB.x,y:CLIMB.foot,z:CLIMB.z}},frame=0;
const strafe=process.argv.includes('--left')?-1:process.argv.includes('--right')?1:0;
while(t&&frame++<240){
  const step=advanceTraversal(t,{x:strafe,z:-1,sprint:false,jumpQueued:false},1/60);t=step.traversal;
  if(!t)break;reset(step.position);
  if(t.kind==='climb'){effort.climb(p,t,1);const handErrors=[rig.leftArm,rig.rightArm].map((a,i)=>distance(a.tip,t.contacts.hands[i]));const footErrors=[rig.leftLeg,rig.rightLeg].map((a,i)=>distance(a.tip,t.contacts.feet[i]));report.climb.push({phase:t.phase,handErrors,footErrors,kneeZ:[rig.leftLeg,rig.rightLeg].map(leg=>leg.lower.getWorldPosition(v).z)});}
  else if(t.kind==='mantle'){effort.mantle(p,t,step.position.y,1);report.mantle.push({progress:t.elapsed/1.2,hipY:rig.pelvis.getWorldPosition(v).y,headY:rig.head.getWorldPosition(v).y,handErrors:[rig.leftArm,rig.rightArm].map((arm,i)=>distance(arm.tip,{x:t.contacts.hands[i].x,y:6.055,z:-23.14}))});}
}
assert.equal(t,null,'Climb must complete');
assert(Math.max(...report.climb.flatMap(r=>r.handErrors))<.025,`Climb hands must reach their authored contacts: ${Math.max(...report.climb.flatMap(r=>r.handErrors))}`);
assert(Math.max(...report.climb.flatMap(r=>r.footErrors))<.025,`Climb boots must reach their supporting ledges: ${Math.max(...report.climb.flatMap(r=>r.footErrors))}`);
assert(Math.max(...report.mantle.filter(r=>r.progress<.58).flatMap(r=>r.handErrors))<.025,'Mantle palms must stay on coping until release');
assert(Math.min(...report.climb.flatMap(r=>r.kneeZ))>=-23.041,'Climbing knees need clearance in front of the stone face');
await mkdir('test-results/weight-and-climb',{recursive:true});await writeFile(`test-results/weight-and-climb/contacts${strafe<0?'-left':strafe>0?'-right':''}.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify({maxSwingGripError:Math.max(...report.swing.map(x=>x.error)),carry:report.carry,maxClimbHandError:Math.max(...report.climb.flatMap(r=>r.handErrors)),maxClimbFootError:Math.max(...report.climb.flatMap(r=>r.footErrors)),minKneeZ:Math.min(...report.climb.flatMap(r=>r.kneeZ)),mantleSamples:report.mantle.length,maxPlantedMantleHandError:Math.max(...report.mantle.filter(r=>r.progress<.58).flatMap(r=>r.handErrors))}));
