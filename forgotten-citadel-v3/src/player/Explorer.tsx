import { useEffect,useMemo,useRef } from 'react';
import { useFrame,useLoader } from '@react-three/fiber';
import { AnimationMixer,Group,Mesh,MeshStandardMaterial,Object3D,Quaternion,Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { useRapier } from '@react-three/rapier';
import { CitadelAssetLoader } from '../world/assetLoader';
import { runtime } from '../game/runtime';
import { useGame } from '../game/store';
import { GROUNDED_CENTER_HEIGHT } from '../core/config';
import { advanceBlend,freshBlend,locomotionIntent } from '../animation/locomotion';
import { characterRig } from '../animation/rig';
import { contactShade } from '../world/contactShade';
import { visibleGround } from '../animation/ground';
import assetManifest from '../../design/character-source/free-adventurer-manifest.json';
import { advanceCarry,freshCarry } from '../animation/effort';
import { BELAY, ROPE } from './traversal';
import { ease } from './climbContacts';
import { EffortRig } from '../animation/effortRig';
import { CRANK_SECONDS, crankAngle } from '../mission/mechanism';
import { PLACEMENT_SECONDS } from '../mission/progress';

const calibration=assetManifest as unknown as {calibration:{ankleSoleHeight:number};clips:{name:string;referenceSpeed?:number}[]};

// In-place animation deliberately leaves the tested Rapier capsule in charge.
// The GLB contract is metres, feet at Y=0, forward -Z. No legacy mesh fallback.
export function Explorer(){
  const gltf=useLoader(CitadelAssetLoader,'./assets/models/adventurer.glb');
  const {world,rapier}=useRapier();
  const character=useMemo(()=>{
    const scene=clone(gltf.scene),materials:MeshStandardMaterial[]=[];
    scene.traverse(o=>{if(o instanceof Mesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
      // The closed-mouth rig has no speech clips. Its hidden teeth were
      // being skinned and rendered in both the colour and shadow passes.
      if(!Array.isArray(o.material)&&/teeth_base/.test(o.material.name))o.visible=false;
      const original=Array.isArray(o.material)?o.material:[o.material];
      const own=original.map(m=>{
        const owned=m.clone();
        // MPFB's game-engine material template marks even skin as BLEND. Treat
        // solid surfaces as opaque and hair cards as cutouts: otherwise teeth
        // and eyes sort over the face, and clothing loses its depth coverage.
        if(owned instanceof MeshStandardMaterial){owned.transparent=false;owned.depthWrite=true;owned.alphaTest=/short01|eyebrow|eyelash/i.test(owned.name)?.4:0;materials.push(owned);}
        return owned;
      });o.material=Array.isArray(o.material)?own:own[0];
    }});
    const rig=characterRig(scene),mixer=new AnimationMixer(scene);
    const find=(pattern:RegExp)=>gltf.animations.find(c=>pattern.test(c.name));
    const clips=[find(/^idle/i),find(/^walk/i),find(/^(jog|run)/i),find(/^sprint/i)??find(/^run/i)];
    const actions=clips.map((clip,i)=>{if(!clip)return null;const own=clip.clone();own.name=`locomotion-${i}`;const action=mixer.clipAction(own);action.play();action.timeScale=0;return action;});
    const contextual=Object.entries({jump:find(/^JumpStart$/i),fall:find(/^(Fall|Jump|JumpLoop)$/i),land:find(/^(Land|JumpLand)$/i),inspect:find(/^(Interact|Inspect)$/i),mechanical:find(/^Mechanical$/i),placement:find(/^PickUp/i)}).flatMap(([name,clip])=>{
      if(!clip)return [];const own=clip.clone();own.name=`context-${name}`;const action=mixer.clipAction(own);action.play();action.timeScale=0;action.setEffectiveWeight(0);return [{name,action,weight:0,time:0}];
    });
    const carry=new Object3D();carry.name='TimberGrip';carry.position.set(0,.92,-.39);carry.rotation.set(Math.PI/2,Math.PI/2,0);scene.add(carry);
    const strides=clips.map((clip,i)=>{const speed=calibration.clips.find(c=>c.name===clip?.name)?.referenceSpeed??[0,1.4,3.6,6.2][i];return speed*(clip?.duration??1);});
    return {scene,rig,mixer,actions,contextual,materials,carry,strides};
  },[gltf]);
  const pivot=useRef<Group>(null),book=useRef<Group>(null);
  const effort=useMemo(()=>new EffortRig(character.rig),[character]);
  const bootShade=useMemo(()=>[0,1].map(()=>contactShade([[0,0,-.055,.215,.32,.76]])),[]);
  useEffect(()=>()=>bootShade.forEach(s=>s.dispose()),[bootShade]);
  const footLocks=useRef([0,1].map(()=>({position:new Vector3(),active:false,blocked:false,z:0,time:0})));
  const frame=useRef({blend:freshBlend(),phase:0,time:0,context:0,event:-1,eventTime:2,lastTeleport:-1,sourceState:'',landTime:1,swing:{angle:0,omega:0,drive:0,weight:0},carry:freshCarry()});
  const vectors=useMemo(()=>({a:new Vector3(),pole:new Vector3(),foot:new Vector3(),footRotation:new Quaternion(),parentRotation:new Quaternion(),ray:new rapier.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})}),[rapier]);
  useEffect(()=>{
    Object.assign(runtime.character,{ready:true,root:character.scene,leftHand:character.rig.leftArm.tip,rightHand:character.rig.rightArm.tip,carry:character.carry});
    return ()=>{Object.assign(runtime.character,{ready:false,root:null,leftHand:null,rightHand:null,carry:null});character.mixer.stopAllAction();character.mixer.uncacheRoot(character.scene);character.materials.forEach(m=>m.dispose());};
  },[character]);
  useFrame((_,rawDt)=>{
    const game=useGame.getState(),player=runtime.player,f=frame.current,p=pivot.current;
    if(!p)return;
    p.visible=game.viewMode==='THIRD_PERSON'&&game.state!=='MENU'&&game.state!=='LOADING';
    if(!p.visible||game.state==='PAUSED'||game.quickOpen)return;
    const dt=Math.max(0,Math.min(rawDt,.05)),rig=character.rig;
    p.rotation.set(0,p.rotation.y,0,'YXZ');
    p.position.set(0,-GROUNDED_CENTER_HEIGHT,0);
    if(f.lastTeleport!==player.teleportSerial)for(const lock of footLocks.current){lock.active=false;lock.blocked=false;}
    if(f.event!==runtime.presentation.serial){f.event=runtime.presentation.serial;f.eventTime=0;}
    if(!game.journalSection)f.eventTime+=dt;
    f.time+=dt;
    const eventDuration=runtime.presentation.kind==='crank'?CRANK_SECONDS:.85;
    const inspecting=f.eventTime<eventDuration&&runtime.presentation.target!==null;
    const intent=locomotionIntent({state:game.state,journal:!!game.journalSection,quick:game.quickOpen,placement:game.placement!==null,carrying:game.level==='MISSION'&&game.mission.timberCollected&&!game.mission.plankPlaced,traversal:game.traversal?.kind??null,movement:player.movement,grounded:player.grounded,speed:player.speed,inspecting});
    runtime.character.pose=intent.state;
    if(intent.state==='land'&&f.blend.state!=='land')f.landTime=0;
    f.landTime+=dt;
    f.blend=advanceBlend(f.blend,intent,dt);
    const weights=[f.blend.idle,f.blend.walk,f.blend.jog,f.blend.sprint];
    // Source cycles are kept phase aligned across blends. Exported clip metadata
    // supplies the measured source speed; fallback values are only for old files.
    let stride=0,total=0;
    character.actions.forEach((a,i)=>{if(!a||i===0)return;stride+=weights[i]*character.strides[i];total+=weights[i];});
    // In-place source speeds are estimates. Bound cadence as well as stride
    // matching so a fast capsule cannot turn the legs into a rapid shuffle.
    if(total>.01)f.phase=(f.phase+dt*Math.min(2.15,f.blend.speed/Math.max(.25,stride/total)))%1;
    rig.reset();
    const sourceState=game.placement!==null?'placement':intent.state==='jump'||intent.state==='fall'?intent.state:f.landTime<.24?'land':inspecting?(runtime.presentation.kind==='crank'?'mechanical':'inspect'):'';
    let sourceWeight=0;
    for(const source of character.contextual){
      const on=source.name===sourceState;
      if(on&&f.sourceState!==sourceState)source.time=0;
      source.time+=dt;
      // The free library includes deep anticipation and landing crouches. Blend
      // these with locomotion rather than stacking a second full jump on Rapier.
      const strength=source.name==='land'?.4:source.name==='jump'?.65:source.name==='mechanical'?.45:source.name==='fall'?.8:1;
      source.weight+=(Number(on)*strength-source.weight)*(1-Math.exp(-dt*16));sourceWeight+=source.weight;
      source.action.setEffectiveWeight(source.weight);
      const duration=source.action.getClip().duration,rate=source.name==='land'?2:source.name==='jump'?1.5:source.name==='inspect'?duration/.85:source.name==='placement'?duration/PLACEMENT_SECONDS:1;
      source.action.time=source.name==='fall'?(source.time*rate)%duration:Math.min(duration-.001,source.time*rate);
    }
    f.sourceState=sourceState;
    const available=character.actions.reduce((n,a,i)=>n+(a?weights[i]:0),0);
    character.actions.forEach((a,i)=>{if(a){a.setEffectiveWeight(available>0?weights[i]/available*Math.max(0,1-sourceWeight):0);a.time=i===0?f.time%a.getClip().duration:f.phase*a.getClip().duration;}});
    character.mixer.update(0);
    const attached=!!game.traversal;
    let yaw=player.yaw;
    if(game.traversal?.kind==='climb'||game.traversal?.kind==='mantle')yaw=0;
    else if(game.traversal?.kind==='untie'||game.traversal?.kind==='ready')yaw=-.5;
    else if(attached)yaw=-Math.PI/2;
    else if(inspecting&&runtime.presentation.target){const t=runtime.presentation.target;yaw=Math.atan2(player.position.x-t.x,player.position.z-t.z);}
    const turn=Math.atan2(Math.sin(yaw-p.rotation.y),Math.cos(yaw-p.rotation.y));
    if(f.lastTeleport!==player.teleportSerial||game.reducedMotion||(!attached&&!inspecting))p.rotation.y=yaw;else p.rotation.y+=turn*(1-Math.exp(-dt*14));
    f.lastTeleport=player.teleportSerial;
    p.updateWorldMatrix(true,true);
    const context=attached||intent.state==='carry'||intent.state==='journal'||intent.state==='inspect'||intent.state==='jump'||intent.state==='fall';
    f.context+=(Number(context)-f.context)*(1-Math.exp(-dt*14));
    const local=(x:number,y:number,z:number,out=vectors.a)=>{out.set(x,y,z);return p.localToWorld(out);};
    const arm=(side:-1|1,x:number,y:number,z:number,weight=f.context)=>{
      const ik=side===-1?rig.leftArm:rig.rightArm;
      ik.solve(local(x,y,z,vectors.a),local(side*.65,.95,.12,vectors.pole),weight);
    };
    if(intent.state==='journal'){
      arm(-1,-.19,1.2,-.38);arm(1,.18,1.2,-.38);
      rig.leftGrip.curl(.25*f.context);rig.rightGrip.curl(.25*f.context);
      rig.head.rotateX(.22*f.context);
    }else if(intent.state==='carry'||game.placement!==null){
      f.carry=advanceCarry(f.carry,player.speed,player.yaw,dt);
      character.carry.position.set(0,.92,-.39);
      character.carry.rotation.set(Math.PI/2+f.carry.pitch,Math.PI/2,f.carry.roll);
      effort.lean(p,(game.placement===null?.055-.38*Math.sin(Math.PI*runtime.carry.lift):-.35*Math.sin(Math.PI*game.placement/PLACEMENT_SECONDS))*f.context);
    }else if(game.traversal?.kind==='untie'||game.traversal?.kind==='ready'){
      const elapsed=game.traversal.kind==='ready'?BELAY.seconds:game.traversal.elapsed;
      const grip=ease(.2,.55,elapsed),pull=ease(.76,BELAY.seconds,elapsed);
      effort.lean(p,-.29*grip*(1-pull));
      for(const side of [-1,1]){
        const hand=side===-1?rig.leftArm:rig.rightArm;
        const tug=side===1?Math.sin(Math.PI*ease(.48,.85,elapsed)):0;
        vectors.a.copy(BELAY.knot);
        vectors.a.x+=side*.055;vectors.a.y+=pull*(.23+.055*side)-.12*tug;
        vectors.a.z+=.09*tug+.14*pull;
        hand.solve(vectors.a,local(side*.6,1,.1,vectors.pole),grip);
        (side===-1?rig.leftGrip:rig.rightGrip).curl(grip*.8);
      }
    }else if(game.traversal?.kind==='swing'||game.traversal?.kind==='mount'){
      const t=game.traversal,swing=f.swing;
      swing.angle=t.kind==='swing'?t.angle:ROPE.initialAngle;
      swing.omega=t.kind==='swing'?t.omega:.24;
      swing.weight=t.kind==='swing'?1:ease(.02,.92,t.elapsed/ROPE.mountSeconds);
      swing.drive+=(runtime.input.z-swing.drive)*(1-Math.exp(-dt*7));
      effort.swing(p,swing.angle,swing.omega,swing.drive,swing.weight,t.kind==='mount');
    }else if(game.traversal?.kind==='climb'){
      effort.climb(p,game.traversal,f.context);
    }else if(game.traversal?.kind==='mantle'){
      p.parent!.getWorldPosition(vectors.foot);effort.mantle(p,game.traversal,vectors.foot.y,f.context);
    }else if(intent.state==='jump'||intent.state==='fall'){
      if(game.ropeFlight&&f.swing.weight>.001){
        f.swing.weight=Math.max(0,f.swing.weight-dt*4.5);
        effort.swing(p,f.swing.angle,f.swing.omega,f.swing.drive,f.swing.weight);
      }
      const airWeight=.55*f.context*(game.ropeFlight?1-f.swing.weight:1);
      arm(-1,-.43,1.05,-.12,airWeight);arm(1,.43,1.05,-.12,airWeight);
    }else if(inspecting&&runtime.presentation.target){
      const target=runtime.presentation.target,envelope=Math.sin(Math.PI*Math.min(1,f.eventTime/eventDuration));
      vectors.a.copy(target);
      if(runtime.presentation.kind==='crank'){
        const angle=crankAngle(f.eventTime,game.clockSolved);
        vectors.a.x+=.18*Math.cos(angle)+.12*Math.sin(angle);
        vectors.a.y+=.18*Math.sin(angle)-.12*Math.cos(angle);
        vectors.a.z+=.22;
        rig.rightGrip.curl(envelope);
      }
      rig.rightArm.solve(vectors.a,local(.65,1.1,-.15,vectors.pole),envelope);
    }
    for(const shade of bootShade)shade.mesh.visible=false;
    // Stance correction only; a swinging foot keeps its authored clearance.
    if(player.grounded&&!attached){
      for(const [i,leg] of [rig.leftLeg,rig.rightLeg].entries()){
        const lock=footLocks.current[i];
        leg.tip.getWorldPosition(vectors.foot);vectors.ray.origin.x=vectors.foot.x;vectors.ray.origin.y=vectors.foot.y+.36;vectors.ray.origin.z=vectors.foot.z;
        const hit=world.castRay(vectors.ray,.8,true,undefined,undefined,undefined,undefined,c=>c.parent()?.isFixed()??false);
        if(!hit){lock.active=false;continue;}
        const ground=visibleGround(vectors.foot.x,vectors.foot.z,vectors.ray.origin.y-hit.timeOfImpact);
        const sole=calibration.calibration.ankleSoleHeight,delta=ground+sole-vectors.foot.y;
        if(Math.abs(delta)>.24){lock.active=false;lock.blocked=false;continue;}
        const contact=1-Math.max(0,Math.min(1,(vectors.foot.y-ground-sole-.025)/.13));
        vectors.a.copy(vectors.foot);vectors.a.y+=delta;
        vectors.pole.copy(vectors.foot);p.worldToLocal(vectors.pole);
        const stance=contact>.55&&vectors.pole.z>=lock.z-.004&&f.blend.speed>.2;
        lock.z=vectors.pole.z;
        if(!stance){lock.active=false;lock.blocked=false;}
        else if(!lock.active&&!lock.blocked){lock.position.copy(vectors.a);lock.active=true;lock.time=0;}
        if(lock.active){
          lock.time+=dt;
          if(lock.time>.32||lock.position.distanceTo(vectors.a)>.27||!leg.canReach(lock.position)){lock.active=false;lock.blocked=true;}
          else vectors.a.copy(lock.position);
        }
        vectors.footRotation.copy(p.quaternion).multiply(rig.footBind[i]);
        leg.solve(vectors.a,local(leg===rig.leftLeg?-.22:.22,.6,-.65,vectors.pole),contact*.9);
        // A stance boot uses its flat authored bind orientation. Animated toe-off
        // remains free as contact falls, instead of leaving an idle heel lifted.
        leg.tip.parent?.getWorldQuaternion(vectors.parentRotation);
        vectors.parentRotation.invert().multiply(vectors.footRotation);
        leg.tip.quaternion.slerp(vectors.parentRotation,contact);
        // Reuse the existing sole probe. Fade the shadow during toe-off,
        // on the sloping repair and when the camera hides the avatar.
        const shade=bootShade[i].mesh;
        if(contact>.02 && runtime.camera.characterOpacity>0 &&
           !(ground>.03 && ground<3.96) && !(ground>4.04 && ground<7.96)){
          leg.tip.getWorldPosition(vectors.foot);
          vectors.foot.y=ground;
          shade.position.copy(p.worldToLocal(vectors.foot));
          shade.material.opacity=contact;
          shade.visible=true;
        }
      }
    }else for(const lock of footLocks.current){lock.active=false;lock.blocked=false;}
    if(book.current)book.current.visible=intent.state==='journal';
    const opacity=runtime.camera.characterOpacity;
    character.scene.visible=opacity>0;
    if(book.current&&opacity===0)book.current.visible=false;
    p.updateWorldMatrix(false,true);
  },-.5);
  // World prop placement runs first at priority zero. Solve against its actual
  // final transform afterwards, so palms cannot lag a moving or rotating panel.
  useFrame(()=>{
    const game=useGame.getState(),p=pivot.current,panel=runtime.character.panel;
    if(!p?.visible||!panel||game.state==='PAUSED'||game.quickOpen)return;
    if(game.level==='MISSION'&&(game.mission.timberCollected&&!game.mission.plankPlaced||game.placement!==null)){
      const t=game.placement===null?null:game.placement/PLACEMENT_SECONDS;
      const release=t===null?1:1-Math.max(0,Math.min(1,(t-.65)/.30));
      effort.carryHands(p,panel,t,frame.current.context*release*Math.min(1,runtime.carry.lift*2));p.updateWorldMatrix(false,true);
    }
  });
  return <group ref={pivot} position={[0,-GROUNDED_CENTER_HEIGHT,0]}>
    {bootShade.map(({mesh})=><primitive key={mesh.uuid} object={mesh} dispose={null}/>)}
    <primitive object={character.scene} dispose={null}/>
    <group ref={book} visible={false} position={[0,1.18,-.39]} rotation={[.42,0,0]}>
      <mesh castShadow><boxGeometry args={[.38,.022,.25]}/><meshStandardMaterial color="#453426" roughness={.9}/></mesh>
      <mesh position={[0,.014,0]}><boxGeometry args={[.35,.008,.23]}/><meshStandardMaterial color="#d6cbb0" roughness={1}/></mesh>
    </group>
  </group>;
}
