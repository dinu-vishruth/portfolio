import { Object3D,Quaternion,Vector3 } from 'three';

// A bounded visual two-bone solve. Physics and attachment trajectories remain
// authoritative; target distances never stretch the imported skeleton.
export class LimbIK{
  private a=new Vector3();private b=new Vector3();private c=new Vector3();private end=new Vector3();private dir=new Vector3();private pole=new Vector3();private elbow=new Vector3();private old=new Vector3();private goal=new Vector3();private world=new Quaternion();private parent=new Quaternion();private delta=new Quaternion();private local=new Quaternion();
  readonly upper:Object3D;readonly lower:Object3D;readonly tip:Object3D;
  constructor(upper:Object3D,lower:Object3D,tip:Object3D){this.upper=upper;this.lower=lower;this.tip=tip;}
  canReach(target:Vector3){this.upper.getWorldPosition(this.a);this.lower.getWorldPosition(this.b);this.tip.getWorldPosition(this.c);return this.a.distanceTo(target)<this.a.distanceTo(this.b)+this.b.distanceTo(this.c)-.005;}
  solve(target:Vector3,pole:Vector3,weight=1){
    if(weight<=0)return;
    this.upper.getWorldPosition(this.a);this.lower.getWorldPosition(this.b);this.tip.getWorldPosition(this.c);
    const l1=this.a.distanceTo(this.b),l2=this.b.distanceTo(this.c);if(l1<.001||l2<.001)return;
    this.dir.copy(target).sub(this.a);const length=this.dir.length();if(length<.001)return;this.dir.divideScalar(length);
    const d=Math.max(Math.abs(l1-l2)+.002,Math.min(l1+l2-.002,length));
    this.end.copy(this.a).addScaledVector(this.dir,d);
    this.pole.copy(pole).sub(this.a);this.pole.addScaledVector(this.dir,-this.pole.dot(this.dir));
    if(this.pole.lengthSq()<1e-8){this.pole.set(0,0,1).addScaledVector(this.dir,-this.dir.z);if(this.pole.lengthSq()<1e-8)this.pole.set(1,0,0);}
    this.pole.normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
    this.elbow.copy(this.a).addScaledVector(this.dir,along).addScaledVector(this.pole,height);
    this.rotate(this.upper,this.old.copy(this.b).sub(this.a),this.goal.copy(this.elbow).sub(this.a),weight);
    this.lower.getWorldPosition(this.b);this.tip.getWorldPosition(this.c);
    this.rotate(this.lower,this.old.copy(this.c).sub(this.b),this.goal.copy(this.end).sub(this.b),weight);
  }
  private rotate(bone:Object3D,from:Vector3,to:Vector3,weight:number){
    if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return;
    this.delta.setFromUnitVectors(from.normalize(),to.normalize());bone.getWorldQuaternion(this.world);this.world.premultiply(this.delta);
    this.parent.identity();bone.parent?.getWorldQuaternion(this.parent);this.parent.invert();this.local.copy(this.parent).multiply(this.world);
    bone.quaternion.slerp(this.local,Math.max(0,Math.min(1,weight)));bone.updateWorldMatrix(false,true);
  }
}
