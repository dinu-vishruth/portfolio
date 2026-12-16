import { useEffect,useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Euler,Group,Quaternion,Vector3 } from 'three';
import { useGame } from '../game/store';
import { placedPlank,timberLeaf } from './mission';
import { PLACEMENT_SECONDS } from '../mission/progress';
import { TIMBER_REST } from './harborDesign';
import { runtime } from '../game/runtime';
import { carryCenter } from '../physics/carryCollision';

export function HarborRepair({ timber }: { timber: Group }) {
  const panel = useRef<Group>(null), hinge=useRef<Group>(null);
  const outer=useMemo(()=>timber.clone(),[timber]);
  const halfLength=timberLeaf[2]/2, halfDepth=timberLeaf[1]/2;
  const pose=useMemo(()=>{
    const rotation=new Quaternion().setFromEuler(new Euler(...placedPlank.rotation!));
    const position=new Vector3(0,halfDepth,halfLength).applyQuaternion(rotation).add(new Vector3(...placedPlank.position));
    return {position,rotation,rest:new Vector3(...TIMBER_REST.position),flat:new Quaternion().setFromEuler(new Euler(...TIMBER_REST.rotation))};
  },[halfLength,halfDepth]);
  const placed = useGame(s => s.mission.plankPlaced);
  const from=useRef({position:new Vector3(),rotation:new Quaternion(),scale:1,placing:false,body:new Vector3(),up:new Vector3(0,1,0),upright:new Quaternion().setFromEuler(new Euler(Math.PI/2,Math.PI/2,0))});
  useEffect(()=>{runtime.character.panel=panel.current;return()=>{runtime.character.panel=null;};},[]);
  useFrame((_, dt) => {
    useGame.getState().tickPlacement(dt);
    const s = useGame.getState();
    if (!panel.current || !hinge.current) return;
    const progress=s.mission.plankPlaced?1:(s.placement??0)/PLACEMENT_SECONDS;
    const open=Math.max(0,(progress-.4)/.6);
    hinge.current.rotation.x=Math.PI*(1-open*open*(3-2*open));
    const p=panel.current;
    if(s.mission.plankPlaced){p.visible=true;p.position.copy(pose.position);p.quaternion.copy(pose.rotation);p.scale.setScalar(1);from.current.placing=false;return;}
    if(s.placement!==null){
      if(!from.current.placing){from.current.position.copy(p.position);from.current.rotation.copy(p.quaternion);from.current.scale=p.scale.x;from.current.placing=true;}
      const t=Math.min(1,progress/.65),e=t*t*(3-2*t);
      p.visible=true;p.position.copy(from.current.position).lerp(pose.position,e);p.position.y+=Math.sin(t*Math.PI)*.52;
      p.quaternion.copy(from.current.rotation).slerp(pose.rotation,e);
      p.scale.setScalar(from.current.scale+(1-from.current.scale)*e);return;
    }
    from.current.placing=false;
    if(s.mission.timberCollected){
      p.visible=s.state==='EXPLORING'||s.state==='PAUSED';
      if(s.viewMode==='THIRD_PERSON'&&runtime.character.carry){runtime.character.carry.getWorldPosition(p.position);runtime.character.carry.getWorldQuaternion(p.quaternion);p.scale.setScalar(1);}
      else{
        // First-person orbit must not swing a camera-attached panel through a
        // wall. Both views use the same body-relative, full-size carried volume.
        const base=runtime.player.visual?runtime.player.visual.getWorldPosition(from.current.body):runtime.player.position;
        p.position.copy(carryCenter(base,runtime.player.yaw));
        p.quaternion.setFromAxisAngle(from.current.up,runtime.player.yaw).multiply(from.current.upright);p.scale.setScalar(1);
      }
      const lift=runtime.carry.lift;
      if(lift<1){
        const f=lift*lift*(3-2*lift);
        p.position.lerp(pose.rest,1-f);
        p.position.y+=Math.sin(Math.PI*f)*.72;
        p.quaternion.slerp(pose.flat,1-f);
      }
    }else{p.visible=true;p.position.set(...TIMBER_REST.position);p.rotation.set(...TIMBER_REST.rotation);p.scale.setScalar(1);}
  });
  return <>
    {placed && <RigidBody type="fixed" colliders={false} position={placedPlank.position} rotation={placedPlank.rotation}><CuboidCollider args={[placedPlank.size[0] / 2, placedPlank.size[1] / 2, placedPlank.size[2] / 2]} /></RigidBody>}
    <group ref={panel}>
      <primitive object={timber} position={[0,-halfDepth,0]} dispose={null} />
      <group ref={hinge} position={[0,0,-halfLength]}>
        <primitive object={outer} position={[0,-halfDepth,-halfLength]} rotation={[0,Math.PI,0]} dispose={null}/>
      </group>
    </group>
  </>;
}
