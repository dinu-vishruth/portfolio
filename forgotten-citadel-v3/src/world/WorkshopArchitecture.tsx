import { useEffect, useMemo } from 'react';
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace, type Material } from 'three';
import { createArtBuilder } from './harborArt';
import { useFontReady, WORLD_FONT } from './canvasFont';
import { ARTIFACTS, workshopCourse } from './workshopLayout';
import { portfolio } from '../portfolio/content';

export function WorkshopArchitecture({ stone, wood, iron }: { stone: Material; wood: Material; iron: Material }) {
  const fontReady = useFontReady();
  const art = useMemo(() => {
    const plaster=(stone as MeshStandardMaterial).clone(); plaster.color.set('#c3b69b');plaster.normalScale.set(.1,.1);
    const mats={stone:stone.clone() as MeshStandardMaterial,wood:wood.clone() as MeshStandardMaterial,iron:iron.clone() as MeshStandardMaterial,
      plaster,brass:new MeshStandardMaterial({color:'#bca06a',metalness:.6,roughness:.5}),paper:new MeshStandardMaterial({color:'#dccda9',roughness:1}),glass:new MeshStandardMaterial({color:'#527b83',metalness:.35,roughness:.22}),light:new MeshStandardMaterial({color:'#f2d0a2',emissive:'#ffb66d',emissiveIntensity:.5})};
    Object.values(mats).forEach(m=>{m.vertexColors=true;});
    const {box,cylinder,finish}=createArtBuilder(mats);
    for(const item of workshopCourse) {
      if(item.hidden)continue;
      box(item.id.includes('station')?'wood':item.id.includes('wall')?'plaster':'stone',item.position,item.size,item.rotation,1,!item.id.includes('stair-'));
    }
    for(let z=-39;z>-50;z-=1.65) {
      box('wood',[1.35,7.53,z],[6.1,.22,.2]);
      for(const x of [-1.42,4.3]) {box('stone',[x,5.8,z],[.22,3.5,.28]);box('stone',[x,7.3,z],[.42,.27,.48]);}
    }
    for(const y of [4.15,5,7.4])box('stone',[-1.42,y,-44.15],[.22,.16,11.8]);
    for(const a of ARTIFACTS) {
      const z=a.position.z;
      box('wood',[0,4.87,z],[1.7,.14,1.65]);
      box('wood',[-1.1,5.15,z],[.3,1.5,2.2]);
      box('light',[-1.02,6.45,z],[.035,.68,.9]);
      for(const pz of [z-.65,z+.65])box('wood',[-.98,6.45,pz],[.13,1,.08]);
      if(a.index===0) {
        for(let i=0;i<9;i++)box('paper',[-.25+i*.055,5.08,z],[.035,.38,.55],[0,0,-.16+i*.025]);
        box('brass',[.25,4.99,z],[.08,.08,1.1]);
        cylinder('brass',[.37,5.2,z+.45],.08,.08,.34,[0,0,Math.PI/2],16);
        for(let i=0;i<4;i++)box('wood',[.2,5.1,z-.5+i*.32],[.65,.055,.18],[0,0,.08]);
      }else if(a.index===1) {
        cylinder('brass',[0,5.38,z],.22,.28,.48,[0,0,Math.PI/2],24);
        cylinder('glass',[.26,5.38,z],.17,.17,.025,[0,0,Math.PI/2],24);
        cylinder('iron',[-.04,5.12,z],.08,.12,.34);
        box('wood',[-.35,4.96,z+.45],[.6,.05,.45],[0,0,-.05]);
        box('paper',[-.35,5.02,z+.45],[.45,.02,.35]);
      }else {
        for(let i=0;i<4;i++) {
          box('wood',[0,5.08+i*.16,z],[.65,.14,.75]);
          box('brass',[.35,5.08+i*.16,z],[.035,.045,.18]);
        }
        for(let i=0;i<6;i++)box('paper',[-.42,5.01+i*.014,z+.35],[.4,.012,.58],[0,i*.02,0]);
        cylinder('brass',[.2,5.06,z-.56],.09,.09,.15);
      }
    }
    // Stair-edge handrail and a clear open stairwell above the ascent.
    for(let i=0;i<8;i++)box('iron',[4.64,4.79+i*.5,-40.8-i*1.5],[.045,1.05,.045]);
    box('wood',[4.64,7.017,-46.2],[.075,.09,12.1],[Math.atan(1/3),0,0]);
    return {...finish('HiddenWorkshop'),mats};
  },[stone,wood,iron]);
  const labels=useMemo(()=>ARTIFACTS.map(a=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const c=canvas.getContext('2d')!;
    c.fillStyle='#25302d';c.fillRect(0,0,768,192);c.strokeStyle='#ad9160';c.strokeRect(8,8,752,176);c.fillStyle='#eee0bf';c.textAlign='center';c.font=`32px ${WORLD_FONT}`;c.fillText(portfolio.projects[a.index].name,384,75);
    c.fillStyle='#c7bfa8';c.font=`22px ${WORLD_FONT}`;c.fillText(['Study material into practice','Browser vision and alertness','Inventory, orders and forecasts'][a.index],384,125);
    const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;return t;
  }),[fontReady]);
  useEffect(()=>()=>{art.dispose();Object.values(art.mats).forEach(m=>m.dispose());},[art]);
  useEffect(()=>()=>labels.forEach(t=>t.dispose()),[labels]);
  return <>
    <primitive object={art.group} dispose={null}/>
    {ARTIFACTS.map(a=><mesh key={a.id} position={[.78,4.61,a.position.z]} rotation={[0,Math.PI/2,0]}><planeGeometry args={[1.2,.3]}/><meshStandardMaterial map={labels[a.index]} roughness={1}/></mesh>)}
  </>;
}
