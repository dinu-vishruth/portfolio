import { Object3D, Quaternion, Vector3 } from 'three';
import { LimbIK } from './ik.ts';
import { HandGrip } from './grip.ts';

// The replacement is a CC0 MakeHuman game_engine skeleton. Keep the adapter
// here: collision, progression and authored attachment paths know no bone names.
export function characterRig(scene:Object3D){
  const bone=(name:string)=>{const object=scene.getObjectByName(name);if(!object)throw new Error(`Adventurer rig is missing ${name}`);return object;};
  const limb=(upper:string,lower:string,tip:string)=>new LimbIK(bone(upper),bone(lower),bone(tip));
  const rest: {bone:Object3D;position:Vector3;quaternion:Quaternion}[]=[];
  scene.traverse(object=>{if('isBone' in object)rest.push({bone:object,position:object.position.clone(),quaternion:object.quaternion.clone()});});
  scene.updateMatrixWorld(true);
  const footBind=[bone('foot_l').getWorldQuaternion(new Quaternion()),bone('foot_r').getWorldQuaternion(new Quaternion())];
  return {pelvis:bone('pelvis'),head:bone('head'),spine:bone('spine_03'),lowerSpine:bone('spine_01'),
    footBind,
    leftGrip:new HandGrip(scene,'l'),rightGrip:new HandGrip(scene,'r'),
    leftArm:limb('upperarm_l','lowerarm_l','hand_l'),rightArm:limb('upperarm_r','lowerarm_r','hand_r'),
    leftLeg:limb('thigh_l','calf_l','foot_l'),rightLeg:limb('thigh_r','calf_r','foot_r'),
    reset(){for(const r of rest){r.bone.position.copy(r.position);r.bone.quaternion.copy(r.quaternion);}}};
}
