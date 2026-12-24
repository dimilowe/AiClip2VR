import * as THREE from 'three';

const guardR=[-.16,1.36,.30], guardL=[.17,1.38,.25];
const key=(t,phase,a={},b={})=>({t,phase,a:{right:guardR,left:guardL,twist:0,lean:0,...a},b:{right:guardR,left:guardL,twist:0,lean:0,...b}});
// Every event uses a shared clock. Contact targets are paired in actor-local
// coordinates; the actors face each other at z = -0.6 and +0.6 metres.
const beats=[
  key(0,'Face off'),
  key(.65,'Read the opponent'),
  key(1.05,'Orange winds up',{right:[-.23,1.29,.12],twist:-.18},{left:[.15,1.34,.40]}),
  key(1.32,'Blue blocks',{right:[-.15,1.31,.61],twist:.22},{left:[.15,1.31,.49],twist:-.08,lean:-.04}),
  key(1.43,'Block contact',{right:[-.15,1.31,.61],twist:.22},{left:[.15,1.31,.49],twist:-.08,lean:-.04}),
  key(1.95,'Disengage',{},{}),
  key(2.30,'Blue loads counter',{}, {right:[-.23,1.29,.12],twist:-.18}),
  key(2.57,'Orange parries',{left:[.13,1.28,.55],twist:-.08,lean:-.05},{right:[-.13,1.28,.55],twist:.22}),
  key(2.68,'Counter contact',{left:[.13,1.28,.55],twist:-.08,lean:-.05},{right:[-.13,1.28,.55],twist:.22}),
  key(3.25,'Recover'),
  key(4.2,'Reset to guard'),
];
function mixPose(a,b,f,phase){return {
  right:a.right.map((v,i)=>THREE.MathUtils.lerp(v,b.right[i],f)),
  left:a.left.map((v,i)=>THREE.MathUtils.lerp(v,b.left[i],f)),
  twist:THREE.MathUtils.lerp(a.twist,b.twist,f),lean:THREE.MathUtils.lerp(a.lean,b.lean,f),phase,
};}
export function createChoreography(a,b) {
  const duration=beats.at(-1).t;
  const state={time:0,duration,playing:false,speed:1,phase:'Face off',mode:'exchange',blockGap:0,counterGap:0};
  function apply(){
    let index=beats.findIndex((beat,i)=>i<beats.length-1&&state.time<=beats[i+1].t);
    if(index<0)index=beats.length-2;
    const first=beats[index],next=beats[index+1];
    const t=THREE.MathUtils.clamp((state.time-first.t)/(next.t-first.t),0,1),f=t*t*(3-2*t);
    state.phase=state.time===0?'Face off':state.time===duration?'Reset to guard':next.phase;
    a.pose(mixPose(first.a,next.a,f,state.phase));b.pose(mixPose(first.b,next.b,f,state.phase));
    const point=values=>new THREE.Vector3().fromArray(values);
    state.blockGap=point(a.state.rightWrist).distanceTo(point(b.state.leftWrist));
    state.counterGap=point(b.state.rightWrist).distanceTo(point(a.state.leftWrist));
    state.maxFootDrift=Math.max(a.state.footDrift,b.state.footDrift);
  }
  apply();
  return {
    state,
    start(){Object.assign(state,{time:0,playing:true,mode:'exchange'});apply();},
    guard(){Object.assign(state,{time:0,playing:false,mode:'exchange'});apply();},
    toggle(){if(state.time>=duration||state.mode!=='exchange')this.start();else state.playing=!state.playing;},
    seek(time){Object.assign(state,{time:THREE.MathUtils.clamp(time,0,duration),playing:false,mode:'exchange'});apply();},
    rest(){Object.assign(state,{time:0,playing:false,mode:'rest',phase:'Rest pose'});a.rest();b.rest();},
    update(dt){if(state.playing){state.time=Math.min(duration,state.time+dt*state.speed);apply();if(state.time>=duration)state.playing=false;}},
  };
}
