import type { Vec3 } from '../core/config.ts';

// Contact surfaces of the existing annex: pale ledges and masonry courses.
// No level geometry is added. Targets are world anchors, not offsets that ride
// up the wall with the character.
export const WALL_CONTACT={handZ:-23.035,lipZ:-23.14,footZ:-22.98,lipY:6.055,
  hands:[4.815,5.295,5.775,6.055],feet:[4.53,5.01,5.49]} as const;
export const CLIMB_BEAT_SECONDS=.72;
export const MANTLE_SECONDS=1.2;
export type Contacts={hands:[Vec3,Vec3];feet:[Vec3,Vec3]};
export type ContactPlan={cycle:number;hand:0|1;foot:0|1;handFrom:Vec3;handTo:Vec3;footFrom:Vec3;footTo:Vec3};
export const ease=(a:number,b:number,t:number)=>{const v=Math.max(0,Math.min(1,(t-a)/(b-a)));return v*v*(3-2*v);};
const closest=(values:readonly number[],y:number)=>values.reduce((best,v)=>Math.abs(v-y)<Math.abs(best-y)?v:best);
export function wallContactX(x:number,y:number,hand:boolean){
  if(hand&&y>=WALL_CONTACT.lipY)return Math.max(-8.98,Math.min(-6.42,x));
  const heights:readonly number[]=hand?WALL_CONTACT.hands:WALL_CONTACT.feet;
  const row=heights.findIndex(h=>Math.abs(h-y)<.001);
  const centres=hand?[-8.35,-7.35].map(c=>c+(row===1?.18:0)):[-8.72,-8.07,-7.42,-6.77].map(c=>c+(row===1?.06:0));
  const half=.26;
  return closest(centres.map(c=>Math.max(c-half,Math.min(c+half,x))),x);
}
export function climbLift(phase:number){return Math.floor(phase)+ease(.24,.76,phase-Math.floor(phase));}
export function initialContacts(x:number):Contacts{
  return {hands:[{x:wallContactX(x-.25,5.775,true),y:5.775,z:WALL_CONTACT.handZ},{x:wallContactX(x+.25,5.295,true),y:5.295,z:WALL_CONTACT.handZ}],
    feet:[{x:wallContactX(x-.18,4.53,false),y:4.53,z:WALL_CONTACT.footZ},{x:wallContactX(x+.18,4.53,false),y:4.53,z:WALL_CONTACT.footZ}]};
}
export function contactPlan(cycle:number,contacts:Contacts,p:Vec3,input:{x:number;z:number}):ContactPlan{
  const hand:0|1=cycle%2===0?1:0,foot:0|1=hand===1?0:1;
  const x=Math.max(-8.5,Math.min(-6.95,p.x+input.x*.14)),endY=Math.max(4.905,Math.min(5.85,p.y-input.z*.42));
  const handY=closest(WALL_CONTACT.hands,endY+.45);
  const footY=closest(WALL_CONTACT.feet,endY-.35);
  return {cycle,hand,foot,handFrom:{...contacts.hands[hand]},footFrom:{...contacts.feet[foot]},
    handTo:{x:wallContactX(x+(hand===0?-.25:.25),handY,true),y:handY,z:handY>=WALL_CONTACT.lipY?WALL_CONTACT.lipZ:WALL_CONTACT.handZ},
    footTo:{x:wallContactX(x+(foot===0?-.18:.18),footY,false),y:footY,z:WALL_CONTACT.footZ}};
}
function transfer(a:Vec3,b:Vec3,t:number,clearance:number):Vec3{
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+Math.sin(t*Math.PI)*.035,z:a.z+(b.z-a.z)*t+Math.sin(t*Math.PI)*clearance};
}
export function stepContacts(contacts:Contacts,plan:ContactPlan,phase:number):Contacts{
  const hands=contacts.hands.map(p=>({...p})) as [Vec3,Vec3],feet=contacts.feet.map(p=>({...p})) as [Vec3,Vec3];
  hands[plan.hand]=transfer(plan.handFrom,plan.handTo,ease(0,.24,phase),.11);
  feet[plan.foot]=transfer(plan.footFrom,plan.footTo,ease(.26,.66,phase),.14);
  return {hands,feet};
}
