import * as THREE from 'three';

const canvas=document.querySelector('#world');
const loading=document.querySelector('#loading');
const soundButton=document.querySelector('#soundToggle');
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x100d0b,.027);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);
camera.position.set(0,3.5,14.8);camera.lookAt(0,2.05,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xc2cbd3,0x24160f,2.0));
const key=new THREE.DirectionalLight(0xffd5ad,3.2);key.position.set(-5,9,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
const rim=new THREE.DirectionalLight(0x91a8c1,2.4);rim.position.set(5,5,-7);scene.add(rim);
const fireLight=new THREE.PointLight(0xff6a1a,0,7,2);scene.add(fireLight);
const floor=new THREE.Mesh(new THREE.CircleGeometry(35,96),new THREE.MeshStandardMaterial({color:0x17120f,roughness:.96}));floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);
const dragonRoot=new THREE.Group();scene.add(dragonRoot);

const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const hide=mat(0x443128),scaleMat=mat(0x87654e),scaleLight=mat(0xb28b6b),bellyMat=mat(0xcbb398),bellyEdge=mat(0x826b56),membraneMat=new THREE.MeshStandardMaterial({color:0x805342,roughness:.9,side:THREE.DoubleSide}),boneMat=mat(0x4a332a),hornMat=mat(0xc0a080),clawMat=mat(0x201b18),goldMat=new THREE.MeshStandardMaterial({color:0xe3a64b,emissive:0x9b3e0a,emissiveIntensity:.6,roughness:.24}),blackMat=mat(0x110d0b,.25);
const sphereGeo=new THREE.SphereGeometry(1,24,16);
function ell(parent,position,scale,material,rotation=null){const m=new THREE.Mesh(sphereGeo,material);m.position.set(...position);m.scale.set(...scale);if(rotation)m.rotation.set(...rotation);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function bone(parent,a,b,r1,r2,material,radial=10){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),radial),material);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
function tube(parent,points,r,material,segments=28){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,r,8,false),material);mesh.castShadow=true;parent.add(mesh);return mesh}
function plate(parent,x,y,z,sx,sy,sz,material=scaleMat){return ell(parent,[x,y,z],[sx,sy,sz],material,[0,0,0])}
function addSpines(parent,points,size){points.forEach((p,i)=>{const h=size*(1-i/points.length*.45);bone(parent,[p[0],p[1],p[2]],[p[0],p[1]+h,p[2]-.04],h*.42,.003,hornMat,7)})}

