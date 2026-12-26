import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Group, InstancedMesh, Object3D, MeshStandardMaterial, PlaneGeometry, Points, SRGBColorSpace, TorusGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useGame } from '../game/store';
import { runtime } from '../game/runtime';
import { CRANK_SECONDS, crankAngle, mechanismPose } from '../mission/mechanism';
import { summitGate } from './mission';
import { CLOCK_CRANK,CLOCK_DRUMS } from './workshopLayout';
import { createArtBuilder } from './harborArt';
import { useFontReady, WORLD_FONT } from './canvasFont';

function symbolAtlas() {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d')!;
  c.fillStyle='#29302b';c.fillRect(0,0,1024,256);c.strokeStyle='#e0c184';c.fillStyle='#e0c184';c.lineWidth=5;
  for(let n=0;n<3;n++) {
    const x=n*256+128;
    c.beginPath();c.arc(x,106,78,0,Math.PI*2);c.stroke();
    if(n===0) {c.beginPath();c.arc(x,106,28,0,Math.PI*2);c.fill();for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(x+Math.sin(a)*40,106+Math.cos(a)*40);c.lineTo(x+Math.sin(a)*59,106+Math.cos(a)*59);c.stroke();}}
    if(n===1) {c.beginPath();c.arc(x-7,106,48,0,Math.PI*2);c.fill();c.fillStyle='#29302b';c.beginPath();c.arc(x+17,91,43,0,Math.PI*2);c.fill();c.fillStyle='#e0c184';}
    if(n===2) {c.beginPath();c.moveTo(x,45);c.lineTo(x+20,109);c.lineTo(x,167);c.lineTo(x-20,109);c.closePath();c.stroke();c.beginPath();c.moveTo(x-59,106);c.lineTo(x+59,106);c.stroke();}
    c.textAlign='center';c.font=`25px ${WORLD_FONT}`;c.fillText(['SUN','MOON','COMPASS'][n],x,221);
  }
  c.textAlign='center';c.font=`28px ${WORLD_FONT}`;c.fillText('TURN',896,112);c.font=`19px ${WORLD_FONT}`;c.fillText('THE CRANK',896,154);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return texture;
}
function panelTile(tile:number,width:number,height:number) { const g=new PlaneGeometry(width,height),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+tile)/4);return g; }
function rotorGeometry() {
  const parts:BufferGeometry[]=[new CylinderGeometry(.37,.37,.6,36).rotateZ(Math.PI/2)];
  for(const x of [-.285,.285])parts.push(new TorusGeometry(.375,.022,6,36).rotateY(Math.PI/2).translate(x,0,0));
  const result=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());return result;
}
function rotorSymbols() {const parts=[0,1,2].map(i=>{const a=i*Math.PI*2/3;return panelTile(i,.44,.44).rotateX(-a).translate(0,Math.sin(a)*.385,Math.cos(a)*.385);});const result=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());return result;}
function gearGeometry(radius:number,teeth:number) {
  const parts:BufferGeometry[]=[new CylinderGeometry(radius-.055,radius-.055,.12,40).rotateX(Math.PI/2)];
  for(let i=0;i<teeth;i++){const a=i*Math.PI*2/teeth;parts.push(new BoxGeometry(.12,.14,.13).rotateZ(-a).translate(Math.sin(a)*radius,Math.cos(a)*radius,0));}
  const g=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());return g;
}

