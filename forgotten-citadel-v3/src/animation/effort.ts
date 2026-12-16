export type CarryResponse={pitch:number;pitchVelocity:number;roll:number;rollVelocity:number;speed:number;yaw:number};
export const freshCarry=():CarryResponse=>({pitch:0,pitchVelocity:0,roll:0,rollVelocity:0,speed:0,yaw:0});
export function advanceCarry(s:CarryResponse,speed:number,yaw:number,rawDt:number){
  const dt=Math.max(0,Math.min(.05,rawDt));if(!dt)return s;
  const acceleration=Math.max(-8,Math.min(8,(speed-s.speed)/dt));
  const turn=Math.max(-3,Math.min(3,Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw))/dt));
  // Firm two-handed grip: critically damped, small inertial lag, no floppy prop.
  const pitchGoal=-acceleration*.004,rollGoal=turn*.016;
  const pv=s.pitchVelocity+((pitchGoal-s.pitch)*110-s.pitchVelocity*21)*dt;
  const rv=s.rollVelocity+((rollGoal-s.roll)*110-s.rollVelocity*21)*dt;
  return {pitch:s.pitch+pv*dt,pitchVelocity:pv,roll:s.roll+rv*dt,rollVelocity:rv,speed,yaw};
}