// Torso, breast, shoulders and muscular haunches.
const torso=new THREE.Group();dragonRoot.add(torso);
ell(torso,[0,1.9,0],[.88,.73,1.32],hide,[.08,0,0]);
ell(torso,[0,1.86,.1],[.73,.59,1.12],scaleMat);
ell(torso,[0,1.47,.47],[.55,.48,.84],bellyMat,[.18,0,0]);
for(let i=0;i<8;i++){const z=-.12+i*.17;const width=.49*Math.sqrt(Math.max(.2,1-Math.pow((z-.48)/.9,2)));const p=ell(torso,[0,1.25+i*.065,z],[width,.075,.115],bellyMat);p.rotation.x=-.12}
for(let side of [-1,1]){
  ell(torso,[side*.69,1.85,-.47],[.43,.54,.62],scaleMat,[0,0,side*.2]);
  ell(torso,[side*.48,2.25,.55],[.38,.48,.55],scaleMat,[0,0,side*.18]);
  // overlapping armor scales over shoulders and flanks
  for(let row=0;row<7;row++)for(let col=0;col<5;col++){
    const x=side*(.28+col*.105),y=1.63+row*.145,z=-.65+col*.2+row*.018;
    const s=.075+(row%2)*.008;const q=ell(torso,[x,y,z],[s,s*.68,s*.55],(row+col)%3?scaleMat:scaleLight,[0,0,side*.2]);
  }
}
// Long plated neck built from overlapping articulated segments.
const neckJoints=[];
let neckParent=torso;
for(let i=0;i<5;i++){
  const joint=new THREE.Group();joint.position.set(0,2.25+i*.34,.62+i*.14);neckParent.add(joint);neckJoints.push(joint);
  ell(joint,[0,.19,.08],[.39,.46,.42],scaleMat,[.15,0,0]);
  ell(joint,[0,.14,.29],[.29,.39,.16],bellyMat,[.1,0,0]);
  for(let k=0;k<3;k++)ell(joint,[0,-.02+k*.15,.415],[.25-k*.018,.045,.035],bellyMat);
  for(let side of [-1,1])for(let k=0;k<3;k++)ell(joint,[side*(.29-k*.025),.1+k*.14,.12],[.09,.08,.12],scaleLight);
  neckParent=joint;
}
const headPivot=new THREE.Group();headPivot.position.set(0,.36,.18);neckParent.add(headPivot);
ell(headPivot,[0,.08,.12],[.48,.37,.56],scaleMat,[.1,0,0]);
ell(headPivot,[0,-.04,.51],[.34,.23,.55],scaleLight,[.1,0,0]);
ell(headPivot,[0,-.17,.79],[.29,.13,.42],hide,[.12,0,0]);
const jawPivot=new THREE.Group();jawPivot.position.set(0,-.13,.38);headPivot.add(jawPivot);
ell(jawPivot,[0,-.13,.31],[.29,.12,.47],boneMat,[.12,0,0]);
for(let side of [-1,1]){
  ell(headPivot,[side*.36,.08,.37],[.18,.2,.32],scaleMat);
  // eye socket and slit pupil
  ell(headPivot,[side*.31,.19,.43],[.105,.095,.13],blackMat);
  ell(headPivot,[side*.34,.19,.48],[.063,.064,.075],goldMat);
  ell(headPivot,[side*.35,.19,.535],[.018,.054,.025],blackMat);
  ell(headPivot,[side*.34,.22,.56],[.018,.014,.012],mat(0xffe6b5,.1));
  // horns swept backwards
  bone(headPivot,[side*.22,.31,-.02],[side*.34,.58,-.32],.13,.075,hornMat);
  bone(headPivot,[side*.34,.58,-.32],[side*.42,.75,-.62],.075,.002,hornMat);
  // cheek spurs and nostrils
  bone(headPivot,[side*.36,-.01,.18],[side*.55,.11,-.04],.09,.003,hornMat);
  ell(headPivot,[side*.17,.08,.88],[.045,.025,.035],blackMat);
}
for(let i=0;i<7;i++){const x=(i-3)*.105;bone(headPivot,[x,.36,-.08],[x*1.2,.57-i*.018,-.31],.065,.002,hornMat)}
// Four jointed legs with articulated feet and talons.
const legs=[];
for(const side of [-1,1])for(const front of [false,true]){
  const hip=new THREE.Group();hip.position.set(side*(front?.52:.62),front?1.82:1.58,front?.58:-.75);torso.add(hip);
  ell(hip,[0,-.22,0],[front?.29:.38,front?.48:.55,front?.32:.39],scaleMat);
  const knee=new THREE.Group();knee.position.set(0,-.53,front?.04:-.06);hip.add(knee);
  bone(knee,[0,.05,0],[side*.02,-.43,.12],.19,.12,hide);
  ell(knee,[0,-.44,.14],[.18,.16,.22],scaleMat);
  const foot=new THREE.Group();foot.position.set(0,-.48,.2);knee.add(foot);
  ell(foot,[0,-.02,.16],[.22,.13,.34],scaleMat);
  for(let toe=0;toe<3;toe++){const tx=(toe-1)*.14;bone(foot,[tx,-.04,.26],[tx*1.25,-.07,.51],.075,.045,scaleLight);bone(foot,[tx*1.25,-.07,.51],[tx*1.35,-.12,.62],.047,.002,clawMat)}
  legs.push({hip,knee,foot,side,front,phase:(front?0:Math.PI)+(side>0?Math.PI:0)});
}
// Flexible tail chain: each segment is independently spring driven.
const tail=[];
let tailParent=torso;
for(let i=0;i<9;i++){
  const joint=new THREE.Group();joint.position.set(0,-.02,-1.05-i*.24);tailParent.add(joint);
  const r=.28*(1-i/10);ell(joint,[0,0,-.16],[r,r*.9,.36],i%2?scaleMat:hide);
  for(let side of [-1,1])bone(joint,[side*r*.5,.05,-.18],[side*r*.7,.17,-.32],r*.23,.002,hornMat,6);
  tail.push(joint);tailParent=joint;
}
const tailTip=new THREE.Mesh(new THREE.ConeGeometry(.12,.5,8),hornMat);tailTip.rotation.x=-Math.PI/2;tailTip.position.z=-.31;tailParent.add(tailTip);

