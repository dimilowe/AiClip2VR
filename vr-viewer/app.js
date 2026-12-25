import * as THREE from 'three';
import {alignVRView} from './xr-viewpoint.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createFightAnimation} from './fight-animation.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {createFightEffects} from './fight-effects.js';
import {createChoreography} from './choreography.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const status = $('status');
$('toggle-panel').onclick = () => {
  const expanded = document.querySelector('.panel').classList.toggle('expanded');
  $('toggle-panel').setAttribute('aria-expanded', String(expanded));
  $('toggle-panel').textContent = expanded ? 'Hide controls' : 'Scene controls';
};
const diagnostics = window.sceneLab = {ready:false, errors:[]};
try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#333b40');
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  $('viewport').appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Drag to explore the Chunin exam room');
  renderer.domElement.tabIndex = 0;
  const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, .025, 150);
  const rig = new THREE.Group();
  rig.add(camera);
  let pendingVRView=null;
  scene.add(rig);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = .35;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * .96;
  scene.add(new THREE.HemisphereLight(0xe4f2ff, 0x8b7562, 2.4));
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.5);
  sun.position.set(4, 8, 5);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xc6deff, 1);
  fill.position.set(-4, 3, -4);
  scene.add(fill);
  const loader = new GLTFLoader();
  const [roomGLTF, characterGLTF] = await Promise.all([
    loader.loadAsync('/assets/environment/naruto_sala_examen_chunnin.glb'),
    loader.loadAsync('/assets/characters/naruto_rigged.glb'),
  ]);
  const room = new THREE.Group(); room.add(roomGLTF.scene); scene.add(room);
  const character = new THREE.Group(); character.add(characterGLTF.scene); scene.add(character);
  const bounds = object => { object.updateMatrixWorld(true); return new THREE.Box3().setFromObject(object, true); };
  const sourceRoom = bounds(room);
  const sourceCharacter = bounds(character);
  diagnostics.source = {room:sourceRoom.getSize(new THREE.Vector3()).toArray(), character:sourceCharacter.getSize(new THREE.Vector3()).toArray()};
  // A provisional 12-metre width makes this classroom human-scale.
  room.scale.setScalar(12/sourceRoom.getSize(new THREE.Vector3()).x);
  let box = bounds(room), center = box.getCenter(new THREE.Vector3());
  room.position.set(-center.x, -box.min.y, -center.z);
  box = bounds(room);
  character.scale.setScalar(1.7/sourceCharacter.getSize(new THREE.Vector3()).y);
  let cb = bounds(character), cc = cb.getCenter(new THREE.Vector3());
  character.position.set(-cc.x, -cb.min.y, -cc.z);
  let bones = 0;
  character.traverse(node => {if(node.isBone) bones++;});
  const skeleton = new THREE.SkeletonHelper(characterGLTF.scene);
  skeleton.visible = false;
  skeleton.material.depthTest = false;
  skeleton.material.transparent = true;
  scene.add(skeleton);
  // Find the ground below the spawn instead of assuming the room's bounding floor.
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 2.5, 0), new THREE.Vector3(0,-1,0));
  const groundHits = ray.intersectObject(room, true);
  diagnostics.groundHits = groundHits.map(hit => ({y:hit.point.y,name:hit.object.name,normal:hit.face.normal.clone().transformDirection(hit.object.matrixWorld).toArray()}));
  const ground = groundHits.find(hit => hit.face && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > .7);
  if (ground) character.position.y += ground.point.y;
  const feet = bounds(character).min.y;
  const characterHeight=bounds(character).getSize(new THREE.Vector3()).y;
  const opponent=cloneSkeleton(character);
  opponent.traverse(node=>{
    if(node.isMesh) {
      const tint=material=>{const copy=material.clone();copy.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          if(diffuseColor.r > 0.35 && diffuseColor.g > 0.12 && diffuseColor.g < diffuseColor.r * 0.78 && diffuseColor.b < diffuseColor.g * 0.65) {
            diffuseColor.rgb = vec3(diffuseColor.b * 0.5, diffuseColor.r * 0.65, diffuseColor.r * 0.9);
          }`);
      };copy.customProgramCacheKey=()=> 'blue-opponent-v1';return copy;};
      node.material=Array.isArray(node.material)?node.material.map(tint):tint(node.material);
    }
  });
  const stageA=new THREE.Group(),stageB=new THREE.Group();
  stageA.name='Orange fighter';stageB.name='Blue fighter';
  stageA.add(character);stageB.add(opponent);scene.add(stageA,stageB);
  stageA.position.z=-.75;stageA.rotation.y=0;
  stageB.position.z=.75;stageB.rotation.y=Math.PI;
  stageA.updateMatrixWorld(true);stageB.updateMatrixWorld(true);
  const opponentSkeleton=new THREE.SkeletonHelper(opponent);
  opponentSkeleton.visible=false;opponentSkeleton.material.depthTest=false;opponentSkeleton.material.transparent=true;
  scene.add(opponentSkeleton);
  // Stand on the existing side balcony, beneath the ceiling and behind its edge.
  const ledgeProbe=new THREE.Raycaster(new THREE.Vector3(4.5,5.8,1.8),new THREE.Vector3(0,-1,0));
  const ledgeHit=ledgeProbe.intersectObject(room,true).find(hit=>hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y>.7);
  if(!ledgeHit || ledgeHit.point.y<feet+1) throw new Error('Could not locate the spectator ledge');
  const ledgeFloor=ledgeHit.point.y;
  const ledgePosition=new THREE.Vector3(4.5,ledgeFloor,1.8);
  diagnostics.ledge={floor:ledgeFloor,position:ledgePosition.toArray(),surface:ledgeHit.object.name};
  diagnostics.view='ledge';

  function reset() {
    rig.position.set(0,0,0); rig.rotation.set(0,0,0);
    camera.position.copy(ledgePosition).add(new THREE.Vector3(0,1.65,0));
    controls.target.set(0,feet+1.0,0);
    diagnostics.view='ledge';
    controls.update();
  }
  reset();
  $('reset').onclick = reset;
  $('room').onclick = () => {
    camera.position.set(3.2,feet+1.9,2.1);
    controls.target.set(0,feet+1.0,0);
    diagnostics.view='arena';
    controls.update();
  };
  $('ringside').onclick=()=>{
    camera.position.set(1.45,feet+1.55,.15);
    controls.target.set(0,feet+1.15,0);
    diagnostics.view='ringside';controls.update();
  };
  Object.defineProperty(diagnostics,'camera',{enumerable:true,get:()=>({position:camera.position.toArray(),quaternion:camera.quaternion.toArray()})});
  $('skeleton').onclick = () => {
    skeleton.visible = !skeleton.visible;
    opponentSkeleton.visible=skeleton.visible;
    $('skeleton').setAttribute('aria-pressed', String(skeleton.visible));
    $('skeleton').textContent = skeleton.visible ? 'Hide skeleton' : 'Show skeleton';
  };
  for(const id of ['reset','room','ringside','skeleton']) $(id).disabled = false;
  status.textContent = `Two fighters · Orange vs Blue`;
  Object.assign(diagnostics, {bones,characterHeight,fighters:2,roomSize:box.getSize(new THREE.Vector3()).toArray(),feet});
  const fighterA=createFightAnimation(character,feet,stageA);
  const fighterB=createFightAnimation(opponent,feet,stageB);
  const fight=createChoreography(fighterA,fighterB);
  diagnostics.fighterA=fighterA.state;diagnostics.fighterB=fighterB.state;
  const effects=createFightEffects(scene,feet);
  diagnostics.effects=effects.state;
  $('effects').disabled=false;
  $('effects').onclick=()=>{const enabled=effects.toggle();$('effects').setAttribute('aria-pressed',String(enabled));};
  $('loop').disabled=false;
  $('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',String(fight.toggleLoop()));};
  $('timeline').max=String(fight.state.duration);
  diagnostics.animation = fight.state;
  diagnostics.boneMapping = fighterA.mapping;
  let lastPlayback='';
  const syncPlayback = () => {
    const key=`${fight.state.time}:${fight.state.playing}:${fight.state.mode}`;
    if(key===lastPlayback)return;lastPlayback=key;
    $('play').textContent = fight.state.playing ? 'Pause' : 'Play';
    $('timeline').value = String(fight.state.time);
    $('animation-phase').textContent = `${fight.state.phase} · ${fight.state.time.toFixed(2)} / ${fight.state.duration.toFixed(2)} s`;
  };
  $('guard').onclick=()=>{fight.guard();syncPlayback();};
  $('punch').onclick=()=>{fight.start();syncPlayback();};
  $('play').onclick=()=>{fight.toggle();syncPlayback();};
  $('rest').onclick=()=>{fight.rest();syncPlayback();};
  $('timeline').oninput=event=>{fight.seek(Number(event.target.value));syncPlayback();};
  $('speed').onchange=event=>{fight.state.speed=Number(event.target.value);};
  for(const id of ['guard','punch','play','rest','timeline','speed']) $(id).disabled=false;
  syncPlayback();
  diagnostics.ready=true;
  // A controller trigger works inside immersive VR, where the HTML panel is absent.
  for(let i=0;i<2;i++){
    const controller=renderer.xr.getController(i);
    controller.addEventListener('selectstart',()=>{fight.toggle();syncPlayback();});
    rig.add(controller);
  }
  const keys = new Set();
  window.addEventListener('keydown', event => {
    if (event.target.closest('button,a,input,textarea,select')) return;
    if (['KeyW','KeyA','KeyS','KeyD','KeyR'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if(event.code === 'KeyR' && !renderer.xr.isPresenting) reset();
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  const forward = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  let previous = performance.now();
  renderer.setAnimationLoop((now,xrFrame) => {
    const dt = Math.min((now-previous)/1000,.05); previous = now;
    if(pendingVRView&&xrFrame){
      try {
        const referenceSpace=renderer.xr.getReferenceSpace();
        const pose=referenceSpace?xrFrame.getViewerPose(referenceSpace):null;
        if(pose){
          const alignment=alignVRView(pendingVRView.position,pendingVRView.quaternion,pose.transform.position,pose.transform.orientation);
          rig.position.copy(alignment.position);rig.quaternion.copy(alignment.quaternion);
          diagnostics.vrEntry={eyePosition:pendingVRView.position.toArray(),calibrated:true};
          pendingVRView=null;
        }
      } catch(error){
        // Keep rendering with the finite provisional pose instead of blanking VR.
        diagnostics.vrEntry={calibrated:false,error:error.message};
        pendingVRView=null;console.warn('XR alignment fallback:',error.message);
      }
    }
    if (!renderer.xr.isPresenting) {
      camera.getWorldDirection(forward); forward.y=0; forward.normalize();
      right.crossVectors(forward, camera.up).normalize(); move.set(0,0,0);
      if(keys.has('KeyW')) move.add(forward);
      if(keys.has('KeyS')) move.sub(forward);
      if(keys.has('KeyD')) move.add(right);
      if(keys.has('KeyA')) move.sub(right);
      if(move.lengthSq()) {move.normalize().multiplyScalar(dt*2);camera.position.add(move);controls.target.add(move);}
      controls.update();
    }
    fight.update(dt);
    effects.update(fight.state.time,fighterA.state,fighterB.state,fight.state.mode==='rest');
    syncPlayback();
    renderer.render(scene,camera);
    diagnostics.drawCalls = renderer.info.render.calls;
    diagnostics.triangles = renderer.info.render.triangles;
  });
  window.addEventListener('resize', () => {
    camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  });
  const vr = $('enter-vr');
  let session = null;
  const savedPosition = new THREE.Vector3(), savedTarget = new THREE.Vector3(), savedQuaternion=new THREE.Quaternion();
  renderer.xr.addEventListener('sessionend', () => {
    pendingVRView=null;
    session = null; rig.position.set(0,0,0);rig.rotation.set(0,0,0);
    camera.position.copy(savedPosition); controls.target.copy(savedTarget);
    controls.enabled=true;controls.update(); vr.textContent='Enter VR';
  });
  if(!window.isSecureContext) {
    vr.textContent='VR requires HTTPS';
    $('xr-status').textContent='Open this viewer over HTTPS on your headset. Desktop preview remains available.';
  } else if(!navigator.xr || !await navigator.xr.isSessionSupported('immersive-vr').catch(() => false)) {
    vr.textContent='No VR headset detected';
    $('xr-status').textContent='Open this page in a WebXR-capable headset browser over HTTPS to enter VR.';
  } else {
    vr.disabled=false;vr.textContent='Enter VR';
    $('xr-status').textContent='Enter VR keeps your current viewing position and facing direction. Choose Ringside view for a close-up first. A controller trigger pauses or replays.';
    vr.onclick=async()=>{
      if(session) {await session.end();return;}
      try {
        controls.update();
        savedPosition.copy(camera.position);savedTarget.copy(controls.target);savedQuaternion.copy(camera.quaternion);
        const requested=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']});
        session=requested; controls.enabled=false; keys.clear();
        pendingVRView={position:savedPosition.clone(),quaternion:savedQuaternion.clone()};
        const initial=alignVRView(savedPosition,savedQuaternion,{x:0,y:1.65,z:0},{x:0,y:0,z:0,w:1});
        rig.position.copy(initial.position);rig.quaternion.copy(initial.quaternion);
        camera.position.set(0,0,0);camera.rotation.set(0,0,0);
        await renderer.xr.setSession(session);fight.start();vr.textContent='Exit VR';
      } catch(error) {
        if(session) await session.end().catch(()=>{});
        pendingVRView=null;
        session=null;rig.position.set(0,0,0);rig.rotation.set(0,0,0);camera.position.copy(savedPosition);controls.target.copy(savedTarget);controls.enabled=true;controls.update();
        $('xr-status').textContent=`Could not enter VR: ${error.message}`;
      }
    };
  }
} catch(error) {
  diagnostics.errors.push(error.message);
  status.textContent=`Unable to load scene: ${error.message}. Check that both GLB files are in the prototype assets folder.`;
  $('enter-vr').textContent='Scene unavailable';
  console.error(error);
}
