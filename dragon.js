import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

const canvas=document.querySelector('#world');
const loading=document.querySelector('#loading');
const errorBox=document.querySelector('#error');
const soundButton=document.querySelector('#soundToggle');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x100d0b,.035);
const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.1,100);
camera.position.set(0,4.1,14.8);camera.lookAt(0,2.1,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xb9c7d2,0x21150f,2.0));
const key=new THREE.DirectionalLight(0xffd3a0,3.4);key.position.set(-5,9,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
const rim=new THREE.DirectionalLight(0x8da5bd,2.8);rim.position.set(5,5,-7);scene.add(rim);
const fireLight=new THREE.PointLight(0xff6a1a,0,8,2);scene.add(fireLight);
const floor=new THREE.Mesh(new THREE.CircleGeometry(32,96),new THREE.MeshStandardMaterial({color:0x17120f,roughness:.96,metalness:.04}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);
const groundGlow=new THREE.Mesh(new THREE.CircleGeometry(5,64),new THREE.MeshBasicMaterial({color:0x6b2d13,transparent:true,opacity:.12,depthWrite:false}));
groundGlow.rotation.x=-Math.PI/2;groundGlow.position.y=-.065;groundGlow.scale.set(1.7,1,1);scene.add(groundGlow);

const dragonRoot=new THREE.Group();scene.add(dragonRoot);
let dragon=null,mixer=null,animationClips=[],actions={},currentAction=null,headNode=null,jawNode=null,jawBaseX=0,jawOpen=0;
let modelForward=new THREE.Vector3(0,0,1);
const clock=new THREE.Clock();
const pointer={x:0,y:0,active:false,down:false};
const target=new THREE.Vector3(0,2.1,0);
const velocity=new THREE.Vector3();
const raycaster=new THREE.Raycaster();
const pointerNdc=new THREE.Vector2();
const followPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-2.1);
const fireParticles=[];
const emberParticles=[];
let fireTimer=0,audio=null,noise=null,noiseGain=null;

function createFlameTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const grad=g.createRadialGradient(64,64,2,64,64,62);
  grad.addColorStop(0,'rgba(255,255,225,1)');grad.addColorStop(.18,'rgba(255,222,139,.96)');grad.addColorStop(.42,'rgba(255,117,29,.72)');grad.addColorStop(1,'rgba(150,24,4,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
const flameTexture=createFlameTexture();
const flameMaterial=new THREE.SpriteMaterial({map:flameTexture,color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
const smokeMaterial=new THREE.SpriteMaterial({map:flameTexture,color:0x51433c,transparent:true,opacity:.2,depthWrite:false});
function makeParticle(material){const s=new THREE.Sprite(material.clone());s.visible=false;scene.add(s);return s}
for(let i=0;i<180;i++)fireParticles.push({sprite:makeParticle(flameMaterial),velocity:new THREE.Vector3(),life:0,max:0,scale:0});
for(let i=0;i<65;i++)emberParticles.push({mesh:new THREE.Mesh(new THREE.SphereGeometry(.018,5,5),new THREE.MeshBasicMaterial({color:0xff9a43})),velocity:new THREE.Vector3(),life:0});
emberParticles.forEach(p=>{p.mesh.visible=false;scene.add(p.mesh)});

function setAnimation(name,fade=.35){
  const action=actions[name];if(!action||currentAction===action)return;
  action.reset().play();if(currentAction)currentAction.crossFadeTo(action,fade,false);currentAction=action;
}
function findAnimation(names){
  for(const clip of animationClips){const n=clip.name.toLowerCase();if(names.some(x=>n.includes(x)))return clip.name}
  return null;
}
function startFireSound(){
  if(soundButton.getAttribute('aria-pressed')!=='true')return;
  audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume();
  if(noise)return;
  const buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
  const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=520;
  const gain=audio.createGain();gain.gain.value=.0001;source.connect(filter);filter.connect(gain);gain.connect(audio.destination);source.start();gain.gain.setTargetAtTime(.06,audio.currentTime,.08);noise=source;noiseGain=gain;
}
function stopFireSound(){if(noiseGain&&audio){noiseGain.gain.setTargetAtTime(.0001,audio.currentTime,.08);const old=noise;setTimeout(()=>{try{old.stop()}catch{}},450);noise=null;noiseGain=null}}
soundButton.addEventListener('click',()=>{const on=soundButton.getAttribute('aria-pressed')!=='true';soundButton.setAttribute('aria-pressed',String(on));if(on)audio=audio||new AudioContext();else stopFireSound()});

function updatePointer(e){
  const rect=canvas.getBoundingClientRect();pointerNdc.x=((e.clientX-rect.left)/rect.width)*2-1;pointerNdc.y=-((e.clientY-rect.top)/rect.height)*2+1;
  pointer.active=true;raycaster.setFromCamera(pointerNdc,camera);
  const hit=new THREE.Vector3();if(raycaster.ray.intersectPlane(followPlane,hit)){target.copy(hit);target.x=THREE.MathUtils.clamp(target.x,-5.2,5.2);target.z=THREE.MathUtils.clamp(target.z,-4.2,4.2)}
}
canvas.addEventListener('pointermove',updatePointer);
canvas.addEventListener('pointerdown',e=>{updatePointer(e);pointer.down=true;startFireSound();canvas.setPointerCapture?.(e.pointerId)});
addEventListener('pointerup',()=>{pointer.down=false;stopFireSound()});
canvas.addEventListener('pointerleave',()=>{pointer.active=false;pointer.down=false;stopFireSound()});

function getMouthPosition(){
  dragonRoot.updateMatrixWorld(true);
  if(headNode){const p=new THREE.Vector3();headNode.getWorldPosition(p);const forward=modelForward.clone().applyQuaternion(dragonRoot.quaternion).normalize();return p.add(forward.multiplyScalar(.42)).add(new THREE.Vector3(0,-.08,0))}
  return dragonRoot.localToWorld(new THREE.Vector3(0,2.1,1.5));
}
function breatheFire(){
  if(!dragon)return;
  const origin=getMouthPosition();
  const aim=target.clone().sub(origin).normalize();
  const right=new THREE.Vector3().crossVectors(aim,new THREE.Vector3(0,1,0)).normalize();
  for(let i=0;i<5;i++){
    const p=fireParticles.find(x=>x.life<=0);if(!p)break;
    p.sprite.visible=true;p.sprite.position.copy(origin).addScaledVector(right,(Math.random()-.5)*.16).add(new THREE.Vector3(0,(Math.random()-.5)*.14,0));
    p.velocity.copy(aim).multiplyScalar(THREE.MathUtils.randFloat(4.5,8.5)).add(new THREE.Vector3((Math.random()-.5)*.7,(Math.random()-.5)*.55,(Math.random()-.5)*.7));
    p.life=p.max=THREE.MathUtils.randFloat(.28,.58);p.scale=THREE.MathUtils.randFloat(.24,.48);
  }
  for(let i=0;i<2;i++){const p=emberParticles.find(x=>x.life<=0);if(!p)break;p.mesh.visible=true;p.mesh.position.copy(origin);p.velocity.copy(aim).multiplyScalar(THREE.MathUtils.randFloat(3,7)).add(new THREE.Vector3((Math.random()-.5)*1.2,Math.random()*.8,(Math.random()-.5)*1.2));p.life=THREE.MathUtils.randFloat(.45,1.1)}
  fireLight.position.copy(origin);fireLight.intensity=THREE.MathUtils.randFloat(8,15);
}

const loader=new GLTFLoader();
loader.load('https://vinish-models.pages.dev/dragons/fire-dragon.glb',gltf=>{
  dragon=gltf.scene;\n  animationClips=gltf.animations||[];
  dragon.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;if(o.material){o.material.envMapIntensity=1.15}}});
  const box=new THREE.Box3().setFromObject(dragon);const size=box.getSize(new THREE.Vector3());const center=box.getCenter(new THREE.Vector3());
  const scale=4.9/Math.max(size.x,size.y,size.z);dragon.scale.setScalar(scale);dragon.position.sub(center.multiplyScalar(scale));dragon.position.y+=1.05;
  dragonRoot.add(dragon);dragonRoot.position.set(0,1.55,0);
  dragon.traverse(o=>{if(o.isBone){const n=o.name.toLowerCase();if(!headNode&&n.includes('head'))headNode=o;if(!jawNode&&n.includes('jaw'))jawNode=o}});if(jawNode)jawBaseX=jawNode.rotation.x;
  mixer=new THREE.AnimationMixer(dragon);
  const names={idle:findAnimation(['idle']),fly:findAnimation(['fly']),walk:findAnimation(['walk']),roar:findAnimation(['roar']),attack:findAnimation(['attack'])};
  for(const [key,name] of Object.entries(names)){if(name){const clip=THREE.AnimationClip.findByName(gltf.animations,name);actions[key]=mixer.clipAction(clip)}}
  if(actions.idle)setAnimation('idle',0);else if(actions.fly)setAnimation('fly',0);else if(animationClips.length){actions.default=mixer.clipAction(animationClips[0]);setAnimation('default',0)}
  loading.hidden=true;
},event=>{if(event.total)loading.textContent='LOADING DRAGON '+Math.round(event.loaded/event.total*100)+'%';},err=>{console.error('Dragon model failed to load',err);loading.hidden=true;errorBox.hidden=false;errorBox.textContent='3D dragon could not load. Run this page with VS Code Live Server and check your internet connection.'});

function updateParticles(dt){
  for(const p of fireParticles){if(p.life<=0)continue;p.life-=dt;p.sprite.position.addScaledVector(p.velocity,dt);p.velocity.multiplyScalar(Math.pow(.91,dt*60));const f=Math.max(0,p.life/p.max);const s=p.scale*(.5+f);p.sprite.scale.set(s*1.5,s*1.5,1);p.sprite.material.opacity=f;if(p.life<=0)p.sprite.visible=false}
  for(const p of emberParticles){if(p.life<=0)continue;p.life-=dt;p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y+=1.1*dt;p.mesh.scale.setScalar(Math.max(.01,p.life));if(p.life<=0)p.mesh.visible=false}
  fireLight.intensity=Math.max(0,fireLight.intensity-dt*22);
}
let previousSpeed=0,attackTime=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  if(!dragon){renderer.render(scene,camera);return}
  const toTarget=new THREE.Vector3(target.x-dragonRoot.position.x,0,target.z-dragonRoot.position.z);
  const dist=toTarget.length();
  const desired=toTarget.lengthSq()>.001?toTarget.normalize().multiplyScalar(Math.min(3.2,dist*1.15)):new THREE.Vector3();
  // Inertial spring-damper flight response: acceleration and drag create natural overshoot.
  velocity.addScaledVector(desired.sub(velocity),Math.min(1,dt*1.35));
  dragonRoot.position.addScaledVector(velocity,dt);
  dragonRoot.position.x=THREE.MathUtils.clamp(dragonRoot.position.x,-5.4,5.4);
  dragonRoot.position.z=THREE.MathUtils.clamp(dragonRoot.position.z,-4.2,4.2);
  const speed=velocity.length();
  const faceAngle=Math.atan2(toTarget.x,toTarget.z);
  dragonRoot.rotation.y=THREE.MathUtils.damp(dragonRoot.rotation.y,faceAngle,2.6,dt);
  dragonRoot.position.y=1.55+Math.sin(clock.elapsedTime*1.5)*.09+Math.min(.28,speed*.07);
  dragonRoot.rotation.z=THREE.MathUtils.damp(dragonRoot.rotation.z,-velocity.x*.035,.9,dt);
  dragonRoot.rotation.x=THREE.MathUtils.damp(dragonRoot.rotation.x,velocity.z*.025,.9,dt);
  if(mixer)mixer.update(dt);
  if(pointer.down){
    fireTimer-=dt;
    if(fireTimer<=0){breatheFire();fireTimer=.035;attackTime=.8;if(actions.attack)setAnimation('attack',.18);else if(actions.roar)setAnimation('roar',.18)}
  }else if(attackTime>0){attackTime-=dt;if(attackTime<=0){if(actions.fly&&speed>.35)setAnimation('fly');else if(actions.idle)setAnimation('idle')}}
  else if(speed>.5){if(actions.fly)setAnimation('fly');else if(actions.walk)setAnimation('walk')}
  else if(actions.idle&&currentAction!==actions.idle)setAnimation('idle');
  updateParticles(dt);
  renderer.render(scene,camera);
}
animate();

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
});
if(reducedMotion){velocity.set(0,0,0);pointer.active=false}