// Wing rigs. Each membrane is a custom 3D mesh attached to a moving shoulder.
const wings=[];
function makeWing(side){
  const pivot=new THREE.Group();pivot.position.set(side*.56,2.45,-.2);torso.add(pivot);pivot.scale.x=side;
  const root=new THREE.Vector3(0,0,0),wrist=new THREE.Vector3(1.05,.18,-.72),tip=new THREE.Vector3(1.25,.1,-2.28),outer=new THREE.Vector3(2.12,-.04,-1.85),rear=new THREE.Vector3(1.82,-.12,-.72),lower=new THREE.Vector3(.78,-.1,.12);
  // Membrane is shaped with a smooth, scalloped trailing edge.
  const verts=[root,wrist,tip,outer,rear,lower,new THREE.Vector3(.58,-.12,-.3),new THREE.Vector3(.95,-.08,-1.02),new THREE.Vector3(1.4,-.12,-1.25),new THREE.Vector3(1.25,-.1,-.55)];
  const indices=[0,1,7,0,7,6,1,2,8,1,8,7,2,3,8,3,4,8,4,5,9,4,9,8,5,6,9,6,7,9,7,8,9];
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts.flatMap(v=>[v.x,v.y,v.z]),3));geo.setIndex(indices);geo.computeVertexNormals();
  const membrane=new THREE.Mesh(geo,membraneMat);membrane.castShadow=true;membrane.receiveShadow=true;pivot.add(membrane);
  bone(pivot,[0,0,0],[1.05,.18,-.72],.105,.075,scaleLight);
  bone(pivot,[1.05,.18,-.72],[1.25,.1,-2.28],.075,.012,hornMat);
  bone(pivot,[0,0,0],[2.12,-.04,-1.85],.09,.008,scaleLight);
  bone(pivot,[0,0,0],[1.82,-.12,-.72],.075,.008,scaleLight);
  for(let i=0;i<5;i++){const end=[1.05+i*.22,.06,-.7-i*.28];bone(pivot,[0,0,0],end,.025,.008,boneMat,7)}
  wings.push({pivot,side,phase:side>0?0:Math.PI,membrane,base:0});
}
makeWing(1);makeWing(-1);
// Back ridges and shoulder spikes.
addSpines(torso,[[-.48,2.43,-.8],[-.3,2.56,-.45],[0,2.62,-.1],[.3,2.56,-.45],[.48,2.43,-.8]],.42);

// Ground contact shadow and subtle firefly motes.
const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.7,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.32,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.055;shadow.scale.set(1.25,.48,1);scene.add(shadow);
const motes=[];
for(let i=0;i<34;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.012,5,5),new THREE.MeshBasicMaterial({color:0xffa05a,transparent:true,opacity:.35}));m.position.set((Math.random()-.5)*14,Math.random()*5,(Math.random()-.5)*8);scene.add(m);motes.push(m)}

// Fire particles are generated locally: no model or texture download.
const fireCanvas=document.createElement('canvas');fireCanvas.width=fireCanvas.height=128;const fctx=fireCanvas.getContext('2d');const grad=fctx.createRadialGradient(64,64,1,64,64,63);grad.addColorStop(0,'rgba(255,255,235,1)');grad.addColorStop(.18,'rgba(255,222,125,.98)');grad.addColorStop(.48,'rgba(255,100,20,.75)');grad.addColorStop(1,'rgba(120,18,0,0)');fctx.fillStyle=grad;fctx.fillRect(0,0,128,128);
const fireTex=new THREE.CanvasTexture(fireCanvas);
const flameMat=new THREE.SpriteMaterial({map:fireTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
const fireParticles=[];
for(let i=0;i<220;i++){const sprite=new THREE.Sprite(flameMat.clone());sprite.visible=false;scene.add(sprite);fireParticles.push({sprite,v:new THREE.Vector3(),life:0,max:1,size:.3})}
const emberMat=new THREE.MeshBasicMaterial({color:0xffa34d});
const embers=[];
for(let i=0;i<70;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.018,5,5),emberMat);mesh.visible=false;scene.add(mesh);embers.push({mesh,v:new THREE.Vector3(),life:0})}
const pointer={ndc:new THREE.Vector2(),down:false,active:false};
const raycaster=new THREE.Raycaster(),target=new THREE.Vector3(0,2,3),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-2);
const velocity=new THREE.Vector3(),acceleration=new THREE.Vector3(),clock=new THREE.Clock();
let fireAccumulator=0,breath=0,fireAudio=null,noise=null,noiseGain=null;
function startSound(){if(soundButton.getAttribute('aria-pressed')!=='true')return;fireAudio=fireAudio||new AudioContext();if(fireAudio.state==='suspended')fireAudio.resume();if(noise)return;const buffer=fireAudio.createBuffer(1,fireAudio.sampleRate,fireAudio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const src=fireAudio.createBufferSource();src.buffer=buffer;src.loop=true;const filter=fireAudio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=480;noiseGain=fireAudio.createGain();noiseGain.gain.value=.0001;src.connect(filter);filter.connect(noiseGain);noiseGain.connect(fireAudio.destination);src.start();noiseGain.gain.setTargetAtTime(.045,fireAudio.currentTime,.12);noise=src}
function stopSound(){if(noiseGain&&fireAudio){noiseGain.gain.setTargetAtTime(.0001,fireAudio.currentTime,.08);const n=noise;setTimeout(()=>{try{n.stop()}catch{}},400);noise=null;noiseGain=null}}
soundButton.addEventListener('click',()=>{const on=soundButton.getAttribute('aria-pressed')!=='true';soundButton.setAttribute('aria-pressed',String(on));if(!on)stopSound()});
function pointerMove(e){const r=canvas.getBoundingClientRect();pointer.ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));pointer.active=true;raycaster.setFromCamera(pointer.ndc,camera);const p=new THREE.Vector3();if(raycaster.ray.intersectPlane(plane,p)){target.set(THREE.MathUtils.clamp(p.x,-4.7,4.7),2,THREE.MathUtils.clamp(p.z,-3.5,4.5))}}
canvas.addEventListener('pointermove',pointerMove);
canvas.addEventListener('pointerdown',e=>{pointerMove(e);pointer.down=true;startSound();canvas.setPointerCapture?.(e.pointerId)});
addEventListener('pointerup',()=>{pointer.down=false;stopSound()});
canvas.addEventListener('pointerleave',()=>{pointer.active=false;pointer.down=false;stopSound()});

