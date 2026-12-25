import * as THREE from 'three';

// Mapping for the supplied naruto_rigged.glb, established from joint hierarchy
// and bind-pose world positions. This is not a general humanoid auto-mapper.
const MAP = {
  pelvis:'ID23', leftThigh:'ID103',leftKnee:'ID104',rightThigh:'ID108',rightKnee:'ID109',
  spine:'ID24', chest:'ID26', neck:'ID27', head:'ID28',
  rightUpper:'ID80', rightElbow:'ID81', rightWrist:'ID82',
  leftUpper:'ID56', leftElbow:'ID57', leftWrist:'ID58',
  rightFoot:'ID110', leftFoot:'ID105',
};
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const smooth = t => t*t*(3-2*t);
const DURATION = 2.1;

export function createFightAnimation(character, floor, frame = null) {
  const bones = new Map();
  character.traverse(node => {if(node.isBone) bones.set(node.name,node);});
  const rig = Object.fromEntries(Object.entries(MAP).map(([key,name]) => {
    if(!bones.has(name)) throw new Error(`Animation requires joint ${name}`);
    return [key,bones.get(name)];
  }));
  const rest = new Map([...bones.values()].map(b => [b,b.quaternion.clone()]));
  character.updateMatrixWorld(true);
  const restPelvis=rig.pelvis.position.clone();
  const restFootOrientation=[rig.leftFoot,rig.rightFoot].map(b=>b.getWorldQuaternion(new THREE.Quaternion()));
  const restFoot = [rig.leftFoot,rig.rightFoot].map(b => b.getWorldPosition(new THREE.Vector3()));
  const localFeet=restFoot.map(p=>frame?frame.worldToLocal(p.clone()):p.clone());
  const curls=[];
  // Leave metacarpals in place; curl the three phalanges of each finger.
  for(const start of [59,63,67,71,75,83,87,91,95,99]) {
    for(let offset=0;offset<3;offset++) {
      const bone=bones.get(`ID${start+offset}`), child=bones.get(`ID${start+offset+1}`);
      const direction=child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
      const rightHand=start>=83;
      const wrist=rightHand?rig.rightWrist:rig.leftWrist;
      const middle=bones.get(rightHand?'ID91':'ID67');
      const index=bones.get(rightHand?'ID87':'ID63');
      const pinky=bones.get(rightHand?'ID99':'ID75');
      const along=middle.getWorldPosition(new THREE.Vector3()).sub(wrist.getWorldPosition(new THREE.Vector3())).normalize();
      const across=pinky.getWorldPosition(new THREE.Vector3()).sub(index.getWorldPosition(new THREE.Vector3())).normalize();
      const palm=along.cross(across).normalize().multiplyScalar(rightHand?1:-1);
      const axis=direction.clone().cross(palm).normalize();
      axis.applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
      curls.push({bone,axis,angle:(offset===0?1.15:1.35)*(start===59||start===83?.65:1)});
    }
  }
  const state = {time:0,duration:DURATION,playing:false,speed:1,mode:'guard',phase:'Guard',footDrift:0,extension:0};
  const toWorld = point => frame ? frame.localToWorld(point) : point;
  const axisWorld = axis => frame ? axis.transformDirection(frame.matrixWorld) : axis;
  let customPose = null;
  function worldRotate(bone, axis, angle) {
    axis = axisWorld(axis);
    character.updateMatrixWorld(true);
    const world=bone.getWorldQuaternion(new THREE.Quaternion());
    world.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,angle));
    const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    bone.quaternion.copy(parent.multiply(world));
    character.updateMatrixWorld(true);
  }
  function aim(bone, child, target) {
    character.updateMatrixWorld(true);
    const origin=bone.getWorldPosition(new THREE.Vector3());
    const from=child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
    const to=target.clone().sub(origin).normalize();
    const world=bone.getWorldQuaternion(new THREE.Quaternion());
    world.premultiply(new THREE.Quaternion().setFromUnitVectors(from,to));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
    character.updateMatrixWorld(true);
  }
  function arm(upper, elbow, wrist, target, pole) {
    character.updateMatrixWorld(true);
    const shoulder=upper.getWorldPosition(new THREE.Vector3());
    const ep=elbow.getWorldPosition(new THREE.Vector3()), wp=wrist.getWorldPosition(new THREE.Vector3());
    const a=shoulder.distanceTo(ep), b=ep.distanceTo(wp);
    const direction=target.clone().sub(shoulder);
    const distance=THREE.MathUtils.clamp(direction.length(),Math.abs(a-b)+.001,a+b-.002);
    direction.normalize();
    const perpendicular=pole.clone().sub(shoulder);
    perpendicular.addScaledVector(direction,-perpendicular.dot(direction)).normalize();
    const along=(a*a-b*b+distance*distance)/(2*distance);
    const elbowTarget=shoulder.clone().addScaledVector(direction,along).addScaledVector(perpendicular,Math.sqrt(Math.max(0,a*a-along*along)));
    const wristTarget=shoulder.clone().addScaledVector(direction,distance);
    aim(upper,elbow,elbowTarget);aim(elbow,wrist,wristTarget);
  }
  const poses = [
    {t:0, hand:[-.16,1.36,.30], twist:0,phase:'Guard'},
    {t:.45, hand:[-.23,1.29,.12], twist:-.18,phase:'Wind-up'},
    {t:.69, hand:[-.14,1.29,.63], twist:.22,phase:'Strike'},
    {t:.80, hand:[-.14,1.29,.63], twist:.22,phase:'Extension'},
    {t:1.35, hand:[-.16,1.36,.30], twist:0,phase:'Recover'},
    {t:DURATION, hand:[-.16,1.36,.30], twist:0,phase:'Guard'},
  ];
  function sample(time) {
    const i=Math.max(0,poses.findIndex((p,i)=>i<poses.length-1&&time<=poses[i+1].t));
    const a=poses[i],b=poses[i+1];const f=smooth(THREE.MathUtils.clamp((time-a.t)/(b.t-a.t),0,1));
    return {hand:new THREE.Vector3().fromArray(a.hand).lerp(new THREE.Vector3().fromArray(b.hand),f),twist:THREE.MathUtils.lerp(a.twist,b.twist,f),phase:time===0?'Guard':b.phase};
  }
  function apply() {
    for(const [bone,q] of rest) bone.quaternion.copy(q);
    rig.pelvis.position.copy(restPelvis);
    if(state.mode==='rest') {character.updateMatrixWorld(true);state.phase='Rest pose';return;}
    const pose=state.mode==='external' ? customPose : sample(state.mode==='guard'?0:state.time);
    const body=pose.body || [0,0,0];
    character.updateMatrixWorld(true);
    const hip=rig.pelvis.getWorldPosition(new THREE.Vector3());
    const displacement=V(...body);
    if(frame)displacement.applyQuaternion(frame.getWorldQuaternion(new THREE.Quaternion()));
    hip.add(displacement);rig.pelvis.position.copy(rig.pelvis.parent.worldToLocal(hip));
    character.updateMatrixWorld(true);
    const footOffsets=[pose.leftFoot||[0,0,0],pose.rightFoot||[0,0,0]];
    const footTargets=localFeet.map((p,i)=>toWorld(p.clone().add(V(...footOffsets[i]))));
    arm(rig.leftThigh,rig.leftKnee,rig.leftFoot,footTargets[0],toWorld(V(.16,floor+.45,.9)));
    arm(rig.rightThigh,rig.rightKnee,rig.rightFoot,footTargets[1],toWorld(V(-.16,floor+.45,.9)));
    [rig.leftFoot,rig.rightFoot].forEach((bone,i)=>{
      bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(restFootOrientation[i]));
      character.updateMatrixWorld(true);
    });
    worldRotate(rig.spine,V(0,1,0),pose.twist*.4);
    worldRotate(rig.chest,V(0,1,0),pose.twist*.6);
    worldRotate(rig.head,V(0,1,0),-pose.twist*.7);
    if(pose.roll) worldRotate(rig.spine,V(0,0,1),pose.roll);
    if(pose.lean) worldRotate(rig.chest,V(1,0,0),pose.lean);
    const target=toWorld(pose.hand.clone().add(V(0,floor,0)));
    const left=toWorld((pose.left || V(.17,1.38,.25)).clone().add(V(0,floor,0)));
    arm(rig.rightUpper,rig.rightElbow,rig.rightWrist,target,toWorld(V(-.5,floor+.95,.03)));
    arm(rig.leftUpper,rig.leftElbow,rig.leftWrist,left,toWorld(V(.5,floor+.95,.03)));
    for(const {bone,axis,angle} of curls) bone.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle));
    character.updateMatrixWorld(true);
    state.phase=pose.phase;
    state.footDrift=Math.max(...[rig.leftFoot,rig.rightFoot].map((b,i)=>b.getWorldPosition(new THREE.Vector3()).distanceTo(footTargets[i])));
    state.footTravel=Math.max(...footOffsets.map(v=>Math.hypot(...v)));
    state.feet=[rig.leftFoot,rig.rightFoot].map(b=>b.getWorldPosition(new THREE.Vector3()).toArray());
    state.bodyOffset=[...body];
    const localWrist=rig.rightWrist.getWorldPosition(new THREE.Vector3());
    if(frame) frame.worldToLocal(localWrist);
    state.extension=localWrist.z;
    state.rightWrist=rig.rightWrist.getWorldPosition(new THREE.Vector3()).toArray();
    state.leftWrist=rig.leftWrist.getWorldPosition(new THREE.Vector3()).toArray();
    state.armPoints=[rig.rightUpper,rig.rightElbow,rig.rightWrist].map(b=>b.getWorldPosition(new THREE.Vector3()).toArray());
  }
  apply();
  return {
    state, mapping:MAP,
    pose(pose){customPose={...pose,hand:new THREE.Vector3().fromArray(pose.right),left:new THREE.Vector3().fromArray(pose.left)};Object.assign(state,{mode:'external',playing:false});apply();},
    guard(){Object.assign(state,{mode:'guard',time:0,playing:false});apply();},
    punch(){Object.assign(state,{mode:'punch',time:0,playing:true});apply();},
    toggle(){if(state.mode!=='punch'||state.time>=DURATION)this.punch();else state.playing=!state.playing;},
    seek(time){Object.assign(state,{mode:'punch',time:THREE.MathUtils.clamp(time,0,DURATION),playing:false});apply();},
    rest(){Object.assign(state,{mode:'rest',playing:false,time:0});apply();},
    update(dt){if(state.playing){state.time=Math.min(DURATION,state.time+dt*state.speed);if(state.time>=DURATION)state.playing=false;apply();}},
  };
}
