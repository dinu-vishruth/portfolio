import { Cuboid,type Collider,type World } from '@dimforge/rapier3d-compat';
import type { Vec3 } from '../core/config.ts';
import { TIMBER_REST } from '../world/harborDesign.ts';
import { timberLeaf } from '../world/mission.ts';

// Match the upright, full-size panel. Padding includes the iron straps and the
// small grip inertia, so its visible corners stay inside the tested volume.
export const CARRY_VOLUME={halfWidth:timberLeaf[2]/2+.04,halfHeight:timberLeaf[0]/2+.025,halfDepth:timberLeaf[1]+.105,offsetY:.015,offsetZ:-.39};
export function carryCenter(position:Vec3,yaw:number):Vec3{
  return {x:position.x+Math.sin(yaw)*CARRY_VOLUME.offsetZ,y:position.y+CARRY_VOLUME.offsetY,z:position.z+Math.cos(yaw)*CARRY_VOLUME.offsetZ};
}
const solid=(c:Collider)=>!c.isSensor()&&(c.parent()?.isFixed()??true);
const rotation=(yaw:number)=>({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});

export class CarryCollision{
  readonly shape=new Cuboid(CARRY_VOLUME.halfWidth,CARRY_VOLUME.halfHeight,CARRY_VOLUME.halfDepth);
  private liftShape=new Cuboid(CARRY_VOLUME.halfWidth+.015,CARRY_VOLUME.halfHeight+.015,CARRY_VOLUME.halfDepth+.015);
  readonly world:World;
  constructor(world:World){this.world=world;}
  canOccupy(position:Vec3,yaw:number){
    return this.world.intersectionWithShape(carryCenter(position,yaw),rotation(yaw),this.liftShape,undefined,undefined,undefined,undefined,solid)===null;
  }
  // A close approach leaves the upright bundle inside the rack. Square up
  // with the nearest side and give the player a short, capsule-tested backstep.
  pickup(position:Vec3, pathClear:(delta:Vec3)=>boolean){
    const dx=position.x-TIMBER_REST.position[0],dz=position.z-TIMBER_REST.position[2];
    const sides=[{x:Math.sign(dx)||-1,z:0},{x:0,z:Math.sign(dz)||1}];
    if(Math.abs(dz)-1.1>Math.abs(dx)-.65)sides.reverse();
    for(const side of sides){
      const yaw=Math.atan2(side.x,side.z);
      // The crates beside the short end need a sideways adjustment.
      // Prefer the shortest backstep, then try angling into open ground.
      for(const lateral of [0,.24,-.24,.48,-.48,.84,-.84,1.08,-1.08])for(let i=0;i<=8;i++){
        const delta={x:side.x*i*.08+side.z*lateral,y:0,z:side.z*i*.08-side.x*lateral};
        const to={x:position.x+delta.x,y:position.y,z:position.z+delta.z};
        if(this.canOccupy(to,yaw)&&pathClear(delta))return {to,yaw};
      }
    }
    return null;
  }
  private depth(position:Vec3,yaw:number){
    const center=carryCenter(position,yaw),q=rotation(yaw);let depth=0;
    this.world.intersectionsWithShape(center,q,this.shape,c=>{
      const contact=c.contactShape(this.shape,center,q,0);
      if(contact)depth+=Math.max(0,-contact.distance);
      return true;
    },undefined,undefined,undefined,undefined,solid);
    return depth;
  }
  move(position:Vec3,fromYaw:number,toYaw:number,desired:Vec3){
    const distance=Math.hypot(desired.x,desired.y,desired.z);
    let fraction=1;
    if(distance>1e-8){
      // Continuous translation sweep: even a large step cannot jump a thin wall.
      // Moving out of a legacy initial overlap is allowed, moving deeper is not.
      const hit=this.world.castShape(carryCenter(position,fromYaw),rotation(fromYaw),desired,this.shape,.012,1,false,undefined,undefined,undefined,undefined,solid);
      if(hit)fraction=Math.max(0,Math.min(1,hit.time_of_impact-.001));
    }
    const movement={x:desired.x*fraction,y:desired.y*fraction,z:desired.z*fraction};
    const next={x:position.x+movement.x,y:position.y+movement.y,z:position.z+movement.z};
    const turn=Math.atan2(Math.sin(toYaw-fromYaw),Math.cos(toYaw-fromYaw));
    let yaw=fromYaw,turnBlocked=false;
    if(Math.abs(turn)>1e-5){
      // Bound each corner's angular travel to <4 cm; the padded volume covers
      // the arc between samples. This also catches a clear endpoint whose
      // intermediate rotation would sweep through a nearby wall.
      const steps=Math.min(128,Math.max(1,Math.ceil(Math.abs(turn)/.025)));
      let depth=this.depth(next,fromYaw);
      for(let i=1;i<=steps;i++){
        const candidate=fromYaw+turn*i/steps,d=this.depth(next,candidate);
        if(d>.0001&&d>=depth-.00001){turnBlocked=true;break;}
        yaw=candidate;depth=d;
      }
    }
    return {movement,yaw,blocked:fraction<.999||turnBlocked,translationBlocked:fraction<.999,turnBlocked};
  }
}
