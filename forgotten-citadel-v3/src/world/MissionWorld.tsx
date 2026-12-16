import { useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Color, Mesh, MeshStandardMaterial } from 'three';
import { CitadelAssetLoader } from './assetLoader';
import { missionCourse } from './mission';
import { ClockInscription } from './ClockInscription';
import { HarborReference } from './HarborReference';
import { damagedStairGeometry, withoutHarborLantern, withoutOldTowerStair, withoutWestBypass } from './harborGeometry';
import { AdventureTraversal } from './AdventureTraversal';
import { ArrivalArchitecture } from './ArrivalArchitecture';
import { ClockMechanism } from './ClockMechanism';
import { WorkshopArchitecture } from './WorkshopArchitecture';
import { deckShade } from './contactShade';
import { coastalBase } from './coast';
import { WesternRooftop } from './WesternRooftop';

function Architecture() {
  const gltf = useLoader(CitadelAssetLoader, './assets/models/citadel-environment.glb');
  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse(object => {
      if (!(object instanceof Mesh)) return;
      // Tint private materials only; keep the exported environment reusable.
      const tint = /stone|paving|plaster/.test(object.name) ? '#ddd8cb' : /roof/.test(object.name) ? '#e3c3ad' : /rock/.test(object.name) ? '#aeb7ac' : '#ffffff';
      const clone = (source: MeshStandardMaterial) => { const m = source.clone(); m.color.multiply(new Color(tint)); return m; };
      object.material = Array.isArray(object.material) ? object.material.map(clone) : clone(object.material);
      // The approved export is preserved. Remove only the missing stair
      // treads from a private geometry clone, using world-space mesh coordinates.
      if (object.name === 'ENV_paving') {
        const damaged=damagedStairGeometry(object.geometry);object.geometry=withoutOldTowerStair(damaged);damaged.dispose();
      }
      if (object.name === 'ENV_iron' || object.name === 'ENV_glow') object.geometry = withoutHarborLantern(object.geometry);
      const before=object.geometry;object.geometry=withoutWestBypass(before);
      if(['ENV_paving','ENV_iron','ENV_glow'].includes(object.name))before.dispose();
      if(object.name==='ENV_leaves'||object.name==='ENV_flowers')object.visible=false;
      if(object.material instanceof MeshStandardMaterial&&object.material.map){
        object.material.map.anisotropy=4;
        if(object.material.normalMap)object.material.normalMap.anisotropy=4;
      }
      if (object.name === 'ENV_green') (object.material as MeshStandardMaterial).color.set('#52736d');
      if (object.name === 'ENV_glow') { const m = object.material as MeshStandardMaterial; m.color.set('#c69a64'); m.emissive.set('#c68b42'); m.emissiveIntensity = .35; }
      object.castShadow = !/leaves|flowers|glow|distant|rock|paper/.test(object.name);
      object.receiveShadow = true;
    });
    return root;
  }, [gltf]);
  useEffect(() => () => {
    scene.traverse(object => { if (object instanceof Mesh) { object.geometry.dispose(); (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => m.dispose()); } });
  }, [scene]);
  const material = (name: string) => (scene.getObjectByName(name) as Mesh).material;
  const wood = material('ENV_wood'), stone = material('ENV_stone'), iron = material('ENV_iron');
  // Existing batches each have a single PBR material.
  const surfaces={wood:Array.isArray(wood)?wood[0]:wood,stone:Array.isArray(stone)?stone[0]:stone,iron:Array.isArray(iron)?iron[0]:iron};
  const coast=useMemo(()=>{
    const base=coastalBase(surfaces.stone as MeshStandardMaterial,material('ENV_rock') as MeshStandardMaterial);
    // Entirely beneath the decks. These batches cannot shade the playable route.
    for (const mesh of base.group.children) mesh.castShadow=false;
    return base;
  },[scene]);
  useEffect(()=>coast.dispose,[coast]);
  const shade=useMemo(deckShade,[]);
  useEffect(()=>shade.dispose,[shade]);
  return <><primitive object={scene} dispose={null}/><primitive object={shade.mesh} dispose={null}/><primitive object={coast.group} dispose={null}/><WesternRooftop {...surfaces}/><ArrivalArchitecture {...surfaces}/><HarborReference {...surfaces}/><ClockMechanism {...surfaces}/><WorkshopArchitecture {...surfaces}/><AdventureTraversal stone={surfaces.stone} wood={surfaces.wood}/></>;
}

export function MissionWorld() {
  return <group>
    {missionCourse.filter(box => box.collision !== false).map(box => <RigidBody key={box.id} type="fixed" colliders={false} position={box.position} rotation={box.rotation}><CuboidCollider args={[box.size[0] / 2, box.size[1] / 2, box.size[2] / 2]} /></RigidBody>)}
    <Architecture />
    <mesh position={[3, 3.82, -29]} castShadow receiveShadow><boxGeometry args={[2.6, .36, 1.4]} /><meshStandardMaterial color="#756044" roughness={.9} /></mesh>
    <ClockInscription />
  </group>;
}
