import { FIRST_PERSON,type Vec3 } from '../core/config.ts';
import { nearbyDiscovery } from '../portfolio/discoveries.ts';
import { CLOCK_CRANK,CLOCK_DRUMS } from '../world/workshopLayout.ts';

export const clockClue = {
  lines:['What wakes the harbor?','What guides a voyage? What watches the homecoming?'],
  hint:'Read the inscription as a journey, from departure to return. Match each part to a mark on the drums.',
};

export function clockControlInReach(position:Vec3,control:Vec3){
  return Math.abs(position.y-4.905)<.6&&Math.hypot(position.x-control.x,position.y+FIRST_PERSON.eyeOffset-control.y,position.z-control.z)<3.1;
}

// The crank sits to the right of the old notebook trigger. Its visible reach
// volume must be accepted by activation as well as by the interaction prompt.
export function nearClockStation(position:Vec3){
  return nearbyDiscovery(position)?.id==='projects'||[...CLOCK_DRUMS,CLOCK_CRANK].some(p=>clockControlInReach(position,p));
}
