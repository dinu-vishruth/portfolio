import { Object3D,Quaternion,Vector3 } from 'three';

// Contact correction for the imported finger chains. It adds bounded flexion to
// the source pose; no mesh vertices, bone lengths or gameplay attachments move.
export class HandGrip{
  private joints:Object3D[][];
  private index:Object3D;private pinky:Object3D;private middle:Object3D;private middleTip:Object3D;private thumb:Object3D;
  private a=new Vector3();private b=new Vector3();private c=new Vector3();private forward=new Vector3();private normal=new Vector3();private axis=new Vector3();
  private world=new Quaternion();private parent=new Quaternion();private delta=new Quaternion();
  readonly hand:Object3D;
  constructor(scene:Object3D,side:'l'|'r'){
    const bone=(name:string)=>{const o=scene.getObjectByName(`${name}_${side}`);if(!o)throw new Error(`Missing finger ${name}_${side}`);return o;};
    this.hand=bone('hand');this.index=bone('index_01');this.pinky=bone('pinky_01');this.middle=bone('middle_01');this.middleTip=bone('middle_02');this.thumb=bone('thumb_03');
    this.joints=['index','middle','ring','pinky'].map(f=>[1,2,3].map(i=>bone(`${f}_0${i}`)));
  }
  orient(direction:Vector3,weight:number){
    this.middle.getWorldPosition(this.a);this.middleTip.getWorldPosition(this.b);this.forward.copy(this.b).sub(this.a).normalize();
    this.delta.setFromUnitVectors(this.forward,this.b.copy(direction).normalize());this.apply(this.hand,weight);
  }
  curl(amount:number){
    if(amount<=0)return;
    this.middle.getWorldPosition(this.a);this.middleTip.getWorldPosition(this.b);this.forward.copy(this.b).sub(this.a).normalize();
    this.index.getWorldPosition(this.b);this.pinky.getWorldPosition(this.c);this.normal.copy(this.b).sub(this.c).cross(this.forward).normalize();
    this.thumb.getWorldPosition(this.b);if(this.normal.dot(this.b.sub(this.a))<0)this.normal.negate();
    this.axis.copy(this.forward).cross(this.normal).normalize();
    for(const chain of this.joints)for(let i=0;i<chain.length;i++){this.delta.setFromAxisAngle(this.axis,[.5,.85,.65][i]*Math.min(1,amount));this.apply(chain[i],1);}
  }
  private apply(bone:Object3D,weight:number){
    bone.getWorldQuaternion(this.world);this.world.premultiply(this.delta);this.parent.identity();bone.parent?.getWorldQuaternion(this.parent);this.parent.invert().multiply(this.world);
    bone.quaternion.slerp(this.parent,weight);bone.updateWorldMatrix(false,true);
  }
}
