export type PoseState='locomotion'|'jump'|'fall'|'land'|'climb'|'mantle'|'swing'|'carry'|'journal'|'inspect';
export type AnimationIntent={state:PoseState;speed:number;active:boolean};
export type BlendState={speed:number;phase:number;idle:number;walk:number;jog:number;sprint:number;state:PoseState};
export const freshBlend=():BlendState=>({speed:0,phase:0,idle:1,walk:0,jog:0,sprint:0,state:'locomotion'});
const smooth=(lo:number,hi:number,v:number)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);};

// Visual state only: this never changes velocity, collision or mission facts.
export function advanceBlend(previous:BlendState,intent:AnimationIntent,rawDt:number):BlendState{
  if(!intent.active)return previous;
  const dt=Math.max(0,Math.min(Number.isFinite(rawDt)?rawDt:0,.05)),speed=previous.speed+(Math.max(0,intent.speed)-previous.speed)*(1-Math.exp(-dt*21));
  const moving=smooth(.04,.6,speed),jog=smooth(1.7,3.3,speed),sprint=smooth(4.2,6.1,speed);
  const idle=1-moving,walk=moving*(1-jog),run=moving*jog;
  return {speed,phase:(previous.phase+dt*speed/2.1)%1,idle,walk,jog:run*(1-sprint),sprint:run*sprint,state:intent.state};
}

export function locomotionIntent(input:{state:string;journal:boolean;quick:boolean;placement:boolean;carrying:boolean;traversal:string|null;movement:string;grounded:boolean;speed:number;inspecting:boolean}):AnimationIntent{
  const active=!input.quick&&input.state!=='PAUSED'&&input.state!=='RESPAWNING';
  const state:PoseState=input.traversal==='climb'?'climb':input.traversal==='mantle'?'mantle':input.traversal?'swing':input.journal?(input.carrying?'carry':'journal'):input.placement||input.inspecting?'inspect':!input.grounded&&input.state==='EXPLORING'?(input.movement==='JUMPING'?'jump':'fall'):input.movement==='LANDING'?'land':input.carrying?'carry':'locomotion';
  return {active,state,speed:input.state==='EXPLORING'&&input.grounded&&!input.journal&&!input.placement&&!input.traversal?input.speed:0};
}
