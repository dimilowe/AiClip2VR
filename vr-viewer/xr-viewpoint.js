import {Euler,Quaternion,Vector3} from 'three';

function vector(value){
  if(!value || ![value.x,value.y,value.z].every(Number.isFinite))throw new Error('Invalid XR position');
  return new Vector3(value.x,value.y,value.z);
}
function quaternion(value){
  if(!value || ![value.x,value.y,value.z,value.w].every(Number.isFinite))throw new Error('Invalid XR orientation');
  // WebXR returns DOMPointReadOnly, not a THREE.Quaternion. Three's matrix
  // conversion reads private quaternion fields, so explicitly convert first.
  const result=new Quaternion(value.x,value.y,value.z,value.w);
  if(result.lengthSq()<1e-12)throw new Error('Invalid XR orientation');
  return result.normalize();
}

// Match the preview's eye position and horizontal heading to the first tracked
// headset pose. Leave pitch/roll to the user's real head, rather than tilting VR.
export function alignVRView(eyePosition,eyeQuaternion,headPosition,headQuaternion){
  const yaw=value=>new Euler().setFromQuaternion(quaternion(value),'YXZ').y;
  const rotation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw(eyeQuaternion)-yaw(headQuaternion));
  const position=vector(eyePosition).sub(vector(headPosition).applyQuaternion(rotation));
  return {position,quaternion:rotation};
}