export function ClockMechanism({stone,wood,iron}:{stone:Material;wood:Material;iron:Material}) {
  const opened=useGame(s=>s.mechanism.opened), door=useRef<Group>(null), drum0=useRef<Group>(null), drum1=useRef<Group>(null), drum2=useRef<Group>(null), gearA=useRef<Group>(null),gearB=useRef<Group>(null),bell=useRef<Group>(null),dust=useRef<Points>(null),chains=useRef<InstancedMesh>(null);
  const handle=useRef<Group>(null),turn=useRef({serial:-1,elapsed:CRANK_SECONDS,accepted:false});
  const fontReady=useFontReady();
  const art=useMemo(()=>{
    const atlas=symbolAtlas(),mats={stone:stone.clone() as MeshStandardMaterial,wood:wood.clone() as MeshStandardMaterial,iron:iron.clone() as MeshStandardMaterial,brass:new MeshStandardMaterial({color:'#bfa16a',metalness:.65,roughness:.48})};
    Object.values(mats).forEach(m=>{m.vertexColors=true;});
    const b=createArtBuilder(mats);
    b.box('wood',[5.7,5.01,-35],[3.25,.16,.82]);b.box('iron',[5.7,5.3,-35],[3.1,.66,.18]);
    for(const x of [4.38,7.02])b.box('brass',[x,5.3,-34.87],[.08,.73,.18]);
    for(const x of [1.3,4.7]){b.box('stone',[x,5.5,-37.8],[.45,3,.72]);b.box('stone',[x,7.05,-37.8],[.65,.23,.9]);}
    b.box('stone',[3,8.65,-38.15],[3.35,3.3,.85]);
    for(const x of [1.85,4.15])b.box('iron',[x,8,-37.64],[.08,3.4,.08]);
    const leaf=createArtBuilder(mats);leaf.box('stone',[0,1.4,0],[2.8,2.8,.35]);
    for(const x of [-1.15,1.15])leaf.box('brass',[x,1.4,.19],[.055,2.4,.02]);
    for(const y of [.2,2.6])leaf.box('brass',[0,y,.19],[2.35,.05,.02]);
    const rotor=rotorGeometry(),symbols=rotorSymbols(),ga=gearGeometry(.54,18),gb=gearGeometry(.36,12),crank=panelTile(3,.46,.46);
    const points=new BufferGeometry();points.setAttribute('position',new BufferAttribute(new Float32Array(48*3),3));
    return {atlas,mats,base:b.finish('ClockHousing'),leaf:leaf.finish('StoneDoor'),rotor,symbols,ga,gb,crank,points,chain:new TorusGeometry(.065,.013,6,10),linkPose:new Object3D(),
      emblem:new MeshStandardMaterial({map:atlas,roughness:.8,metalness:.15}),bronze:new MeshStandardMaterial({color:'#b49a65',metalness:.65,roughness:.48})};
  },[stone,wood,iron,fontReady]);
  useEffect(()=>()=>{art.base.dispose();art.leaf.dispose();for(const g of [art.rotor,art.symbols,art.ga,art.gb,art.crank,art.points,art.chain])g.dispose();art.atlas.dispose();art.emblem.dispose();art.bronze.dispose();Object.values(art.mats).forEach(m=>m.dispose());},[art]);
  useFrame((_,dt)=>{
    if(turn.current.serial!==runtime.presentation.serial){
      turn.current.serial=runtime.presentation.serial;
      if(runtime.presentation.kind==='crank'){turn.current.elapsed=0;turn.current.accepted=useGame.getState().clockSolved;}
    }
    const game=useGame.getState();
    if(game.state==='EXPLORING'&&!game.quickOpen&&!game.journalSection)turn.current.elapsed=Math.min(CRANK_SECONDS,turn.current.elapsed+Math.min(dt,.05));
    if(handle.current)handle.current.rotation.z=crankAngle(turn.current.elapsed,turn.current.accepted);
    game.tickMechanism(dt);const s=useGame.getState(),pose=mechanismPose(s.mechanism.elapsed);
    const drums=[drum0,drum1,drum2];drums.forEach((r,i)=>{if(r.current)r.current.rotation.x=s.clockAlignment[i]*Math.PI*2/3;});
    if(door.current)door.current.position.y=4+pose.lift;
    if(gearA.current)gearA.current.rotation.z=pose.gear;
    if(gearB.current)gearB.current.rotation.z=-pose.gear*1.5+Math.PI/12;
    if(chains.current){for(let i=0;i<80;i++){art.linkPose.position.set(i<40?1.85:4.15,4.35+((i%40)*.13+pose.lift)%5.2,-37.65);art.linkPose.rotation.set(0,i%2?Math.PI/2:0,0);art.linkPose.updateMatrix();chains.current.setMatrixAt(i,art.linkPose.matrix);}chains.current.instanceMatrix.needsUpdate=true;}
    if(bell.current)bell.current.rotation.z=pose.bell;
    if(dust.current){dust.current.visible=!s.reducedMotion&&pose.dust>0;const p=art.points.getAttribute('position');for(let i=0;i<48;i++){const f=(s.mechanism.elapsed-1.2+(i%7)*.05);p.setXYZ(i,3+Math.sin(i*9.3)*1.35,6.9-Math.max(0,f)*Math.max(0,f)*.75,-37.7+Math.cos(i*4.1)*.2);}p.needsUpdate=true;}
    runtime.mechanismTime=s.mechanism.elapsed;runtime.gateAngle=-Math.PI/2*(s.mechanism.opened?1:pose.lift/3.1*.99);
  });
  return <>
    <primitive object={art.base.group} dispose={null}/>
    {!opened&&<RigidBody type="fixed" colliders={false} position={summitGate.position}><CuboidCollider args={[1.4,1.4,.2]}/></RigidBody>}
    <group ref={door} position={[3,4,-38.05]}><primitive object={art.leaf.group} dispose={null}/></group>
    <instancedMesh ref={chains} args={[art.chain,art.bronze,80]} frustumCulled={false} dispose={null}/>
    {[drum0,drum1,drum2].map((ref,i)=><group key={i} ref={ref} position={[CLOCK_DRUMS[i].x,5.3,-34.94]}><mesh geometry={art.rotor} material={art.bronze} castShadow dispose={null}/><mesh geometry={art.symbols} material={art.emblem} dispose={null}/></group>)}
    <mesh geometry={art.crank} material={art.emblem} position={[7.1,5.7,-34.54]} dispose={null}/>
    <group ref={handle} position={[CLOCK_CRANK.x,CLOCK_CRANK.y,CLOCK_CRANK.z]}>
      <mesh position={[0,0,-.03]} castShadow><torusGeometry args={[.2,.035,8,24]}/><meshStandardMaterial color="#b89a61" metalness={.7} roughness={.5}/></mesh>
      <mesh rotation={[Math.PI/2,0,0]} material={art.bronze}><cylinderGeometry args={[.066,.066,.27,18]}/></mesh>
      <mesh rotation={[0,0,-.55]} material={art.bronze} castShadow><boxGeometry args={[.42,.047,.05]}/></mesh>
      <mesh position={[.18,-.12,.14]} rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.046,.052,.34,16]}/><meshStandardMaterial color="#85471f" roughness={.62}/></mesh>
      <mesh position={[.18,-.12,.31]} material={art.bronze}><sphereGeometry args={[.052,16,10]}/></mesh>
    </group>
    <group ref={gearA} position={[.7,6.15,-37.65]}><mesh geometry={art.ga} material={art.bronze} dispose={null}/></group>
    <group ref={gearB} position={[-.2,6.15,-37.65]}><mesh geometry={art.gb} material={art.bronze} dispose={null}/></group>
    <group ref={bell} position={[.6,7.45,-37.55]}><mesh position={[0,-.28,0]} material={art.bronze}><cylinderGeometry args={[.12,.25,.3,24]}/></mesh><mesh position={[0,-.45,0]} material={art.bronze}><sphereGeometry args={[.055,10,8]}/></mesh></group>
    <points ref={dust} geometry={art.points} frustumCulled={false} dispose={null}><pointsMaterial color="#c6b797" size={.035} transparent opacity={.35} depthWrite={false}/></points>
  </>;
}
