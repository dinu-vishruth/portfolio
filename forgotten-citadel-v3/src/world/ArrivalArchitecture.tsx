import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, type Material } from 'three';
import { createArtBuilder } from './harborArt';

export function ArrivalArchitecture({ stone, wood, iron }: { stone: Material; wood: Material; iron: Material }) {
  const art = useMemo(() => {
    const plaster = (stone as MeshStandardMaterial).clone();
    plaster.color.set('#e0dacb'); plaster.normalScale.set(.12, .12); plaster.roughness = 1;
    const mats = { stone: stone.clone() as MeshStandardMaterial, wood: wood.clone() as MeshStandardMaterial, iron: iron.clone() as MeshStandardMaterial,
      plaster, shutters: new MeshStandardMaterial({ color: '#416560', roughness: .92 }), leaves: new MeshStandardMaterial({ color: '#526d47', roughness: 1, side: DoubleSide }),
      blossom: new MeshStandardMaterial({color:'#c13c57',roughness:.88,side:DoubleSide}),
      cloth: new MeshStandardMaterial({ color: '#974b32', roughness: 1, side: DoubleSide }) };
    Object.values(mats).forEach(m => { m.vertexColors = true; });
    const { box, cylinder, add, finish } = createArtBuilder(mats);
    const zs = [2.05, 3.0, 4.6, 6.0, 7.6, 9.4, 11, 11.2, 12.8, 13.95], ys = [.15, .8, 2.2, 2.7, 3.0, 4.6, 5.3];
    for (let row = 0; row < ys.length - 1; row++) for (let col = 0; col < zs.length - 1; col++) {
      const y = (ys[row] + ys[row + 1]) / 2, z = (zs[col] + zs[col + 1]) / 2;
      const window = [3.8, 10.2, 12].some(w => Math.abs(z - w) < .82 && ((y > .8 && y < 2.2) || (y > 3 && y < 4.6)));
      const door = Math.abs(z - 6.8) < .82 && y < 2.7;
      if (!window && !door) box('plaster', [-8.23, y, z], [.12, ys[row + 1] - ys[row] - .012, zs[col + 1] - zs[col] - .012], [0, 0, 0], y < 1 ? .76 : 1.05);
    }
    for (const z of [3.8, 10.2, 12]) for (const y of [1.5, 3.8]) {
      for (const side of [-1, 1]) {
        box('stone', [-8.12, y, z + side * .66], [.24, 1.62, .16]);
        box('shutters', [-8.11, y, z + side * .28], [.13, 1.4, .5], [0, side * .08, 0]);
        for (let slat = 0; slat < 10; slat++) box('shutters', [-8.015, y - .61 + slat * .135, z + side * .28], [.055, .06, .47], [0, 0, -.15], .8 + slat % 3 * .08, false);
      }
      box('stone', [-8.08, y - .83, z], [.4, .15, 1.55]);
      box('stone', [-8.13, y + .83, z], [.26, .16, 1.52]);
    }
    for (const z of [2.08, 13.9]) for (let row = 0; row < 17; row++) box('stone', [-8.12, .16 + row * .31, z], [.3, .29, .42 + row % 2 * .12]);
    for (const y of [.1, 2.72, 5.35]) box('stone', [-8.12, y, 8], [.28, .16, 12]);
    for (let z = 2.2; z < 14; z += .36) box('wood', [-8.03, 5.37, z], [.62, .14, .12], [0, 0, -.12], .76);
    // Tensioned canvas bows between its brackets. Use the existing cloth
    // batch for alternating strips, the rolled hem and the scalloped edge.
    for(let i=0;i<14;i++){
      const z0=5.5+i*3.9/14,z1=z0+3.9/14;
      const canopy = new BufferGeometry();
      const positions:number[]=[],indices:number[]=[];
      for(let j=0;j<=4;j++){
        const t=j/4,z=z0+(z1-z0)*t;
        const sag=.13*Math.sin(Math.PI*(z-5.5)/3.9);
        const y=3.09-sag-.018*Math.sin(t*Math.PI);
        positions.push(-8.24,3.45,z,-7.69,y+.1,z,-7.15,y,z,-7.14,y-.135-.055*Math.sin(t*Math.PI),z);
        if(j<4)for(let k=0;k<3;k++){
          const a=4*j+k;indices.push(a,a+4,a+1,a+1,a+4,a+5);
        }
      }
      canopy.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
      canopy.setIndex(indices);canopy.computeVertexNormals();
      add('cloth',canopy,[0,0,0],[0,0,0],i%2?1.4:.68);
    }
    for (const base of [2.6, 8.9, 13.3]) for (let strand = 0; strand < 3; strand++) for (let i = 0; i < 20; i++) {
      const y = .3 + i * .24, z = base + Math.sin(i * .47 + strand) * .25 + strand * .18;
      const twist=Math.sin(i*17.71+base*4+strand*8.1);
      // Small bougainvillea clusters attached to the upper vines.
      if(y>2.2&&twist>.12)for(let j=0;j<8;j++){
        const angle=j*2.4+twist;
        const bract=new BufferGeometry();
        bract.setAttribute('position',new BufferAttribute(new Float32Array([0,0,0,.045,.024,-.035,.098,.06,.008,.044,.052,.028,.064,.019,.002]),3));
        bract.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);bract.computeVertexNormals();
        add('blossom',bract,[-7.932,y+.048*Math.sin(angle),z+.05*Math.cos(angle)],[angle,twist*.7,twist*.4],1.1+Math.sin(angle)*.43);
      }
      cylinder('wood', [-7.98, y, z], .009, .012, .3, [Math.sin(i) * .3, 0, 0], 5);
      for (const side of [-1, 1]) {
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array([0,0,0,.025,.1,-.075,.045,.22,0,.025,.1,.075,.08,.11,0]),3));
        g.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);g.computeVertexNormals();
        add('leaves', g, [-7.958,y,z + side * .022], [side * (1.29+twist*.72), side * .48, -.44+twist*.37], .76 + (i % 4) * .15);
      }
    }
    return { ...finish('ArrivalFacade'), materials: mats };
  }, [stone, wood, iron]);
  useEffect(() => () => { art.dispose(); Object.values(art.materials).forEach(m => m.dispose()); }, [art]);
  return <primitive object={art.group} dispose={null} />;
}
