import test from 'node:test';
import assert from 'node:assert/strict';
import {Euler,Quaternion,Vector3} from 'three';
import {alignVRView} from '../vr-viewer/xr-viewpoint.js';
const quaternion=(pitch,yaw,roll=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'));
for(const [name,eye,head] of [
  ['standing ringside',[1.45,2.54,.15],[.2,1.72,-.3]],
  ['seated ringside',[.9,2.1,-.4],[-.1,1.02,.15]],
  ['raised ledge',[4.5,5.17,1.8],[.4,1.6,.3]],
])test(`VR entry preserves the chosen eye position for ${name}`,()=>{
  const eyePosition=new Vector3(...eye),headPosition=new Vector3(...head);
  const desired=quaternion(-.4,-1.2),tracked=quaternion(.12,.65,.08);
  const rig=alignVRView(eyePosition,desired,headPosition,tracked);
  const actual=headPosition.clone().applyQuaternion(rig.quaternion).add(rig.position);
  assert.ok(actual.distanceTo(eyePosition)<1e-10);
  const orientation=new Euler().setFromQuaternion(rig.quaternion.clone().multiply(tracked),'YXZ');
  assert.ok(Math.abs(orientation.y+1.2)<1e-10);
  assert.ok(Math.abs(orientation.x-.12)<1e-10,'Real head pitch is preserved');
  assert.ok(Math.abs(orientation.z-.08)<1e-10,'Real head roll is preserved');
  const moved=headPosition.clone().add(new Vector3(.1,0,0)).applyQuaternion(rig.quaternion).add(rig.position);
  assert.ok(Math.abs(moved.distanceTo(actual)-.1)<1e-10,'Physical head movement stays 1:1');
});

test('VR alignment accepts WebXR DOMPoint-style data without Three.js private fields',()=>{
  const eyePosition=new Vector3(1.45,2.54,.15),eyeQuaternion=quaternion(-.3,-1.2);
  const q=quaternion(.12,.65,.08);
  const headPosition=Object.freeze({x:.2,y:1.72,z:-.3,w:1});
  const headOrientation=Object.freeze({x:q.x,y:q.y,z:q.z,w:q.w});
  const rig=alignVRView(eyePosition,eyeQuaternion,headPosition,headOrientation);
  assert.ok([...rig.position.toArray(),...rig.quaternion.toArray()].every(Number.isFinite),'Camera transform must be finite for native WebXR data');
  const actual=new Vector3(headPosition.x,headPosition.y,headPosition.z).applyQuaternion(rig.quaternion).add(rig.position);
  assert.ok(actual.distanceTo(eyePosition)<1e-10);
});

test('invalid XR tracking data is rejected before it can corrupt the camera',()=>{
  const position={x:0,y:1.6,z:0},rotation={x:0,y:0,z:0,w:1};
  assert.throws(()=>alignVRView(position,rotation,position,{x:NaN,y:0,z:0,w:1}),/Invalid XR orientation/);
  assert.throws(()=>alignVRView(position,rotation,position,{x:0,y:0,z:0,w:0}),/Invalid XR orientation/);
  assert.throws(()=>alignVRView(position,rotation,{x:0,y:Infinity,z:0},rotation),/Invalid XR position/);
});
