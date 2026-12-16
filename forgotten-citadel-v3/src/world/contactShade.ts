import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';

// Soft, layered contact darkening on the authored horizontal decks. Radial
// vertex alpha keeps it to one unlit batch, without a depth prepass or blur.
type Patch = [x:number, y:number, z:number, rx:number, rz:number, opacity:number];
export function contactShade(patches: Patch[]) {
  const positions:number[]=[], colors:number[]=[], indices:number[]=[];
  const steps=12;
  for (const [x,y,z,rx,rz,opacity] of patches) {
    const start=positions.length/3;
    positions.push(x,y+.009,z);
    colors.push(.006,.009,.012,opacity);
    for(const [ring,radius,gain] of [[0,.31,.87],[1,.6,.32],[2,.83,.06],[3,1,0]]){
      for(let i=0;i<steps;i++){
        const a=i*Math.PI*2/steps;
        positions.push(x+rx*radius*Math.cos(a),y+.009,z+rz*radius*Math.sin(a));
        colors.push(.006,.009,.012,opacity*gain);
        const j=start+1+steps*ring+i,k=start+1+steps*ring+(i+1)%steps;
        if(!ring)indices.push(start,k,j);
        else indices.push(j-steps,k,j,j-steps,k-steps,k);
      }
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  const material=new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
  const mesh=new Mesh(geometry,material);
  mesh.renderOrder=-1;
  return {mesh,dispose:()=>{geometry.dispose();material.dispose();}};
}

export function deckShade(){
  const patches:Patch[]=[
    [-4.35,0,7.95,1.62,1.02,.48],[-4.65,0,7.41,1.74,.58,.64],
    [-4.8,0,8,.51,.65,.49],[-3.6,0,8,.51,.65,.49],
    [1.25,0,10.7,1.5,1.92,.39],[2.5,0,9.1,1.31,1.35,.6],
    [-7,0,.02,2.7,.86,.44],[-8.96,0,.4,.95,.94,.62],[-5.04,0,.4,.95,.94,.62],
    [-9.1,4,-16,1.55,1.04,.52],[5.7,4,-35,2.45,1.33,.49],
    [-7.1,4,-22.98,1.8,.61,.48],[-7.2,4,-13.3,1.8,.75,.35]
  ];
  for(const [x,y,z,r] of [[-5.6,0,8.4,.5],[-7.9,0,4.2,.6],[-7.9,0,11,.74],[-5.65,0,7.1,.5],[-3,0,7.05,.5],[-9.8,4,-17,.55],[-9.8,4,-14.3,.58],[7.1,4,-36,.6]]){
    patches.push([x,y,z,r,r,.75],[x,y,z,r*1.7,r*1.7,.28]);
  }
  for(const z of [-40.5,-44,-47.5])patches.push([0,4,z,1.4,1.67,.64]);
  for(const [x,y,start,end] of [[-8.16,0,2,14],[3.72,0,-12,14],[-10.8,4,-25,-13],[7.82,4,-25,-13],[-1.5,4,-49,-33],[8.1,4,-49,-33]]){
    for(let z=start+1;z<end;z+=1.9)patches.push([x,y,z,.73,1.93,.45]);
  }
  return contactShade(patches);
}
