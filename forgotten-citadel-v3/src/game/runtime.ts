import type { Group,Object3D } from 'three';
import { CAMERA,THIRD_PERSON } from '../core/config.ts';
import type { Vec3, MovementState } from '../core/config';
import type { VisibilityQuery } from '../mission/interactions';

// Mutable high-frequency data stays outside React. Diagnostics receive a 4 Hz
// snapshot; interaction prompts publish semantic target changes independently.
export const runtime = {
  input: { x: 0, z: 0, sprint: false, walk:false, precisionTouch:false, jumpQueued: false },
  look: { yaw: Number(CAMERA.initialYaw), pitch: Number(CAMERA.initialPitch), distance: Number(THIRD_PERSON.distance), aspect: 16 / 9 },
  camera: {valid:false,thirdPerson:true,eye:{x:0,y:1.65,z:8} as Vec3,yaw:0,pitch:0,aspect:16/9,fov:60,characterOpacity:1},
  character:{ready:false,pose:'loading',root:null as Group|null,leftHand:null as Object3D|null,rightHand:null as Object3D|null,carry:null as Object3D|null,panel:null as Group|null},
  carry:{lift:1,blocked:false,canLift:null as (()=>boolean)|null},
  presentation:{serial:0,kind:null as 'reach'|'crank'|'inspect'|null,target:null as Vec3|null},
  player: {
    position: { x: 0, y: 1, z: 8 } as Vec3,
    visual: null as Group | null,
    yaw: 0,
    grounded: false,
    movement: 'IDLE' as MovementState,
    speed: 0,
    teleportSerial: 0,
  },
  cameraDistance: 0,
  gateAngle: 0,
  mechanismTime: 0,
  environmentDusk: 0,
  interactionVisible: (() => false) as VisibilityQuery,
};

export function interactionView(){return runtime.camera.valid?runtime.camera:runtime.look;}
export function presentInteraction(kind:'reach'|'crank'|'inspect',target:Vec3){runtime.presentation.serial++;runtime.presentation.kind=kind;runtime.presentation.target={...target};}

export function clearInput() {
  Object.assign(runtime.input, { x: 0, z: 0, sprint: false, walk:false, precisionTouch:false, jumpQueued: false });
}
