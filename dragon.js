import * as THREE from 'three';

const canvas=document.querySelector('#world');
const loading=document.querySelector('#loading');
const soundButton=document.querySelector('#soundToggle');
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x100d0b,.018);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);
camera.position.set(0,3.25,15.8);camera.lookAt(0,2.45,0);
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

function makeScaleTexture(){
 const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
 g.fillStyle='#777';g.fillRect(0,0,512,512);
 for(let row=-1;row<18;row++)for(let col=-1;col<18;col++){
  const x=col*30+(row%2)*15,y=row*30;
  const r=15;
  const grad=g.createLinearGradient(x-r,y-r,x+r,y+r);
  grad.addColorStop(0,'#b6b6b6');grad.addColorStop(.48,'#777');grad.addColorStop(1,'#333');
  g.fillStyle=grad;g.beginPath();g.moveTo(x-r,y-2);g.quadraticCurveTo(x-r*.75,y-r,x,y-r*.92);g.quadraticCurveTo(x+r*.75,y-r,x+r,y-2);g.quadraticCurveTo(x+r*.72,y+r*.62,x,y+r);g.quadraticCurveTo(x-r*.72,y+r*.62,x-r,y-2);g.fill();
  g.strokeStyle='rgba(230,230,230,.42)';g.lineWidth=1.4;g.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t;
}
const scaleTexture=makeScaleTexture();
const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});

