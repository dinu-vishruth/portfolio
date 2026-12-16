import { useEffect,useMemo } from 'react';
import { MeshStandardMaterial,type Material } from 'three';
import { createArtBuilder } from './harborArt';

export function WesternRooftop({stone,wood}:{stone:Material;wood:Material}){
  const art=useMemo(()=>{
    const mats={stone:stone.clone() as MeshStandardMaterial,wood:wood.clone() as MeshStandardMaterial,shutter:new MeshStandardMaterial({color:'#41635c',roughness:.9})};
    Object.values(mats).forEach(m=>{m.vertexColors=true;});
    const b=createArtBuilder(mats);
    b.box('stone',[-8.5,2,-19],[5,4,14]);
    for(const z of [-14,-18,-23]){
      b.box('shutter',[-5.97,2,z],[.09,1.3,.85]);
      for(const y of [1.25,2.75])b.box('stone',[-5.9,y,z],[.24,.17,1.08]);
      for(const dz of [-.48,.48])b.box('stone',[-5.9,2,z+dz],[.2,1.5,.13]);
      for(let i=0;i<8;i++)b.box('shutter',[-5.88,1.45+i*.15,z],[.055,.055,.8],[0,0,-.18],.85+i%2*.15,false);
    }
    for(let z=-12.5;z>-26;z-=1.6)b.box('wood',[-8.5,3.7,z],[5.1,.14,.12]);
    for(const z of [-12.05,-25.95])b.box('stone',[-8.5,3.88,z],[5.05,.2,.25]);
    return {...b.finish('WesternRooftop'),mats};
  },[stone,wood]);
  useEffect(()=>()=>{art.dispose();Object.values(art.mats).forEach(m=>m.dispose());},[art]);
  return <primitive object={art.group} dispose={null}/>;
}
