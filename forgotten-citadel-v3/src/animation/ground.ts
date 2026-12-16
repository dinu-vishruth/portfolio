import { missionCourse } from '../world/mission.ts';

const treads=missionCourse.filter(b=>b.collision===false&&(/harbor-stairs-|workshop-stair-/.test(b.id)));
// Rendered treads lie over smooth collision ramps. Foot presentation samples
// the visible top, so boots do not float along the invisible ramp surface.
export function visibleGround(x:number,z:number,collisionHeight:number){
  for(const b of treads){if(Math.abs(x-b.position[0])<b.size[0]/2&&Math.abs(z-b.position[2])<=b.size[2]/2+.002){const y=b.position[1]+b.size[1]/2;if(Math.abs(y-collisionHeight)<.42)return y;}}
  return collisionHeight;
}
