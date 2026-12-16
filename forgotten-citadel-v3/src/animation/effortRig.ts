import { Object3D,Quaternion,Vector3,type Group } from 'three';
import type { characterRig } from './rig';
import type { Traversal } from '../player/traversal';
import { BELAY,CLIMB, ROPE } from '../player/traversal.ts';
import { WALL_CONTACT,MANTLE_SECONDS,ease,initialContacts } from '../player/climbContacts.ts';
import { GROUNDED_CENTER_HEIGHT } from '../core/config.ts';

export class EffortRig{
  private a=new Vector3();private pole=new Vector3();private axis=new Vector3();private hip=new Vector3();
  private world=new Quaternion();private parent=new Quaternion();private delta=new Quaternion();
  private upperPose=new Quaternion();private lowerPose=new Quaternion();
  private climbHipY:number|undefined;private climbOffset=new Vector3();
  readonly rig:ReturnType<typeof characterRig>;
  constructor(rig:ReturnType<typeof characterRig>){this.rig=rig;}
  lean(p:Group,angle:number){
    this.axis.set(1,0,0).applyQuaternion(p.quaternion);this.delta.setFromAxisAngle(this.axis,angle);
    const bone=this.rig.lowerSpine;bone.getWorldQuaternion(this.world);this.world.premultiply(this.delta);
    bone.parent!.getWorldQuaternion(this.parent);bone.quaternion.copy(this.parent.invert().multiply(this.world));bone.updateWorldMatrix(false,true);
  }
  private arm(p:Group,side:0|1,target:{x:number;y:number;z:number},weight:number){
    const ik=side===0?this.rig.leftArm:this.rig.rightArm;
    this.a.copy(target);this.pole.set(side===0?-.53:.53,1.15,.20);p.localToWorld(this.pole);ik.solve(this.a,this.pole,weight);
  }
  private leg(p:Group,side:0|1,target:{x:number;y:number;z:number},weight:number,kneeHigh=false){
    const ik=side===0?this.rig.leftLeg:this.rig.rightLeg;
    this.a.copy(target);ik.upper.getWorldPosition(this.hip);
    this.upperPose.copy(ik.upper.quaternion);this.lowerPose.copy(ik.lower.quaternion);
    let low=.08,high=.40,outward=low;
    for(let attempt=0;attempt<8;attempt++){
      ik.upper.quaternion.copy(this.upperPose);ik.lower.quaternion.copy(this.lowerPose);ik.upper.updateWorldMatrix(false,true);
      this.pole.set((this.hip.x+target.x)*.5+(side===0?-outward:outward),this.hip.y+(kneeHigh?.5:.12),-23.01);
      ik.solve(this.a,this.pole,weight);ik.lower.getWorldPosition(this.axis);
      const clear=this.axis.z>=-23.04||this.axis.y>6.08;
      if(attempt===0&&clear)break;
      if(attempt===7)break;
      if(clear)high=outward;else low=outward;
      outward=attempt===6?high:(low+high)*.5;
    }
    this.world.copy(p.quaternion).multiply(this.rig.footBind[side]);ik.tip.parent!.getWorldQuaternion(this.parent);
    ik.tip.quaternion.slerp(this.parent.invert().multiply(this.world),weight);ik.tip.updateWorldMatrix(false,true);
  }
  private balance(p:Group,contacts:ReturnType<typeof initialContacts>,weight:number){
    const limbs=[this.rig.leftArm,this.rig.rightArm,this.rig.leftLeg,this.rig.rightLeg],targets=[...contacts.hands,...contacts.feet];
    // Small full-body corrections put the chest and hips inside the reach of
    // their planted contacts, including while shimming, before bending limbs.
    for(let pass=0;pass<6;pass++){
      let worst=0;
      for(let i=0;i<4;i++){
        const limb=limbs[i];limb.upper.getWorldPosition(this.hip);limb.lower.getWorldPosition(this.pole);limb.tip.getWorldPosition(this.axis);
        const reach=this.hip.distanceTo(this.pole)+this.pole.distanceTo(this.axis)-.006;
        this.a.copy(targets[i]).sub(this.hip);const distance=this.a.length(),excess=distance-reach;
        if(excess<.001)continue;worst=Math.max(worst,excess);
        this.a.multiplyScalar(excess/distance*.8*weight);p.position.add(this.a);
        p.position.x=Math.max(-.24,Math.min(.24,p.position.x));
        p.position.y=Math.max(-GROUNDED_CENTER_HEIGHT-.12,Math.min(-GROUNDED_CENTER_HEIGHT+.06,p.position.y));
        p.position.z=Math.max(-.03,Math.min(.08,p.position.z));p.updateWorldMatrix(true,true);
      }
      if(worst<.002)break;
    }
  }
  climb(p:Group,t:Extract<Traversal,{kind:'climb'}>,weight:number){
    const contacts=t.contacts??initialContacts(t.position.x),phase=(t.phase??0)%1;
    const support=(Math.floor(t.phase??0)%2===0?1:-1);
    p.parent!.getWorldPosition(this.hip);
    const underHands=(contacts.hands[0].x+contacts.hands[1].x)*.5-this.hip.x;
    // Load the supporting side before pulling, then bring the chest in.
    const pull=Math.sin(Math.PI*ease(.16,.82,phase));
    const entry=t.entry?t.entry.elapsed/.30:1;
    p.position.x=(Math.max(-.18,Math.min(.18,underHands))+support*.052*pull)*weight;
    p.position.z=(.05-.045*pull)*weight;
    p.position.y-=.035*Math.sin(Math.PI*ease(.02,.4,phase))*weight;
    p.updateWorldMatrix(true,true);this.lean(p,(-.21-.05*pull)*weight);
    this.rig.lowerSpine.rotateZ(-support*.055*pull*weight);
    this.rig.lowerSpine.updateWorldMatrix(false,true);
    this.balance(p,contacts,weight);
    for(const side of [0,1] as const){
      // Hands catch first. Boots leave the street one at a time.
      const handWeight=weight*ease(side===0?0:.12,.65,entry);
      this.arm(p,side,contacts.hands[side],handWeight);
      this.leg(p,side,contacts.feet[side],weight*ease(side===0?.26:.53,side===0?.77:1,entry));
      const grip=side===0?this.rig.leftGrip:this.rig.rightGrip;
      this.a.set(0,-.18,-1).applyQuaternion(p.quaternion);grip.orient(this.a,handWeight);
      const reaching=t.plan?.hand===side?Math.sin(Math.PI*ease(0,.24,phase)):0;
      grip.curl((.75-.58*reaching)*handWeight);
    }
    this.rig.head.rotateX(-.08*weight);
    this.rig.pelvis.getWorldPosition(this.hip);this.climbHipY=this.hip.y;this.climbOffset.copy(p.position);
  }
  mantle(p:Group,t:Extract<Traversal,{kind:'mantle'}>,bodyY:number,weight:number){
    const f=Math.min(1,t.elapsed/MANTLE_SECONDS),c=t.contacts??initialContacts(t.from.x);
    // The safe standing capsule clears the coping first. The visible body
    // crouches over its planted lead boot, then unfolds on top of the roof.
    const start=this.climbHipY!==undefined&&Math.abs(this.climbHipY-t.from.y)<.3?this.climbHipY:t.from.y;
    const crouched=start+(6.13-start)*ease(.04,.62,f),stand=bodyY-.015;
    const desiredHip=crouched+(stand-crouched)*ease(.60,1,f);
    this.rig.pelvis.getWorldPosition(this.hip);p.position.y+=(desiredHip-this.hip.y)*weight;
    p.position.x=this.climbOffset.x*(1-ease(0,.35,f))+.085*Math.sin(Math.PI*ease(.28,.87,f));
    // The standing collision capsule must clear the stone before translating.
    // Let the torso travel over the wrists sooner, as the lead knee comes up.
    p.parent!.getWorldPosition(this.hip);
    const startZ=t.from.z+this.climbOffset.z;
    const chestZ=startZ+(-23.04-startZ)*ease(.07,.60,f)+(CLIMB.landingZ+23.04)*ease(.57,1,f);
    p.position.z=chestZ-this.hip.z;p.updateWorldMatrix(true,true);
    this.lean(p,(-.21*(1-ease(0,.30,f))-.74*Math.sin(Math.PI*f))*weight);

    for(const side of [0,1] as const){
      const gripWeight=(1-ease(side===1?.58:.64,side===1?.77:.84,f))*weight;
      const last=c.hands[side],plant=ease(0,.13,f);
      const hand={x:last.x,y:last.y+(WALL_CONTACT.lipY-last.y)*plant,z:last.z+(WALL_CONTACT.lipZ-last.z)*plant};
      this.arm(p,side,hand,gripWeight);
      const a=c.feet[side],lead=side===1;
      const step=lead?ease(.06,.54,f):ease(.38,.85,f);
      const follow=lead?ease(.78,1,f):0;
      const seat=lead?-23.48:CLIMB.landingZ-.12;
      const foot={
        x:a.x+(t.from.x+(lead?.17:-.17)-a.x)*step,
        y:a.y+(6.075-a.y)*ease(0,.70,step)+Math.sin(Math.PI*step)*.14+Math.sin(Math.PI*follow)*.16,
        z:a.z+(seat-a.z)*ease(.56,1,step)+(CLIMB.landingZ+.12-seat)*follow,
      };
      this.leg(p,side,foot,weight*(1-ease(.92,1,f)),true);
      const grip=side===0?this.rig.leftGrip:this.rig.rightGrip;
      this.a.set(0,-.18,-1).applyQuaternion(p.quaternion);grip.orient(this.a,gripWeight);grip.curl(.7*gripWeight);
    }
  }
  swing(p:Group,angle:number,omega:number,drive:number,weight:number,launch=false){
    // Rotate about the capsule centre. The hands stay on the rope axis as
    // the hips trail on the downswing and the knees lead on the upswing.
    const speed=Math.min(1,Math.abs(omega)/1.05);
    const load=Math.max(0,-drive)*speed,brake=Math.max(0,drive);
    p.rotation.x=angle*weight;
    p.position.set(0,-GROUNDED_CENTER_HEIGHT,0).applyQuaternion(p.quaternion);
    p.updateWorldMatrix(true,true);
    this.lean(p,(-.15-.12*load-.09*brake)*weight);
    const sweep=Math.tanh(omega*2)*(.12+.22*load);
    const tuck=.18+.1*speed+.16*brake+.12*load;
    for(const side of [-1,1]){
      const leg=side<0?this.rig.leftLeg:this.rig.rightLeg;
      this.a.set(side*.14,tuck+side*.06,-sweep+side*.13);
      this.pole.set(side*.2,.69,-.85);
      leg.solve(p.localToWorld(this.a),p.localToWorld(this.pole),weight);
      const arm=side<0?this.rig.leftArm:this.rig.rightArm;
      this.a.set(side*.046,GROUNDED_CENTER_HEIGHT+ROPE.gripOffset+side*.068,-.15);
      this.pole.set(side*.55,1.45,-.31);
      p.localToWorld(this.a);
      if(launch){
        this.axis.copy(BELAY.knot);
        this.axis.x+=side*.055;this.axis.y+=.23+.055*side;this.axis.z+=.14;
        this.a.lerp(this.axis,1-weight);
      }
      const hold=launch?1:weight;
      arm.solve(this.a,p.localToWorld(this.pole),hold);
      const grip=side<0?this.rig.leftGrip:this.rig.rightGrip;
      this.axis.set(-side,0,-.28).applyQuaternion(p.quaternion);
      grip.orient(this.axis,weight);grip.curl(.95*hold);
    }
    this.rig.head.rotateX((-.12-angle*.48)*weight);
  }
  carryHands(p:Group,panel:Object3D,placement:number|null,weight:number){
    const slide=placement===null?0:ease(.05,.55,placement);
    for(const side of [0,1] as const){
      // Palm roots lie over the actual top edge, rather than at independent
      // body offsets. Both hands therefore follow the panel's inertial response.
      const z=side===0?-.27:.27;
      this.a.set(.71+( (side===0?-.32:.32)-.71)*slide,.10,z+(1.17-z)*slide);panel.localToWorld(this.a);
      this.arm(p,side,this.a,weight);
      const grip=side===0?this.rig.leftGrip:this.rig.rightGrip;
      this.a.set(0,-.22,-1).applyQuaternion(p.quaternion);grip.orient(this.a,weight);grip.curl(.55*weight);
    }
  }
}
