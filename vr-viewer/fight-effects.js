import * as THREE from 'three';
import {impactEvents,landingTimes} from './choreography.js';

// Small world-space accents only: no camera shake, screen overlays or global flashes.
export function createFightEffects(scene,floor){
  const group=new THREE.Group();scene.add(group);
  const ringMaterial=new THREE.MeshBasicMaterial({color:0xffd595,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.88,1,32),ringMaterial);group.add(ring);
  const positions=new Float32Array(12*2*3);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const sparks=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffdfb4,transparent:true,opacity:0,depthWrite:false}));group.add(sparks);
  const dusts=Array.from({length:4},()=>{
    const mesh=new THREE.Mesh(new THREE.RingGeometry(.80,1,24),new THREE.MeshBasicMaterial({color:0xd6c5a4,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
    mesh.rotation.x=-Math.PI/2;scene.add(mesh);return mesh;
  });
  const trailPositions=new Float32Array(8*6*3);
  const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute('position',new THREE.BufferAttribute(trailPositions,3));
  const trail=new THREE.Mesh(trailGeometry,new THREE.MeshBasicMaterial({color:0xffcc8e,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));scene.add(trail);
  const contactPair=(event,a,b)=>event.pair==='bRight'?[b.rightWrist,a.leftWrist]:event.pair==='aLeft'?[a.leftWrist,b.rightWrist]:[a.rightWrist,b.leftWrist];
  let enabled=true;
  const state={enabled:true,impactVisible:false,dustVisible:false,trailVisible:false};
  function update(time,a,b,rest=false){
    group.visible=enabled&&!rest;dusts.forEach(d=>d.visible=enabled&&!rest);
    const event=impactEvents.find(event=>time>=event.time&&time<event.time+.28);
    state.impactVisible=enabled&&!rest&&event!==undefined;
    ring.visible=sparks.visible=state.impactVisible;
    if(event!==undefined){
      const age=(time-event.time)/.28;
      const pair=contactPair(event,a,b);
      const center=new THREE.Vector3().fromArray(pair[0]).add(new THREE.Vector3().fromArray(pair[1])).multiplyScalar(.5);
      group.position.copy(center);ring.rotation.y=.4;ring.scale.setScalar((.09+age*.20)*event.power);ringMaterial.opacity=(1-age)*.65;
      sparks.material.opacity=(1-age)*.75;
      for(let i=0;i<12;i++){
        const angle=i*Math.PI*2/12;
        const size=(.12+age*.38)*event.power;
        const direction=new THREE.Vector3(Math.cos(angle),Math.sin(angle),Math.sin(i*2.4)*.4).normalize();
        direction.clone().multiplyScalar(size*.55).toArray(positions,i*6);
        direction.multiplyScalar(size*(.75+(i%3)*.13)).toArray(positions,i*6+3);
      }
      geometry.attributes.position.needsUpdate=true;geometry.computeBoundingSphere();
    }
    const sweep=impactEvents.find(event=>time>=event.time-.20&&time<event.time+.08);
    state.trailVisible=enabled&&!rest&&sweep!==undefined;trail.visible=state.trailVisible;
    if(sweep){
      const pair=contactPair(sweep,a,b);const end=new THREE.Vector3().fromArray(pair[0]);
      const direction=sweep.pair==='bRight'?-1:1;
      const start=new THREE.Vector3(end.x,floor+1.17,end.z-direction*.38);
      // A narrow spatial ribbon follows the strike; all points derive from clip time.
      const side=new THREE.Vector3(.028,0,0);
      const point=t=>start.clone().lerp(end,t).add(new THREE.Vector3(0,Math.sin(t*Math.PI)*.07,0));
      for(let i=0;i<8;i++){
        const p=point(i/8),q=point((i+1)/8),width=(i+1)/8;
        const a=p.clone().addScaledVector(side,width),b=p.clone().addScaledVector(side,-width),c=q.clone().addScaledVector(side,width),d=q.clone().addScaledVector(side,-width);
        [a,b,c,b,d,c].forEach((v,j)=>v.toArray(trailPositions,(i*6+j)*3));
      }
      trailGeometry.attributes.position.needsUpdate=true;trailGeometry.computeBoundingSphere();
      trail.material.color.set(sweep.pair==='bRight'?0x86dfff:0xffcc8e);
      trail.material.opacity=.32*Math.sin(Math.PI*(time-(sweep.time-.20))/.28);
    }
    const landing=landingTimes.find(t=>time>=t&&time<t+.45);
    state.dustVisible=enabled&&!rest&&landing!==undefined;
    const feet=[...a.feet,...b.feet];
    dusts.forEach((dust,i)=>{
      dust.visible=state.dustVisible&&feet[i][1]<floor+.14;
      if(landing!==undefined){const age=(time-landing)/.45;dust.position.set(feet[i][0],floor+.006,feet[i][2]);dust.scale.setScalar(.10+age*.23);dust.material.opacity=(1-age)*.22;}
    });
  }
  return{state,update,toggle(){enabled=!enabled;state.enabled=enabled;return enabled;}};
}
