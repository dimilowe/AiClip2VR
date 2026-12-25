import * as THREE from 'three';

const guardR=[-.16,1.28,.34],guardL=[.17,1.30,.32];
const base={right:guardR,left:guardL,twist:0,lean:0,roll:0,body:[0,-.10,0],leftFoot:[0,0,.12],rightFoot:[0,0,-.12]};
const buildPose=(overrides={})=>{
  const pose={...base,...overrides};
  // A guarding hand follows the torso. Explicit strike/block targets stay fixed.
  for(const [field,guard] of [['right',guardR],['left',guardL]])if(!overrides[field]){
    pose[field]=[guard[0]+pose.body[0],guard[1]+pose.body[1]+.10,guard[2]+pose.body[2]];
  }
  return pose;
};
const key=(t,phase,a={},b={},ease='smooth')=>({t,phase,ease,a:buildPose(a),b:buildPose(b)});
// World-space contact spacing includes the actors' fixed +/-0.75 m origins.
// Foot offsets are explicit planted/airborne keys; pelvis motion is solved with leg IK.
const attack={right:[-.15,1.24,.78],twist:.36,lean:.08,body:[0,-.12,.18],leftFoot:[0,0,.30]};
const block={left:[.15,1.24,.62],twist:-.16,lean:-.07,body:[0,-.14,.08]};
const counter={right:[-.13,1.22,.78],twist:.34,lean:.08,body:[0,-.12,.22],leftFoot:[0,0,.34]};
const parry={left:[.13,1.22,.62],twist:-.20,lean:-.09,body:[0,-.15,.07],leftFoot:[0,0,.30]};
const finalStrike={right:[-.15,1.25,.79],twist:.40,lean:.08,body:[0,-.13,.25],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]};
const finalBlock={left:[.15,1.25,.61],right:[-.10,1.24,.40],twist:-.14,lean:-.10,body:[0,-.16,.10],leftFoot:[0,0,.34]};
const beats=[
  key(0,'Ready'),key(.45,'Read the opponent'),
  key(.78,'Load the first strike',{right:[-.23,1.20,.16],twist:-.28,body:[0,-.18,-.04],leftFoot:[0,.07,.17]}, {left:[.15,1.26,.42],body:[0,-.15,0]}),
  key(1.04,'Step-in punch',attack,block,'strike'),key(1.14,'First block · hold',attack,block),
  key(1.50,'Absorb and reload',{body:[0,-.12,.10],leftFoot:[0,0,.30]}, {right:[-.23,1.20,.14],twist:-.27,body:[0,-.18,.04],leftFoot:[0,.08,.24]}),
  key(1.90,'Counter and parry',parry,counter,'strike'),key(2.00,'Counter · hold',parry,counter),
  key(2.37,'Blue loads high strike',{body:[-.06,-.15,.04],leftFoot:[-.08,.06,.22],rightFoot:[-.10,.07,-.12]}, {right:[-.30,1.42,.30],twist:-.30,body:[0,-.15,.18],leftFoot:[0,0,.34]}),
  key(2.70,'Orange slips the strike',{right:[-.36,1.08,.36],left:[-.12,1.12,.38],body:[-.30,-.29,.02],roll:.12,lean:.12,twist:-.12,leftFoot:[-.22,0,.22],rightFoot:[-.24,0,-.12]}, {right:[-.10,1.43,.78],twist:.32,lean:.07,body:[0,-.12,.22],leftFoot:[0,0,.34]}),
  key(2.82,'Strike passes clear',{right:[-.36,1.08,.36],left:[-.12,1.12,.38],body:[-.30,-.29,.02],roll:.12,lean:.12,leftFoot:[-.22,0,.22],rightFoot:[-.24,0,-.12]}, {right:[-.10,1.43,.78],twist:.32,body:[0,-.12,.22],leftFoot:[0,0,.34]}),
  key(3.22,'Orange springs back',{right:[-.28,1.17,.14],twist:-.32,body:[-.10,-.20,.12],leftFoot:[-.10,.10,.32],rightFoot:[-.12,.07,-.10]}, {body:[0,-.15,.12],leftFoot:[0,0,.34]}),
  key(3.64,'Return strike',finalStrike,finalBlock,'strike'),key(3.77,'Final clash · hold',finalStrike,finalBlock),
  key(4.04,'Blue absorbs the pressure',{body:[0,-.13,.20],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {body:[0,-.19,.06],lean:-.12,leftFoot:[0,0,.34]}),
  key(4.30,'Orange lead-hand jab',{left:[.14,1.22,.73],twist:-.30,lean:.08,body:[0,-.12,.20],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {right:[-.14,1.22,.67],twist:.12,body:[0,-.16,.12],leftFoot:[0,0,.34]},'strike'),
  key(4.38,'Jab · hold',{left:[.14,1.22,.73],twist:-.30,lean:.08,body:[0,-.12,.20],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {right:[-.14,1.22,.67],twist:.12,body:[0,-.16,.12],leftFoot:[0,0,.34]}),
  key(4.60,'Orange rear-hand cross',finalStrike,finalBlock,'strike'),key(4.68,'Cross · hold',finalStrike,finalBlock),
  key(4.98,'Blue pushes back off the lead foot',{body:[0,-.16,.15],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {body:[0,-.18,-.08],lean:-.08,leftFoot:[0,0,.34],rightFoot:[0,.10,-.29]}),
  key(5.12,'Blue shifts the lead foot',{body:[0,-.14,.15],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {body:[0,-.17,-.16],leftFoot:[0,.10,.10],rightFoot:[0,0,-.36]}),
  key(5.25,'Blue breaks range',{body:[0,-.13,.15],leftFoot:[0,0,.39],rightFoot:[0,0,-.03]}, {body:[0,-.14,-.20],leftFoot:[0,0,-.08],rightFoot:[0,0,-.36]}),
  key(5.58,'Orange commits',{right:[-.28,1.15,.25],twist:-.35,body:[0,-.23,.23],leftFoot:[0,.12,.46],rightFoot:[0,.04,0]}, {body:[0,-.21,-.15],leftFoot:[0,0,-.08],rightFoot:[0,0,-.36]}),
  key(5.88,'Driving finish',{right:[-.15,1.20,.92],twist:.46,lean:.11,body:[0,-.15,.37],leftFoot:[0,0,.53],rightFoot:[0,0,.03]}, {left:[.15,1.20,.48],right:[-.10,1.19,.35],twist:-.18,lean:-.14,body:[0,-.20,-.09],leftFoot:[0,0,-.08],rightFoot:[0,0,-.36]},'strike'),
  key(6.02,'Final impact · hold',{right:[-.15,1.20,.92],twist:.46,lean:.11,body:[0,-.15,.37],leftFoot:[0,0,.53],rightFoot:[0,0,.03]}, {left:[.15,1.20,.48],right:[-.10,1.19,.35],twist:-.18,lean:-.14,body:[0,-.20,-.09],leftFoot:[0,0,-.08],rightFoot:[0,0,-.36]}),
  key(6.28,'Blue rides the recoil',{body:[0,-.15,.27],leftFoot:[0,0,.53],rightFoot:[0,0,.03]}, {body:[0,-.21,-.20],lean:-.13,leftFoot:[0,0,-.08],rightFoot:[0,.08,-.40]}),
  key(6.55,'Recover distance',{body:[0,-.15,.20],leftFoot:[0,.07,.44],rightFoot:[0,0,.03]}, {body:[0,-.16,-.26],leftFoot:[0,0,-.08],rightFoot:[0,0,-.44]}),
  key(7.15,'Orange resets footing',{body:[0,-.12,.03],leftFoot:[0,0,.12],rightFoot:[0,.08,-.08]}, {body:[0,-.14,-.10],leftFoot:[0,.09,.04],rightFoot:[0,0,-.44]}),
  key(7.60,'Blue resets footing',{}, {body:[0,-.12,0],leftFoot:[0,0,.12],rightFoot:[0,.08,-.22]}),
  key(8.05,'Settle into guard'),key(8.8,'Reset to guard'),
];
export const impactEvents=[
  {time:1.04,pair:'aRight',power:1}, {time:1.90,pair:'bRight',power:1},
  {time:3.64,pair:'aRight',power:1}, {time:4.30,pair:'aLeft',power:.75},
  {time:4.60,pair:'aRight',power:1}, {time:5.88,pair:'aRight',power:1.4},
];
export const landingTimes=[1.04,1.90,2.70,3.64,5.25,5.88,6.55,7.15,8.05];
function mixPose(a,b,f,phase){const pose={phase};for(const field of ['right','left','body','leftFoot','rightFoot'])pose[field]=a[field].map((v,i)=>THREE.MathUtils.lerp(v,b[field][i],f));for(const field of ['twist','lean','roll'])pose[field]=THREE.MathUtils.lerp(a[field],b[field],f);return pose;}
export function createChoreography(a,b){
  const duration=beats.at(-1).t;
  const state={time:0,duration,playing:false,speed:1,phase:'Ready',mode:'exchange',loop:false,blockGap:0,counterGap:0};
  function apply(){
    let index=beats.findIndex((beat,i)=>i<beats.length-1&&state.time<=beats[i+1].t);if(index<0)index=beats.length-2;
    const first=beats[index],next=beats[index+1];const t=THREE.MathUtils.clamp((state.time-first.t)/(next.t-first.t),0,1),f=next.ease==='strike'?t*t*t:t*t*(3-2*t);
    state.phase=state.time===0?'Ready':state.time===duration?'Reset to guard':next.phase;
    a.pose(mixPose(first.a,next.a,f,state.phase));b.pose(mixPose(first.b,next.b,f,state.phase));
    const point=values=>new THREE.Vector3().fromArray(values);
    state.blockGap=point(a.state.rightWrist).distanceTo(point(b.state.leftWrist));
    state.counterGap=point(b.state.rightWrist).distanceTo(point(a.state.leftWrist));
    state.maxFootDrift=Math.max(a.state.footDrift,b.state.footDrift);
    state.footTravel=Math.max(a.state.footTravel,b.state.footTravel);
    state.dodgeOffset=a.state.bodyOffset[0];
  }
  apply();
  return{state,
    start(){Object.assign(state,{time:0,playing:true,mode:'exchange'});apply();},
    guard(){Object.assign(state,{time:0,playing:false,mode:'exchange'});apply();},
    toggle(){if(state.time>=duration||state.mode!=='exchange')this.start();else state.playing=!state.playing;},
    seek(time){Object.assign(state,{time:THREE.MathUtils.clamp(time,0,duration),playing:false,mode:'exchange'});apply();},
    toggleLoop(){state.loop=!state.loop;return state.loop;},
    rest(){Object.assign(state,{time:0,playing:false,mode:'rest',phase:'Rest pose'});a.rest();b.rest();},
    update(dt){if(state.playing){state.time+=dt*state.speed;if(state.time>=duration){if(state.loop)state.time%=duration;else{state.time=duration;state.playing=false;}}apply();}},
  };
}