function mouthWorld(){headPivot.updateWorldMatrix(true,false);const p=new THREE.Vector3(0,-.04,1.12);return headPivot.localToWorld(p)}
function emitFire(){
 const origin=mouthWorld(),aim=target.clone().sub(origin).normalize(),right=new THREE.Vector3().crossVectors(aim,new THREE.Vector3(0,1,0)).normalize();
 for(let i=0;i<6;i++){const p=fireParticles.find(x=>x.life<=0);if(!p)break;p.sprite.visible=true;p.sprite.position.copy(origin).addScaledVector(right,(Math.random()-.5)*.13).add(new THREE.Vector3(0,(Math.random()-.5)*.12,0));p.v.copy(aim).multiplyScalar(THREE.MathUtils.randFloat(5,9)).add(new THREE.Vector3((Math.random()-.5)*.6,(Math.random()-.5)*.4,(Math.random()-.5)*.6));p.life=p.max=THREE.MathUtils.randFloat(.28,.55);p.size=THREE.MathUtils.randFloat(.2,.43)}
 for(let i=0;i<2;i++){const p=embers.find(x=>x.life<=0);if(!p)break;p.mesh.visible=true;p.mesh.position.copy(origin);p.v.copy(aim).multiplyScalar(THREE.MathUtils.randFloat(3,7)).add(new THREE.Vector3((Math.random()-.5)*1.1,Math.random()*.7,(Math.random()-.5)*1.1));p.life=THREE.MathUtils.randFloat(.45,1)}
 fireLight.position.copy(origin);fireLight.intensity=THREE.MathUtils.randFloat(8,14)
}
function spring(pos,vel,dest,k,damping,dt){const force=dest.clone().sub(pos).multiplyScalar(k).sub(vel.clone().multiplyScalar(damping));vel.addScaledVector(force,dt);pos.addScaledVector(vel,dt)}
function updateParticles(dt){
 for(const p of fireParticles){if(p.life<=0)continue;p.life-=dt;p.sprite.position.addScaledVector(p.v,dt);p.v.multiplyScalar(Math.pow(.94,dt*60));const f=Math.max(0,p.life/p.max);p.sprite.scale.setScalar(p.size*(.55+f));p.sprite.material.opacity=f;if(p.life<=0)p.sprite.visible=false}
 for(const p of embers){if(p.life<=0)continue;p.life-=dt;p.mesh.position.addScaledVector(p.v,dt);p.v.y+=1.2*dt;p.mesh.scale.setScalar(Math.max(.01,p.life));if(p.life<=0)p.mesh.visible=false}
 fireLight.intensity=Math.max(0,fireLight.intensity-dt*24)
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033),time=clock.elapsedTime;
 // Translational flight: damped spring with mass, acceleration and velocity drag.
 const desired=target.clone().sub(dragonRoot.position);desired.y=0;const distance=desired.length();if(distance>0.001)desired.normalize().multiplyScalar(Math.min(3.1,distance*1.05));else desired.set(0,0,0);
 acceleration.copy(desired).sub(velocity).multiplyScalar(1.5);velocity.addScaledVector(acceleration,dt);velocity.multiplyScalar(Math.exp(-.42*dt));dragonRoot.position.addScaledVector(velocity,dt);
 dragonRoot.position.x=THREE.MathUtils.clamp(dragonRoot.position.x,-4.5,4.5);dragonRoot.position.z=THREE.MathUtils.clamp(dragonRoot.position.z,-3.2,3.8);
 const speed=velocity.length(),face=Math.atan2(target.x-dragonRoot.position.x,target.z-dragonRoot.position.z);
 dragonRoot.rotation.y=THREE.MathUtils.damp(dragonRoot.rotation.y,face,2.1,dt);
 dragonRoot.position.y=1.35+Math.sin(time*1.7)*.09+Math.min(.22,speed*.06);
 torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-velocity.x*.045,.8,dt);
 torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,velocity.z*.035,.8,dt);
 // Spine and neck counter-steer with a damped wave; each joint has its own inertia.
 for(let i=0;i<neckJoints.length;i++){const j=neckJoints[i],w=i/neckJoints.length;j.rotation.x=THREE.MathUtils.damp(j.rotation.x,Math.sin(time*1.5-w*.8)*.035+Math.atan2(target.y-(dragonRoot.position.y+2.8),Math.max(1,distance))*.12,3.2,dt);j.rotation.y=THREE.MathUtils.damp(j.rotation.y,Math.sin(time*1.1-w)*.035,2,dt)}
 headPivot.rotation.y=THREE.MathUtils.damp(headPivot.rotation.y,THREE.MathUtils.clamp((face-dragonRoot.rotation.y)*1.4,-.65,.65),4,dt);
 headPivot.rotation.x=THREE.MathUtils.damp(headPivot.rotation.x,THREE.MathUtils.clamp((target.y-2.2)*.16,-.3,.3),3,dt);
 jawPivot.rotation.x=THREE.MathUtils.damp(jawPivot.rotation.x,pointer.down?.42:0,8,dt);
 // Wings use a driven oscillator with spring lag and phase offset, not direct position jumps.
 const flapFrequency=1.7+Math.min(1,speed*.18);for(const w of wings){const flap=Math.sin(time*flapFrequency*2*Math.PI+w.phase);const targetAngle=pointer.down?-.12:flap*.62;w.pivot.rotation.z=THREE.MathUtils.damp(w.pivot.rotation.z,targetAngle,5.5,dt);w.pivot.rotation.x=THREE.MathUtils.damp(w.pivot.rotation.x,Math.cos(time*flapFrequency*2*Math.PI+w.phase)*.13,3,dt)}
 // Tail joints lag the torso movement with a travelling wave.
 for(let i=0;i<tail.length;i++){const lag=i*.23;tail[i].rotation.y=THREE.MathUtils.damp(tail[i].rotation.y,Math.sin(time*2.1-lag)*(.035+i*.018)-velocity.x*.025*(i+1),3.8,dt);tail[i].rotation.x=THREE.MathUtils.damp(tail[i].rotation.x,Math.cos(time*1.6-lag)*.025,3,dt)}
 // Alternating leg flex gives the hovering beast small corrective tucks.
 for(const leg of legs){const phase=time*2.1+leg.phase;const gait=Math.sin(phase)*Math.min(.18,speed*.07);leg.hip.rotation.x=THREE.MathUtils.damp(leg.hip.rotation.x,(leg.front?-.12:.16)+gait,4,dt);leg.knee.rotation.x=THREE.MathUtils.damp(leg.knee.rotation.x,.18+Math.max(0,Math.sin(phase))*.16,4,dt);leg.foot.rotation.x=THREE.MathUtils.damp(leg.foot.rotation.x,-leg.knee.rotation.x*.5,4,dt)}
 torso.position.y=Math.sin(time*3)*.025;
 dragonRoot.updateMatrixWorld(true);shadow.position.x=dragonRoot.position.x;shadow.position.z=dragonRoot.position.z;shadow.material.opacity=THREE.MathUtils.clamp(.3-speed*.035,.12,.32);
 for(let i=0;i<motes.length;i++){const m=motes[i];m.position.y+=Math.sin(time+i)*.0009;if(m.position.y>5)m.position.y=.2}
 if(pointer.down){breath=Math.min(1,breath+dt*2.8);fireAccumulator-=dt;if(fireAccumulator<=0){emitFire();fireAccumulator=.026}}else{breath=Math.max(0,breath-dt*2);fireAccumulator=0}
 updateParticles(dt);renderer.render(scene,camera)
}
loading.hidden=true;animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});
