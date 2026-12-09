import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas=document.querySelector('#world'),loading=document.querySelector('#loading'),errorPanel=document.querySelector('#error'),soundButton=document.querySelector('#soundToggle');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x090d10);scene.fog=new THREE.FogExp2(0x090d10,.035);
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,100);camera.position.set(0,2.7,8.4);camera.lookAt(0,1.35,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xb9d6e2,0x172026,2));
const key=new THREE.DirectionalLight(0xffd6b0,3.1);key.position.set(-4,8,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
const rim=new THREE.DirectionalLight(0x4d9aab,2.5);rim.position.set(5,4,-6);scene.add(rim);
const fireLight=new THREE.PointLight(0xff6b22,0,6,2);scene.add(fireLight);
const ground=new THREE.Mesh(new THREE.CircleGeometry(30,96),new THREE.MeshStandardMaterial({color:0x11191c,roughness:.94}));ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=true;scene.add(ground);
const dragonRoot=new THREE.Group();scene.add(dragonRoot);
let mixer=null,headBone=null,modelReady=false;const clock=new THREE.Clock(),wingUniforms=[];
function addProceduralWingMotion(material){
 const uniforms={uWingTime:{value:0},uWingFlap:{value:.2}};wingUniforms.push(uniforms);
 material.onBeforeCompile=shader=>{
  shader.uniforms.uWingTime=uniforms.uWingTime;shader.uniforms.uWingFlap=uniforms.uWingFlap;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uWingTime;\nuniform float uWingFlap;');
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
  // Procedural membrane motion for the existing, unrigged wings.
  float wingSide=sign(position.x);
  float wingMask=smoothstep(0.48,0.66,abs(position.x))*smoothstep(0.48,0.82,position.y)*(1.0-smoothstep(1.78,2.02,position.y));
  vec2 wingPivot=vec2(wingSide*0.42,1.34);
  vec2 wingDelta=transformed.xy-wingPivot;
  float wingAngle=wingSide*(sin(uWingTime*3.15)*uWingFlap);
  float wingCos=cos(wingAngle),wingSin=sin(wingAngle);
  vec2 flapped=vec2(wingDelta.x*wingCos-wingDelta.y*wingSin,wingDelta.x*wingSin+wingDelta.y*wingCos);
  transformed.xy=mix(transformed.xy,wingPivot+flapped,wingMask);
  transformed.z+=sin(uWingTime*4.1+abs(position.x)*5.0)*wingMask*0.035;`);
 };
 material.customProgramCacheKey=()=> 'drago-procedural-wing-motion-v1';material.needsUpdate=true;
}
function fail(message){loading.hidden=true;errorPanel.hidden=false;errorPanel.textContent=message;console.error('DRAGO:',message)}

new GLTFLoader().load('./teal-dragon-warrior.glb',gltf=>{
 const model=gltf.scene;
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh){o.frustumCulled=false;const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{const clone=m.clone();addProceduralWingMotion(clone);if('envMapIntensity'in clone)clone.envMapIntensity=1.15;return clone});o.material=Array.isArray(o.material)?mats:mats[0]}else if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material])){m.needsUpdate=true;if('envMapIntensity'in m)m.envMapIntensity=1.15}}}if(o.isBone&&o.name==='mixamorig:Head')headBone=o});
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),s=3.65/Math.max(size.y,.001);
 model.scale.setScalar(s);model.position.set(-center.x*s,-box.min.y*s,-center.z*s);dragonRoot.add(model);
 if(gltf.animations?.length){mixer=new THREE.AnimationMixer(model);const idle=gltf.animations.find(a=>a.name.toLowerCase().includes('idle'))||gltf.animations[0];mixer.clipAction(idle).reset().setLoop(THREE.LoopRepeat,Infinity).play()}
 modelReady=true;loading.hidden=true;
},e=>{if(e.total)loading.textContent='AWAKENING THE DRAGON '+Math.round(e.loaded/e.total*100)+'%'},()=>fail('Could not load teal-dragon-warrior.glb. The model file must be in the project root.'));

const pointer={ndc:new THREE.Vector2(),down:false,active:false},raycaster=new THREE.Raycaster(),target=new THREE.Vector3(0,1.35,0),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1.35),moveVelocity=new THREE.Vector3(),desired=new THREE.Vector3();
function pointerMove(e){const r=canvas.getBoundingClientRect();pointer.ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));pointer.active=true;raycaster.setFromCamera(pointer.ndc,camera);raycaster.ray.intersectPlane(plane,target);target.x=THREE.MathUtils.clamp(target.x,-3.8,3.8);target.z=THREE.MathUtils.clamp(target.z,-2.8,3.5)}
canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerdown',e=>{pointerMove(e);pointer.down=true;startSound()});addEventListener('pointerup',()=>{pointer.down=false;stopSound()});canvas.addEventListener('pointerleave',()=>{pointer.active=false;pointer.down=false;stopSound()});

function mouthPosition(){if(!headBone)return dragonRoot.localToWorld(new THREE.Vector3(0,2.75,.55));headBone.updateWorldMatrix(true,false);const q=headBone.getWorldQuaternion(new THREE.Quaternion()),p=headBone.getWorldPosition(new THREE.Vector3()),forward=new THREE.Vector3(0,0,1).applyQuaternion(q);return p.addScaledVector(forward,.34).add(new THREE.Vector3(0,-.03,0))}
const fc=document.createElement('canvas');fc.width=128;fc.height=256;const ctx=fc.getContext('2d'),g=ctx.createRadialGradient(64,170,3,64,132,112);
g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.16,'rgba(255,226,140,.98)');g.addColorStop(.4,'rgba(255,115,25,.88)');g.addColorStop(.72,'rgba(205,40,5,.35)');g.addColorStop(1,'rgba(90,10,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(64,4);ctx.bezierCurveTo(108,62,120,142,90,220);ctx.quadraticCurveTo(64,258,38,220);ctx.bezierCurveTo(8,142,20,62,64,4);ctx.fill();
const tex=new THREE.CanvasTexture(fc),particles=[],embers=[];
for(let i=0;i<220;i++){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sprite.visible=false;scene.add(sprite);particles.push({sprite,v:new THREE.Vector3(),life:0,max:1,size:.3,seed:Math.random()*10})}
const emberMat=new THREE.MeshBasicMaterial({color:0xffb45c});
for(let i=0;i<55;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.018,6,6),emberMat);mesh.visible=false;scene.add(mesh);embers.push({mesh,v:new THREE.Vector3(),life:0})}
function emitFire(){const origin=mouthPosition(),dir=target.clone().sub(origin).normalize(),up=Math.abs(dir.y)>.94?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0),right=new THREE.Vector3().crossVectors(dir,up).normalize(),vertical=new THREE.Vector3().crossVectors(right,dir).normalize();
 for(let i=0;i<8;i++){const p=particles.find(x=>x.life<=0);if(!p)break;const outer=i>4;p.sprite.visible=true;p.sprite.position.copy(origin).addScaledVector(right,(Math.random()-.5)*.07).addScaledVector(vertical,(Math.random()-.5)*.07);p.v.copy(dir).multiplyScalar(outer?7:10).addScaledVector(right,(Math.random()-.5)*(outer?1.5:.7)).addScaledVector(vertical,(Math.random()-.5)*(outer?1.5:.7));p.life=p.max=outer?.42:.3;p.size=outer?.43:.27;p.seed=Math.random()*10}
 for(let i=0;i<2;i++){const e=embers.find(x=>x.life<=0);if(!e)break;e.mesh.visible=true;e.mesh.position.copy(origin);e.v.copy(dir).multiplyScalar(6).add(new THREE.Vector3((Math.random()-.5)*1.4,Math.random()*.8,(Math.random()-.5)*1.4));e.life=.8+Math.random()*.4}
 fireLight.position.copy(origin);fireLight.intensity=14}
function updateFire(dt,t){for(const p of particles){if(p.life<=0)continue;p.life-=dt;const age=1-Math.max(0,p.life/p.max);p.v.x+=Math.sin(t*22+p.seed)*.48*dt;p.v.y+=(.7+age)*dt;p.v.z+=Math.cos(t*18+p.seed)*.2*dt;p.v.multiplyScalar(Math.exp(-1.2*dt));p.sprite.position.addScaledVector(p.v,dt);p.sprite.scale.set(p.size*(.9+age),p.size*(1.5+age*2),1);p.sprite.material.rotation=Math.atan2(p.v.y,p.v.x)-Math.PI/2;p.sprite.material.opacity=Math.sin(Math.PI*Math.max(0,p.life/p.max)*.5)*.9;p.sprite.material.color.setRGB(1,THREE.MathUtils.lerp(.95,.16,age),THREE.MathUtils.lerp(.72,.025,age));if(p.life<=0)p.sprite.visible=false}
 for(const e of embers){if(e.life<=0)continue;e.life-=dt;e.mesh.position.addScaledVector(e.v,dt);e.v.y+=1.2*dt;e.v.multiplyScalar(Math.exp(-.7*dt));if(e.life<=0)e.mesh.visible=false}fireLight.intensity=Math.max(0,fireLight.intensity-dt*25)}

let audio=null,noise=null,gain=null;
function startSound(){if(soundButton.getAttribute('aria-pressed')!=='true')return;audio||=new AudioContext();if(audio.state==='suspended')audio.resume();if(noise)return;const b=audio.createBuffer(1,audio.sampleRate,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=audio.createBufferSource();noise.buffer=b;noise.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;gain=audio.createGain();gain.gain.value=.0001;noise.connect(filter);filter.connect(gain);gain.connect(audio.destination);noise.start();gain.gain.setTargetAtTime(.045,audio.currentTime,.1)}
function stopSound(){if(!noise||!audio||!gain)return;gain.gain.setTargetAtTime(.0001,audio.currentTime,.08);const n=noise;noise=null;gain=null;setTimeout(()=>{try{n.stop()}catch{}},350)}
soundButton.addEventListener('click',()=>{const on=soundButton.getAttribute('aria-pressed')!=='true';soundButton.setAttribute('aria-pressed',String(on));if(!on)stopSound()});

let fireTimer=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033),t=clock.elapsedTime;if(mixer)mixer.update(dt);for(const u of wingUniforms){u.uWingTime.value=t;u.uWingFlap.value=pointer.down ? 0.48 : 0.22}
 if(modelReady){desired.copy(target).sub(dragonRoot.position);desired.y=0;desired.multiplyScalar(1.15);if(desired.length()>2.5)desired.setLength(2.5);moveVelocity.lerp(desired,1-Math.exp(-1.8*dt));dragonRoot.position.addScaledVector(moveVelocity,dt);dragonRoot.position.x=THREE.MathUtils.clamp(dragonRoot.position.x,-3.2,3.2);dragonRoot.position.z=THREE.MathUtils.clamp(dragonRoot.position.z,-2.5,2.8);const heading=Math.atan2(target.x-dragonRoot.position.x,target.z-dragonRoot.position.z);dragonRoot.rotation.y=THREE.MathUtils.damp(dragonRoot.rotation.y,heading,2.8,dt);dragonRoot.position.y=.04+Math.sin(t*1.7)*.035}
 if(pointer.down&&modelReady){fireTimer-=dt;if(fireTimer<=0){emitFire();fireTimer=.035}}else fireTimer=0;updateFire(dt,t);renderer.render(scene,camera)}
try{renderer.render(scene,camera);animate()}catch(e){fail('3D renderer error: '+(e?.message||'unknown'))}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});