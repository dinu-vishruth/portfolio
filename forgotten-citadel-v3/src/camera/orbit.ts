import { THIRD_PERSON,type Vec3 } from '../core/config.ts';

export function orbitPose(position:Vec3,yaw:number,pitch:number,distance:number,shoulder:number=THIRD_PERSON.shoulder){
  const p=Math.max(THIRD_PERSON.minPitch,Math.min(THIRD_PERSON.maxPitch,pitch));
  const d=Math.max(THIRD_PERSON.minDistance,Math.min(THIRD_PERSON.maxDistance,distance));
  const pivot={x:position.x,y:position.y+THIRD_PERSON.pivotHeight,z:position.z};
  return {pivot,eye:{x:pivot.x+Math.sin(yaw)*Math.cos(p)*d+Math.cos(yaw)*shoulder,
    y:pivot.y+Math.sin(p)*d,z:pivot.z+Math.cos(yaw)*Math.cos(p)*d-Math.sin(yaw)*shoulder},
    target:{x:pivot.x-Math.sin(yaw)*Math.cos(p)*1.1+Math.cos(yaw)*shoulder,y:pivot.y-Math.sin(p)*1.1,z:pivot.z-Math.cos(yaw)*Math.cos(p)*1.1-Math.sin(yaw)*shoulder}};
}
// Obstructions pull in immediately; a clear view eases out without pumping.
export function recoverDistance(previous:number,clearance:number,dt:number,instant=false){
  if(instant||clearance<previous)return Math.max(0,clearance);
  return previous+(clearance-previous)*(1-Math.exp(-Math.max(0,Math.min(Number.isFinite(dt)?dt:0,.05))*4));
}
