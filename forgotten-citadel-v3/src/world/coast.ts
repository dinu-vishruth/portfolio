import { IcosahedronGeometry, type MeshStandardMaterial } from 'three';
import { createArtBuilder } from './harborArt.ts';

// Only below-deck scenery. Keep the seven-metre channel and the player
// collision course open. All the shelves share the existing cliff texture.
export function coastalBase(stone: MeshStandardMaterial, rock: MeshStandardMaterial){
  const {add,box,finish}=createArtBuilder({stone,rock});
  let seed=103;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function outcrop(x:number,z:number,top:number,rx:number,rz:number){
    const g=new IcosahedronGeometry(1,2),p=g.getAttribute('position');
    const h=(top+14)/2;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
      // Continuous distortion keeps duplicated vertices at each seam together.
      const ridge=.07*Math.sin(7*u+v)*Math.sin(9*w-3*v)+.035*Math.cos(17*v+3*w);
      const spread=1.06-.23*v+ridge;
      p.setXYZ(i,rx*u*spread,h*(v+ridge*(1-v*v)),rz*w*spread);
    }
    g.computeVertexNormals();
    add('rock',g,[x,top-h,z],[0,.2*next(),0],.64+next()*.36);
  }
  for(const [x,z,w,d,top] of [[3.25,-45,10.2,26,3.12],[-8.5,-19,4.95,13.96,.03],[4.5,-19,6.98,13.96,.03],[-4,0,15.9,27.9,-.95]]){
    box('stone',[x,(top-12)/2,z],[w,top+12,d],[0,0,0],.66,false);
    for(const side of [-1,1])for(let i=0;i<d;i+=3.4){
      outcrop(x+side*(w/2-.8),z-d/2+i,top-.22-next()*2.2,1.8+next(),2.9);
    }
  }
  // Deep courses and buttresses carry the clock chamber over the inlet.
  for(let j=0;j<11;j++)for(let i=0;i<9;i++){
    const x=-1.44+1.14*i+(j%2)*.24;
    box('stone',[x,2.86-j*.49,-31.97],[1.128,.48,.16+.09*next()],[0,0,0],.62+.2*next(),false);
  }
  for(const x of [-1.5,.98,5.05,7.95]){
    box('stone',[x,-1.8,-31.78],[.79,9.8,.85],[0,0,0],.83);
    for(const y of [2.8,1.1,-1.35])box('stone',[x,y,-31.77],[.98,.23,1.07],[0,0,0],.92);
    outcrop(x,-31.85,-.38-next(),2.35,2.9);
  }
  for(const side of [-1,1])for(let i=0;i<15;i++){
    outcrop(side*(24+next()*7),22-i*8,-3+next()*7,6+next()*7,7+next()*4);
  }
  return finish('CitadelShore');
}