const hide=mat(0x443128),scaleMat=mat(0x87654e),scaleLight=mat(0xb28b6b),bellyMat=mat(0xcbb398),bellyEdge=mat(0x826b56),membraneMat=new THREE.MeshStandardMaterial({color:0x805342,roughness:.9,side:THREE.DoubleSide}),boneMat=mat(0x4a332a),hornMat=mat(0xc0a080),clawMat=mat(0x201b18),goldMat=new THREE.MeshStandardMaterial({color:0xe3a64b,emissive:0x9b3e0a,emissiveIntensity:.6,roughness:.24}),blackMat=mat(0x110d0b,.25);
for(const m of [hide,scaleMat,scaleLight]){m.bumpMap=scaleTexture;m.bumpScale=.055;m.roughness=.76}
const sphereGeo=new THREE.SphereGeometry(1,48,32);
function ell(parent,position,scale,material,rotation=null){const m=new THREE.Mesh(sphereGeo,material);m.position.set(...position);m.scale.set(...scale);if(rotation)m.rotation.set(...rotation);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function bone(parent,a,b,r1,r2,material,radial=10){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),radial),material);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
function tube(parent,points,r,material,segments=28){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,r,8,false),material);mesh.castShadow=true;parent.add(mesh);return mesh}
function plate(parent,x,y,z,sx,sy,sz,material=scaleMat){return ell(parent,[x,y,z],[sx,sy,sz],material,[0,0,0])}
function addSpines(parent,points,size){points.forEach((p,i)=>{const h=size*(1-i/points.length*.45);bone(parent,[p[0],p[1],p[2]],[p[0],p[1]+h,p[2]-.04],h*.42,.003,hornMat,7)})}
function loftZ(parent,stations,material,radial=40){
 const centers=stations.map(s=>new THREE.Vector3(s[0],s[1],0));
 const curve=new THREE.CatmullRomCurve3(centers,false,'catmullrom',.35);
 const rings=stations.length*8,verts=[],uv=[],indices=[];
 for(let j=0;j<=rings;j++){
  const u=j/rings,point=curve.getPoint(u),scaled=u*(stations.length-1),idx=Math.min(stations.length-2,Math.floor(scaled)),f=scaled-idx;
  const a=stations[idx],b=stations[idx+1],rx=THREE.MathUtils.lerp(a[2],b[2],f),ry=THREE.MathUtils.lerp(a[3],b[3],f);
  for(let k=0;k<=radial;k++){const v=k/radial*Math.PI*2;verts.push(Math.cos(v)*rx,point.y+Math.sin(v)*ry,point.x);uv.push(k/radial,u)}
 }
 for(let j=0;j<rings;j++)for(let k=0;k<radial;k++){const a=j*(radial+1)+k,b=a+radial+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

// Torso, breast, shoulders and muscular haunches: one continuous sculpted volume.
const torso=new THREE.Group();dragonRoot.add(torso);
loftZ(torso,[[-1.38,1.88,.12,.16],[-1.08,1.88,.43,.42],[-.68,1.91,.72,.61],[-.18,1.94,.88,.72],[.3,1.94,.82,.68],[.72,1.91,.65,.56],[1.08,1.87,.43,.42],[1.34,1.83,.12,.16]],scaleMat,48);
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
const neckBase=new THREE.Group();neckBase.position.set(0,2.22,.58);neckParent.add(neckBase);neckParent=neckBase;
for(let i=0;i<5;i++){
  const joint=new THREE.Group();joint.position.set(0,i===0?0:.31,.13);neckParent.add(joint);neckJoints.push(joint);
  const neckCore=new THREE.Mesh(new THREE.CylinderGeometry(.29,.39,.52,32,5),scaleMat);
  neckCore.position.set(0,.19,.08);neckCore.rotation.x=-.08;neckCore.castShadow=true;neckCore.receiveShadow=true;joint.add(neckCore);
  ell(joint,[0,.18,.31],[.285,.34,.13],bellyMat,[.1,0,0]);
  for(let k=0;k<4;k++){
   const plate=ell(joint,[0,-.005+k*.125,.425],[.245-k*.012,.047,.035],bellyMat);
   plate.rotation.x=-.08;
  }
  for(let side of [-1,1])for(let k=0;k<4;k++){
   const scute=ell(joint,[side*(.285-k*.018),.035+k*.115,.12],[.07,.055,.09],k%2?scaleMat:scaleLight);
   scute.rotation.z=side*-.22;
  }
  neckParent=joint;
}
const headPivot=new THREE.Group();headPivot.position.set(0,.34,.16);neckParent.add(headPivot);
ell(headPivot,[0,.075,.08],[.46,.32,.48],scaleMat,[.08,0,0]);
ell(headPivot,[0,-.045,.47],[.32,.19,.57],scaleLight,[.08,0,0]);
ell(headPivot,[0,-.145,.78],[.275,.105,.39],hide,[.08,0,0]);
// Pronounced brow ridges and cheek armour give the skull a predatory silhouette.
for(const side of [-1,1]){
 bone(headPivot,[side*.12,.285,.34],[side*.39,.265,.52],.095,.055,scaleMat,12);
 ell(headPivot,[side*.33,-.015,.31],[.14,.16,.25],hide,[0,0,side*.12]);
 // nostril rims and dark recessed nostrils
 ell(headPivot,[side*.17,-.055,.99],[.052,.035,.042],boneMat);
}
const jawPivot=new THREE.Group();jawPivot.position.set(0,-.13,.38);headPivot.add(jawPivot);
ell(jawPivot,[0,-.13,.31],[.29,.12,.47],boneMat,[.12,0,0]);
for(let side of [-1,1]){
  ell(headPivot,[side*.36,.08,.37],[.18,.2,.32],scaleMat);
  // eye socket and slit pupil
  ell(headPivot,[side*.31,.17,.43],[.082,.072,.105],blackMat);
  ell(headPivot,[side*.34,.17,.475],[.05,.052,.06],goldMat);
  ell(headPivot,[side*.35,.17,.525],[.014,.043,.02],blackMat);
  ell(headPivot,[side*.34,.195,.55],[.014,.011,.01],mat(0xffe6b5,.1));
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
  const joint=new THREE.Group();joint.position.set(0,i===0?1.72:0,i===0?-1.02:-.31);tailParent.add(joint);
  const r=.34*(1-i/10);
  const segment=new THREE.Mesh(new THREE.CylinderGeometry(r*.66,r,.48,24,3),i%2?scaleMat:hide);
  segment.rotation.x=Math.PI/2;segment.position.z=-.19;segment.castShadow=true;segment.receiveShadow=true;joint.add(segment);
  ell(joint,[0,0,-.015],[r*.88,r*.88,.09],scaleLight);
  for(let side of [-1,1])bone(joint,[side*r*.5,.05,-.18],[side*r*.7,.17,-.32],r*.23,.002,hornMat,6);
  tail.push(joint);tailParent=joint;
}
const tailTip=new THREE.Mesh(new THREE.ConeGeometry(.13,.58,10),hornMat);tailTip.rotation.x=-Math.PI/2;tailTip.position.z=-.34;tailParent.add(tailTip);

// Wing rigs. Each membrane is a custom 3D mesh attached to a moving shoulder.
const wings=[];
function makeWing(side){
  const pivot=new THREE.Group();pivot.position.set(side*.58,2.42,-.12);torso.add(pivot);pivot.scale.x=side;
  // Anatomical bat wing: curved, subdivided membrane stretched between finger rays.
  const wrist=new THREE.Vector3(.72,.38,0);
  const tips=[new THREE.Vector3(1.35,-.18,-.015),new THREE.Vector3(1.82,-.48,-.02),new THREE.Vector3(2.18,.22,-.025),new THREE.Vector3(2.5,1.92,-.03),new THREE.Vector3(1.35,1.48,-.02)];
  const ribEnds=[wrist,...tips],ribPoints=[];
  for(let r=0;r<ribEnds.length;r++){
   const end=ribEnds[r],mid=wrist.clone().lerp(end,.56);mid.y+=r===3?.12:-.035;
   ribPoints.push(new THREE.QuadraticBezierCurve3(wrist.clone(),mid,end.clone()).getPoints(18));
  }
  const membraneGroup=new THREE.Group();pivot.add(membraneGroup);
  for(let panel=0;panel<tips.length-1;panel++){
   const positions=[],indices=[],uSteps=18,vSteps=8;
   for(let u=0;u<=uSteps;u++){
    const t=u/uSteps;
    for(let v=0;v<=vSteps;v++){
     const across=v/vSteps,a=ribPoints[panel][u],b=ribPoints[panel+1][u],p=a.clone().lerp(b,across);
     p.y-=Math.sin(across*Math.PI)*Math.sin(t*Math.PI*.82)*(.12+.12*t);
     p.z-=.035+Math.sin(across*Math.PI)*.035;
     positions.push(p.x,p.y,p.z);
    }
   }
   for(let u=0;u<uSteps;u++)for(let v=0;v<vSteps;v++){
    const q=u*(vSteps+1)+v,r=q+vSteps+1;indices.push(q,r,q+1,r,r+1,q+1);
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
   const membrane=new THREE.Mesh(geo,membraneMat);membrane.castShadow=true;membrane.receiveShadow=true;membraneGroup.add(membrane);
  }
  // Thick leading spar, wrist joint and tapered finger bones.
  ell(pivot,[.69,.36,.015],[.16,.15,.14],boneMat);
  tube(pivot,[[0,0,0],[.34,.2,0],[.72,.38,0],[1.35,1.48,0],[2.5,1.92,-.03]],.095,scaleLight,32);
  for(let r=1;r<ribEnds.length;r++){
   tube(pivot,ribPoints[r].map(p=>[p.x,p.y,p.z]),r===3?.045:.034,boneMat,24);
   const end=ribEnds[r];ell(pivot,[end.x,end.y,end.z],[.055,.055,.05],hornMat);
  }
  // Curved tension veins add structure to the wing web.
  for(let panel=0;panel<tips.length-1;panel++){
   const a0=ribEnds[panel],b0=ribEnds[panel+1];
   for(let vein=1;vein<=2;vein++){
    const t=vein/3,start=wrist.clone().lerp(a0,t*.72),end=wrist.clone().lerp(b0,t*.72),mid=start.clone().lerp(end,.5);mid.y-=.11;
    tube(pivot,[[start.x,start.y,start.z-.045],[mid.x,mid.y,mid.z-.05],[end.x,end.y,end.z-.045]],.009,boneMat,12);
   }
  }
  wings.push({pivot,side,phase:side>0?0:Math.PI,base:0});
}
makeWing(1);makeWing(-1);
// Back ridges and shoulder spikes.
addSpines(torso,[[-.48,2.43,-.8],[-.3,2.56,-.45],[0,2.62,-.1],[.3,2.56,-.45],[.48,2.43,-.8]],.42);

// Ground contact shadow and subtle firefly motes.
const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.7,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.32,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.055;shadow.scale.set(1.25,.48,1);scene.add(shadow);
const motes=[];
for(let i=0;i<34;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.012,5,5),new THREE.MeshBasicMaterial({color:0xffa05a,transparent:true,opacity:.35}));m.position.set((Math.random()-.5)*14,Math.random()*5,(Math.random()-.5)*8);scene.add(m);motes.push(m)}

// Procedural flame texture: soft tapered plume, translucent edges and hot centre.
const fireCanvas=document.createElement('canvas');fireCanvas.width=128;fireCanvas.height=256;
const fctx=fireCanvas.getContext('2d');
const plume=fctx.createRadialGradient(64,170,3,64,132,112);
plume.addColorStop(0,'rgba(255,255,225,1)');
plume.addColorStop(.16,'rgba(255,226,139,.98)');
plume.addColorStop(.38,'rgba(255,119,28,.86)');
plume.addColorStop(.7,'rgba(205,43,8,.34)');
plume.addColorStop(1,'rgba(90,12,0,0)');
fctx.fillStyle=plume;fctx.beginPath();fctx.moveTo(64,4);fctx.bezierCurveTo(108,62,120,142,90,220);fctx.quadraticCurveTo(64,258,38,220);fctx.bezierCurveTo(8,142,20,62,64,4);fctx.fill();
for(let i=0;i<24;i++){const x=64+(Math.random()-.5)*42,y=28+Math.random()*180;fctx.strokeStyle=`rgba(255,190,80,${Math.random()*.12})`;fctx.lineWidth=1+Math.random()*3;fctx.beginPath();fctx.moveTo(x,y);fctx.quadraticCurveTo(x+(Math.random()-.5)*18,y-18,x+(Math.random()-.5)*10,y-42);fctx.stroke()}
const fireTex=new THREE.CanvasTexture(fireCanvas);
const flameMat=new THREE.SpriteMaterial({map:fireTex,transparent:true,blending:THREE.NormalBlending,depthWrite:false});
const fireParticles=[];
for(let i=0;i<240;i++){const sprite=new THREE.Sprite(flameMat.clone());sprite.visible=false;scene.add(sprite);fireParticles.push({sprite,v:new THREE.Vector3(),life:0,max:1,size:.3,seed:Math.random()*Math.PI*2})}
// Fire is rendered only by emitted particles; no fake cone overlay.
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

function mouthWorld(){headPivot.updateWorldMatrix(true,false);const p=new THREE.Vector3(0,-.16,.88);return headPivot.localToWorld(p)}
function emitFire(){
 const origin=mouthWorld();
 const aim=target.clone().sub(origin);
 // User-requested fixed forward fire direction on the Z axis.
 aim.z=-2;
 aim.y=THREE.MathUtils.clamp(aim.y,-.12,.16);
 if(aim.lengthSq()<1e-5)aim.set(0,0,-2);
 aim.normalize();
 const up=Math.abs(aim.y)>.92?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);
 const right=new THREE.Vector3().crossVectors(aim,up).normalize();
 const binormal=new THREE.Vector3().crossVectors(right,aim).normalize();
 // Layered turbulent jet: dense hot core with a wider, slower outer flame.
 for(let i=0;i<7;i++){
  const p=fireParticles.find(x=>x.life<=0);if(!p)break;
  const outer=i>3,spread=outer?.18:.065;
  p.sprite.visible=true;
  p.sprite.position.copy(origin).addScaledVector(right,(Math.random()-.5)*.075).addScaledVector(binormal,(Math.random()-.5)*.075);
  p.v.copy(aim).multiplyScalar(outer?THREE.MathUtils.randFloat(6.2,8.2):THREE.MathUtils.randFloat(8.5,11.5))
   .addScaledVector(right,(Math.random()-.5)*spread*5)
   .addScaledVector(binormal,(Math.random()-.5)*spread*5);
  p.life=p.max=outer?THREE.MathUtils.randFloat(.28,.46):THREE.MathUtils.randFloat(.22,.36);
  p.size=outer?THREE.MathUtils.randFloat(.34,.54):THREE.MathUtils.randFloat(.19,.32);
  p.seed=Math.random()*Math.PI*2;
 }
 for(let i=0;i<3;i++){
  const p=embers.find(x=>x.life<=0);if(!p)break;
  p.mesh.visible=true;p.mesh.position.copy(origin);
  p.v.copy(aim).multiplyScalar(THREE.MathUtils.randFloat(5,8))
   .addScaledVector(right,(Math.random()-.5)*1.4)
   .addScaledVector(binormal,(Math.random()-.5)*1.4);
  p.life=THREE.MathUtils.randFloat(.55,1.1);
 }
 fireLight.position.copy(origin);fireLight.intensity=THREE.MathUtils.randFloat(12,17);
}
function spring(pos,vel,dest,k,damping,dt){const force=dest.clone().sub(pos).multiplyScalar(k).sub(vel.clone().multiplyScalar(damping));vel.addScaledVector(force,dt);pos.addScaledVector(vel,dt)}
function updateParticles(dt){
 const t=clock.elapsedTime;
 for(const p of fireParticles){
  if(p.life<=0)continue;
  p.life-=dt;
  const age=1-Math.max(0,p.life/p.max);
  const turbulence=Math.sin(t*19+p.seed)*.75+Math.sin(t*31+p.seed*1.7)*.28;
  p.v.x+=turbulence*.42*dt;
  p.v.y+=(.85+age*1.15)*dt;
  p.v.z+=Math.cos(t*17+p.seed)*.18*dt;
  p.v.multiplyScalar(Math.exp(-(1.4+age*1.2)*dt));
  p.sprite.position.addScaledVector(p.v,dt);
  const fade=Math.sin(Math.PI*Math.max(0,Math.min(1,p.life/p.max))*.5);
  p.sprite.scale.set(p.size*(.88+age*1.05),p.size*(1.55+age*2.05),1);
  p.sprite.material.rotation=Math.atan2(p.v.y,p.v.x)-Math.PI/2;
  p.sprite.material.opacity=Math.min(.92,fade*(age<.2?1:.78));
  p.sprite.material.color.setRGB(1,THREE.MathUtils.lerp(.94,.19,age),THREE.MathUtils.lerp(.68,.025,age));
  if(p.life<=0)p.sprite.visible=false;
 }
 for(const p of embers){
  if(p.life<=0)continue;
  p.life-=dt;p.mesh.position.addScaledVector(p.v,dt);
  p.v.y+=1.45*dt;p.v.multiplyScalar(Math.exp(-.62*dt));
  p.mesh.scale.setScalar(Math.max(.008,p.life*.035));
  if(p.life<=0)p.mesh.visible=false;
 }
 fireLight.intensity=Math.max(0,fireLight.intensity-dt*24);
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033),time=clock.elapsedTime;
 // Translational flight: damped spring with mass, acceleration and velocity drag.
 const desired=target.clone().sub(dragonRoot.position);desired.y=0;const distance=desired.length();if(distance>0.001)desired.normalize().multiplyScalar(Math.min(3.1,distance*1.05));else desired.set(0,0,0);
 acceleration.copy(desired).sub(velocity).multiplyScalar(1.5);velocity.addScaledVector(acceleration,dt);velocity.multiplyScalar(Math.exp(-.42*dt));dragonRoot.position.addScaledVector(velocity,dt);
 dragonRoot.position.x=THREE.MathUtils.clamp(dragonRoot.position.x,-3.8,3.8);dragonRoot.position.z=THREE.MathUtils.clamp(dragonRoot.position.z,-2.8,3.2);
 const speed=velocity.length(),face=Math.atan2(target.x-dragonRoot.position.x,target.z-dragonRoot.position.z);
 dragonRoot.rotation.y=THREE.MathUtils.damp(dragonRoot.rotation.y,face,2.1,dt);
 dragonRoot.position.y=0.12+Math.sin(time*1.7)*.045+Math.min(.12,speed*.035);
 torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-velocity.x*.045,.8,dt);
 torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,velocity.z*.035,.8,dt);
 // Spine and neck counter-steer with a damped wave; each joint has its own inertia.
 for(let i=0;i<neckJoints.length;i++){const j=neckJoints[i],w=i/neckJoints.length;j.rotation.x=THREE.MathUtils.damp(j.rotation.x,Math.sin(time*1.5-w*.8)*.035+Math.atan2(target.y-(dragonRoot.position.y+3.2),Math.max(1,distance))*.12,3.2,dt);j.rotation.y=THREE.MathUtils.damp(j.rotation.y,Math.sin(time*1.1-w)*.035,2,dt)}
 headPivot.rotation.y=THREE.MathUtils.damp(headPivot.rotation.y,THREE.MathUtils.clamp((face-dragonRoot.rotation.y)*1.4,-.65,.65),4,dt);
 headPivot.rotation.x=THREE.MathUtils.damp(headPivot.rotation.x,THREE.MathUtils.clamp((target.y-3.2)*.12,-.3,.3),3,dt);
 jawPivot.rotation.x=THREE.MathUtils.damp(jawPivot.rotation.x,pointer.down?.58:0,8,dt);
 // Lift the muzzle slightly during the breath so the flame exits horizontally.
 headPivot.rotation.x=THREE.MathUtils.damp(headPivot.rotation.x,pointer.down?-.12:THREE.MathUtils.clamp((target.y-3.2)*.045,-.12,.12),3.5,dt);
 // Wings use a driven oscillator with spring lag and phase offset, not direct position jumps.
 const flapFrequency=(pointer.down?1.65:1.05)+Math.min(.55,speed*.10);
 for(const w of wings){
  const phase=time*flapFrequency*2*Math.PI+w.phase;
  const flap=Math.sin(phase);
  // Fire-breathing is a braced, powerful wingbeat—not a frozen pose.
  const amplitude=pointer.down?.72:.48;
  const targetAngle=flap*amplitude+(pointer.down?-.04:0);
  w.pivot.rotation.z=THREE.MathUtils.damp(w.pivot.rotation.z,targetAngle, pointer.down?8:5.5,dt);
  w.pivot.rotation.x=THREE.MathUtils.damp(w.pivot.rotation.x,Math.cos(phase)*(pointer.down?.2:.13),4,dt);
  w.pivot.rotation.y=THREE.MathUtils.damp(w.pivot.rotation.y,Math.sin(phase-.45)*(pointer.down?.12:.055),3,dt);
 }
 // Tail joints lag the torso movement with a travelling wave.
 for(let i=0;i<tail.length;i++){const lag=i*.23;tail[i].rotation.y=THREE.MathUtils.damp(tail[i].rotation.y,Math.sin(time*2.1-lag)*(.035+i*.018)-velocity.x*.025*(i+1),3.8,dt);tail[i].rotation.x=THREE.MathUtils.damp(tail[i].rotation.x,Math.cos(time*1.6-lag)*.025,3,dt)}
 // Alternating leg flex gives the hovering beast small corrective tucks.
 for(const leg of legs){const phase=time*2.1+leg.phase;const gait=Math.sin(phase)*Math.min(.18,speed*.07);leg.hip.rotation.x=THREE.MathUtils.damp(leg.hip.rotation.x,(leg.front?-.12:.16)+gait,4,dt);leg.knee.rotation.x=THREE.MathUtils.damp(leg.knee.rotation.x,.18+Math.max(0,Math.sin(phase))*.16,4,dt);leg.foot.rotation.x=THREE.MathUtils.damp(leg.foot.rotation.x,-leg.knee.rotation.x*.5,4,dt)}
 torso.position.y=Math.sin(time*3)*.025;
 dragonRoot.updateMatrixWorld(true);shadow.position.x=dragonRoot.position.x;shadow.position.z=dragonRoot.position.z;shadow.material.opacity=THREE.MathUtils.clamp(.3-speed*.035,.12,.32);
 for(let i=0;i<motes.length;i++){const m=motes[i];m.position.y+=Math.sin(time+i)*.0009;if(m.position.y>5)m.position.y=.2}
 if(pointer.down){
  breath=Math.min(1,breath+dt*4.5);
  fireAccumulator-=dt;
  if(fireAccumulator<=0){emitFire();fireAccumulator=.035}
 }else{breath=Math.max(0,breath-dt*3.2);fireAccumulator=0}
 // Orient the flame from the actual mouth position toward the current pointer target.
 const flameOrigin=mouthWorld();
 const flameDirection=target.clone().sub(flameOrigin);
 // Keep the visible flame rig aligned with the same requested Z=-2 direction.
 flameDirection.z=-2;
 flameDirection.y=THREE.MathUtils.clamp(flameDirection.y,-.12,.16);
 if(flameDirection.lengthSq()<1e-5)flameDirection.set(0,0,-2);
 flameDirection.normalize();
 updateParticles(dt);renderer.render(scene,camera)
}
try{dragonRoot.updateMatrixWorld(true);renderer.render(scene,camera);loading.hidden=true;animate()}catch(error){console.error('DRAGO render failed:',error);loading.hidden=true;const panel=document.querySelector('#error');panel.hidden=false;panel.textContent='DRAGO could not render: '+(error?.message||'unknown error');}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))});
