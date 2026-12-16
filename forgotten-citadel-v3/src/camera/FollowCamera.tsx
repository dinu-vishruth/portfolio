import { useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import { PerspectiveCamera,Vector3 } from 'three';
import { FIRST_PERSON,THIRD_PERSON } from '../core/config';
import { runtime } from '../game/runtime';
import { useGame } from '../game/store';
import { cameraClearance } from './collision';
import { orbitPose,recoverDistance } from './orbit';

export function FollowCamera(){
  const {world,rapier}=useRapier();
  const v=useMemo(()=>({body:new Vector3(),follow:new Vector3(),origin:new Vector3(),desired:new Vector3(),direction:new Vector3(),target:new Vector3(),forward:new Vector3(),sphere:new rapier.Ball(THIRD_PERSON.radius)}),[rapier]);
  const previous=useRef({teleport:-1,mode:'',distance:0,shoulder:Number(THIRD_PERSON.shoulder),yaw:0,pitch:.18});
  useFrame(({camera,size},rawDt)=>{
    const s=useGame.getState(),third=s.viewMode==='THIRD_PERSON';
    runtime.camera.thirdPerson=third;
    const fov=third?THIRD_PERSON.fov:FIRST_PERSON.fov;
    if(camera instanceof PerspectiveCamera){if(camera.view?.enabled)camera.clearViewOffset();if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}}
    if(s.state==='MENU'||s.state==='LOADING'){
      runtime.camera.valid=false;camera.position.set(size.width<700?-6.4:-4.9,1.85,11.9);camera.lookAt(size.width<700?-5.7:-4,2.35,-8);previous.current.teleport=-1;return;
    }
    if(s.state==='PAUSED'||s.quickOpen)return;
    const dt=Math.max(0,Math.min(rawDt,.05));
    if(runtime.player.visual)runtime.player.visual.getWorldPosition(v.body);else v.body.copy(runtime.player.position);
    const reset=previous.current.teleport!==runtime.player.teleportSerial||previous.current.mode!==s.viewMode;
    if(third){
      if(reset||s.reducedMotion)v.follow.copy(v.body);else {
        const y = v.follow.y;
        v.follow.lerp(v.body,1-Math.exp(-dt*21));
        // Catch up quickly in the travel plane, retain vertical stair damping.
        v.follow.y = y + (v.body.y-y)*(1-Math.exp(-dt*14));
      }
      const shoulder=s.journalSection?.length?-.18:THIRD_PERSON.shoulder;
      previous.current.shoulder+=(shoulder-previous.current.shoulder)*(reset||s.reducedMotion?1:1-Math.exp(-dt*7));
      // The existing summit discovery sets a coastal heading. Ease that reveal
      // without adding inertia to ordinary mouse orbit or moving the player.
      const swinging=s.traversal?.kind==='mount'||s.traversal?.kind==='swing'||s.ropeFlight;
      if(swinging&&!reset&&!s.reducedMotion){
        const yaw=runtime.look.yaw;
        const turn=Math.atan2(Math.sin(yaw-previous.current.yaw),Math.cos(yaw-previous.current.yaw));
        previous.current.yaw+=turn*(1-Math.exp(-dt*6));
        previous.current.pitch+=(runtime.look.pitch-previous.current.pitch)*(1-Math.exp(-dt*7));
      }else if(s.state==='COMPLETED'&&!reset&&!s.reducedMotion){
        const turn=Math.atan2(Math.sin(runtime.look.yaw-previous.current.yaw),Math.cos(runtime.look.yaw-previous.current.yaw));
        previous.current.yaw+=turn*(1-Math.exp(-dt*3.5));previous.current.pitch+=(runtime.look.pitch-previous.current.pitch)*(1-Math.exp(-dt*3.5));
      }else{previous.current.yaw=runtime.look.yaw;previous.current.pitch=runtime.look.pitch;}
      const pose=orbitPose(v.follow,previous.current.yaw,previous.current.pitch,runtime.look.distance,previous.current.shoulder);
      v.origin.copy(v.body);v.origin.y+=THIRD_PERSON.pivotHeight;v.desired.copy(pose.eye);
      v.direction.copy(v.desired).sub(v.origin);const distance=v.direction.length();v.direction.normalize();
      const clear=cameraClearance(world,v.sphere,v.origin,v.direction,distance);
      previous.current.distance=recoverDistance(previous.current.distance,clear,dt,reset||s.reducedMotion);
      camera.position.copy(v.origin).addScaledVector(v.direction,Math.min(clear,previous.current.distance));
      v.target.copy(pose.target);camera.lookAt(v.target);
      runtime.cameraDistance=camera.position.distanceTo(v.origin);
      // In cramped rooms a translucent skinned face exposes the eyes and
      // mouth from behind. Cull the whole avatar until the lens has space.
      runtime.camera.characterOpacity=runtime.cameraDistance<(runtime.camera.characterOpacity===0?1.24:1.08)?0:1;
    }else{
      camera.position.copy(v.body);camera.position.y+=FIRST_PERSON.eyeOffset;
      camera.rotation.set(-runtime.look.pitch,runtime.look.yaw,0,'YXZ');runtime.cameraDistance=FIRST_PERSON.eyeOffset;runtime.camera.characterOpacity=0;
    }
    previous.current.teleport=runtime.player.teleportSerial;previous.current.mode=s.viewMode;
    camera.getWorldDirection(v.forward);
    Object.assign(runtime.camera,{valid:true,eye:{x:camera.position.x,y:camera.position.y,z:camera.position.z},yaw:Math.atan2(-v.forward.x,-v.forward.z),pitch:Math.atan2(-v.forward.y,Math.hypot(v.forward.x,v.forward.z)),aspect:size.width/size.height,fov});
  },-1);
  return null;
}
