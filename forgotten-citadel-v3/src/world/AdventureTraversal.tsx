import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Group, Mesh, Vector3, type Material } from 'three';
import { useGame } from '../game/store';
import { runtime } from '../game/runtime';
import { BELAY, ROPE, swingPosition, stepPendulum } from '../player/traversal';
import { createAdventureDressing } from './adventureDressing';

// Three wraps, a crossing hitch and a hanging tail around the square pier.
function belayCurve(){
  const points:Vector3[]=[];
  const [x,,z]=BELAY.pillar;
  const corners=[[0,.28],[.23,.28],[.28,.23],[.28,-.23],[.23,-.28],[-.23,-.28],[-.28,-.23],[-.28,.23],[-.23,.28]];
  for(let i=0;i<3;i++)for(const [j,[dx,dz]] of corners.entries()){
    points.push(new Vector3(x+dx,6.99+.065*(i+j/corners.length),z+dz));
  }
  for(const [dx,y,dz] of [[-.09,7.2,.32],[.05,7.02,.36],[-.04,6.96,.35],[-.13,7.13,.34],[-.04,7.16,.39],[.07,7.04,.39],[.11,6.77,.34],[.09,6.48,.35]]){
    points.push(new Vector3(x+dx,y,z+dz));
  }
  return new CatmullRomCurve3(points);
}

export function AdventureTraversal({ stone, wood }: { stone: Material; wood: Material }) {
  const dressing = useMemo(() => createAdventureDressing(stone, wood), [stone, wood]);
  useEffect(() => dressing.dispose, [dressing]);
  const tail=useRef<Mesh>(null);
  const coils=useRef<Mesh>(null),curve=useMemo(belayCurve,[]);
  const free=useRef({angle:0,omega:0});
  const rope = useRef<Mesh>(null), hands = useRef<Group>(null);
  const vectors = useMemo(() => ({ top: new Vector3(ROPE.anchor.x, ROPE.anchor.y, ROPE.anchor.z), end: new Vector3(), other:new Vector3(), delta: new Vector3(), up: new Vector3(0, 1, 0), knot:new Vector3().copy(BELAY.knot) }), []);
  useFrame(({ camera, clock },dt) => {
    const game=useGame.getState(),t=game.traversal;
    if(!game.reducedMotion && !game.quickOpen && !game.journalSection &&
        (game.state==='MENU'||game.state==='EXPLORING'))dressing.wind.value+=Math.min(.05,dt);
    const attached=t?.kind==='ready'||t?.kind==='mount'||t?.kind==='swing'||t?.kind==='untie';
    const released=game.ropeFlight||game.mission.ropeCrossed;
    const lift=t?.kind==='untie'?Math.max(0,Math.min(1,(t.elapsed-.76)/.34)):attached||released?1:0;
    if(coils.current){
      coils.current.visible=lift<1;
      const count=coils.current.geometry.index!.count;
      coils.current.geometry.setDrawRange(0,Math.floor(count*(1-lift)/3)*3);
    }
    const pendulum=free.current;
    if(t?.kind==='swing'){pendulum.angle=t.angle;pendulum.omega=t.omega;}
    else if(!released){pendulum.angle=0;pendulum.omega=0;}
    vectors.end.copy(vectors.knot);
    if(released){
      if(game.state==='EXPLORING'&&!game.quickOpen&&!game.journalSection){
        Object.assign(pendulum,stepPendulum(pendulum.angle,pendulum.omega,0,Math.min(.05,dt),true));
      }
      vectors.end.copy(swingPosition(pendulum.angle)).lerp(vectors.top,ROPE.gripOffset/ROPE.length);
    }else if(attached){
      if(game.viewMode==='FIRST_PERSON')vectors.end.set(0,-.08,-.46).applyQuaternion(camera.quaternion).add(camera.position);
      else if(runtime.character.leftHand&&runtime.character.rightHand){
        runtime.character.leftHand.getWorldPosition(vectors.end);
        runtime.character.rightHand.getWorldPosition(vectors.other);
        vectors.end.add(vectors.other).multiplyScalar(.5);
      }
      vectors.end.lerp(vectors.knot,1-lift);
    }
    vectors.delta.copy(vectors.end).sub(vectors.top);
    if (rope.current) {
      rope.current.position.copy(vectors.top).add(vectors.end).multiplyScalar(.5);
      rope.current.scale.set(1, vectors.delta.length(), 1);
      rope.current.quaternion.setFromUnitVectors(vectors.up, vectors.delta.normalize());
    }
    if(tail.current){
      const length=.72*lift;
      tail.current.visible=length>.01;
      tail.current.position.copy(vectors.end);
      tail.current.position.y-=length*.5;
      tail.current.scale.y=length;
      const sway=-pendulum.omega*.32;
      tail.current.rotation.z=sway;
      tail.current.position.x+=Math.sin(sway)*length*.5;
      tail.current.position.y+=(1-Math.cos(sway))*length*.5;
    }
    if (hands.current) {
      hands.current.visible = game.viewMode==='FIRST_PERSON'&&Boolean(game.traversal) && !game.quickOpen && !game.journalSection && game.state === 'EXPLORING';
      hands.current.position.copy(camera.position); hands.current.quaternion.copy(camera.quaternion);
      const climbing = game.traversal?.kind === 'climb';
      hands.current.children.forEach((hand, i) => {
        hand.scale.setScalar(.62);
        hand.position.x = (i === 0 ? -1 : 1) * (attached ? .065 : .19);
        hand.position.y = (attached ? -.1 : -.23) + (climbing && runtime.input.z !== 0 ? Math.sin(clock.elapsedTime * 5 + i * Math.PI) * .055 : 0);
      });
    }
  });
  return <>
    <primitive object={dressing.group} />
    <mesh ref={coils} castShadow><tubeGeometry args={[curve,192,.027,8,false]}/><meshStandardMaterial color="#d7ac68" roughness={1}/></mesh>
    <mesh ref={tail} castShadow><cylinderGeometry args={[.024,.021,1,8]}/><meshStandardMaterial color="#c59e64" roughness={1}/></mesh>
    <mesh ref={rope} castShadow><cylinderGeometry args={[.025, .025, 1, 10, 1]} /><meshStandardMaterial color="#d7ac68" roughness={1} /></mesh>
    <mesh position={[ROPE.anchor.x,ROPE.anchor.y+.44,ROPE.anchor.z]} castShadow>
      <cylinderGeometry args={[.072,.05,.81,12]}/><meshStandardMaterial color="#53452c" roughness={.58} metalness={.4}/>
    </mesh>
    <mesh position={[ROPE.anchor.x, ROPE.anchor.y, ROPE.anchor.z]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.12, .045, 6, 12]} /><meshStandardMaterial color="#584b32" roughness={.8} metalness={.2} /></mesh>
    <group ref={hands} visible={false}>
      {[-1, 1].map(side => <group key={side} position={[side * .19, -.23, -.4]} rotation={[-.35, side * -.3, side * -.15]}>
        <mesh position={[0, -.18, .08]}><capsuleGeometry args={[.065, .28, 4, 8]} /><meshStandardMaterial color="#39463e" roughness={1} /></mesh>
        <mesh><boxGeometry args={[.11, .14, .09]} /><meshStandardMaterial color="#746049" roughness={1} /></mesh>
        <mesh position={[-side * .055, .01, -.025]} rotation={[0, 0, side * .4]}><capsuleGeometry args={[.025, .065, 3, 6]} /><meshStandardMaterial color="#a88c67" roughness={1} /></mesh>
      </group>)}
    </group>
  </>;
}
