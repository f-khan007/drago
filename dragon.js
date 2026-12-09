(() => {
  const canvas = document.querySelector('#world'), ctx = canvas.getContext('2d');
  const soundButton = document.querySelector('#soundToggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W=0,H=0,D=1,last=0,t=0,audio=null,fireHeld=false,fireCooldown=0;
  const pointer={x:innerWidth*.72,y:innerHeight*.52,inside:false};
  const beast={x:innerWidth*.55,y:innerHeight*.55,vx:0,vy:0,heading:0,head:0,headV:0,wing:0,wingV:0,jaw:0,jawV:0,blink:0};
  const flames=[],embers=[];
  const rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  function resize(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*D;canvas.height=H*D;ctx.setTransform(D,0,0,D,0,0)}
  addEventListener('resize',resize);resize();
  function move(e){const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;pointer.inside=true}
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerdown',e=>{move(e);fireHeld=true;canvas.setPointerCapture?.(e.pointerId);startSound()});
  addEventListener('pointerup',()=>{fireHeld=false;stopSound()});
  canvas.addEventListener('pointerleave',()=>{pointer.inside=false;fireHeld=false;stopSound()});
  function soundOn(){return soundButton.getAttribute('aria-pressed')==='true'}
  soundButton.addEventListener('click',()=>{const on=!soundOn();soundButton.setAttribute('aria-pressed',String(on));if(on&&window.AudioContext)audio=audio||new AudioContext();if(!on)stopSound()});
  let noiseNode=null,noiseGain=null;
  function startSound(){if(!soundOn()||!window.AudioContext)return;audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume();if(noiseNode)return;const n=audio.createBufferSource(),buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;n.buffer=buffer;n.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=430;const g=audio.createGain();g.gain.value=.0001;n.connect(filter);filter.connect(g);g.connect(audio.destination);n.start();g.gain.setTargetAtTime(.055,audio.currentTime,.12);noiseNode=n;noiseGain=g}
  function stopSound(){if(noiseGain&&audio){noiseGain.gain.setTargetAtTime(.0001,audio.currentTime,.08);const n=noiseNode;setTimeout(()=>{try{n.stop()}catch{}},450);noiseNode=null;noiseGain=null}}
  function emitFire(){const dx=pointer.x-beast.x,dy=pointer.y-beast.y;const a=Math.atan2(dy,dx);const sx=beast.x+Math.cos(a)*82,sy=beast.y+Math.sin(a)*82-12;for(let i=0;i<5;i++){const ang=a+rand(-.12,.12),speed=rand(7,13);flames.push({x:sx,y:sy,vx:Math.cos(ang)*speed+beast.vx*.08,vy:Math.sin(ang)*speed+beast.vy*.08,life:rand(18,30),max:30,r:rand(8,17),seed:rand(0,10)});}for(let i=0;i<2;i++)embers.push({x:sx,y:sy,vx:Math.cos(a)*rand(3,9)+rand(-2,2),vy:Math.sin(a)*rand(3,9)+rand(-2,2),life:rand(25,55)});}
  function spring(value,velocity,target,stiffness,damping,dt){const acc=(target-value)*stiffness;velocity=(velocity+acc*dt)*Math.pow(damping,dt);return [value+velocity*dt,velocity]}
  function line(points,color,width){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
  function shape(points,fill,stroke='#211914',width=2){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}
  function oval(x,y,rx,ry,fill,stroke=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
  function scalePatch(x,y,s,light='#b28a67',dark='#49352c'){ctx.beginPath();ctx.moveTo(x-s,y);ctx.quadraticCurveTo(x-s*.65,y-s*.9,x,y-s*.75);ctx.quadraticCurveTo(x+s*.75,y-s*.55,x+s,y);ctx.quadraticCurveTo(x,y+s*.55,x-s,y);ctx.fillStyle=dark;ctx.fill();ctx.strokeStyle=light;ctx.lineWidth=.65;ctx.stroke()}
  function drawWing(side,phase){ctx.save();ctx.translate(-16,-23);const flap=Math.sin(phase)*.42;ctx.scale(1,side);ctx.rotate(-.16+flap);
    const membrane=ctx.createLinearGradient(-12,-15,-105,-142);membrane.addColorStop(0,'#765043');membrane.addColorStop(.5,'#9b6550');membrane.addColorStop(1,'#4a302a');
    // Membrane silhouette with stretched, scalloped trailing edge.
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-12,-65,-28,-143);ctx.quadraticCurveTo(-48,-117,-65,-85);ctx.quadraticCurveTo(-77,-119,-94,-126);ctx.quadraticCurveTo(-93,-77,-111,-39);ctx.quadraticCurveTo(-90,-8,-58,14);ctx.closePath();ctx.fillStyle=membrane;ctx.fill();ctx.strokeStyle='#30211d';ctx.lineWidth=4;ctx.stroke();
    // Raised finger bones and fine membrane struts.
    line([[0,0],[-28,-143],[-38,-160]],'#d0a080',5);line([[0,0],[-65,-85],[-94,-126]],'#b98466',4);line([[0,0],[-111,-39]],'#b98466',3);line([[-28,-143],[-65,-85],[-111,-39]],'rgba(43,27,23,.55)',2);
    for(let i=0;i<9;i++){const x=-32-i*8;line([[x,-18+i*1.8],[x-7,-39+i*5]],'rgba(224,164,127,.22)',.8)}
    ctx.restore()}
  function drawDragon(dt){
    const dx=pointer.x-beast.x,dy=pointer.y-beast.y;const facing=dx<0?-1:1;
    const aim=Math.atan2(dy,Math.abs(dx));const headTarget=clamp(aim,-.85,.75);
    [beast.head,beast.headV]=spring(beast.head,beast.headV,headTarget,.075,.78,dt);
    const wingTarget=fireHeld?-.1:Math.sin(t*.0032)*.7;
    [beast.wing,beast.wingV]=spring(beast.wing,beast.wingV,wingTarget,.055,.86,dt);
    [beast.jaw,beast.jawV]=spring(beast.jaw,beast.jawV,fireHeld?.62:0,.09,.72,dt);
    ctx.save();ctx.translate(beast.x,beast.y+Math.sin(t*.002)*3);ctx.scale(facing,1);
    const speed=Math.hypot(beast.vx,beast.vy);ctx.rotate(clamp(beast.vy*.012,-.16,.16));
    // Tail, flexible and trailing behind the body.
    ctx.beginPath();ctx.moveTo(-42,10);ctx.bezierCurveTo(-91,5+Math.sin(t*.003)*7,-123,44+Math.sin(t*.002)*9,-177,24+Math.sin(t*.0025)*13);ctx.bezierCurveTo(-142,48,-112,20,-89,5);ctx.closePath();const tail=ctx.createLinearGradient(-175,0,-40,0);tail.addColorStop(0,'#4b3028');tail.addColorStop(.6,'#89634d');tail.addColorStop(1,'#56463a');ctx.fillStyle=tail;ctx.fill();ctx.strokeStyle='#30231e';ctx.lineWidth=3;ctx.stroke();
    for(let i=0;i<12;i++){const x=-55-i*9,y=6+Math.sin(i*.42)*5;shape([[x,y],[x-8,y-13],[x-3,y+3]],'#a27a5b','#3a2922',1)}
    // Far wing, then the far legs.
    drawWing(-1,t*.0032+Math.PI);
    const legShade=ctx.createLinearGradient(0,0,0,78);legShade.addColorStop(0,'#80634e');legShade.addColorStop(1,'#40352e');
    shape([[-43,15],[-62,38],[-83,56],[-80,67],[-51,65],[-26,39]],legShade);shape([[30,13],[45,41],[63,57],[60,67],[35,62],[18,34]],legShade);
    for(const x of [-78,59]){oval(x,64,15,6,'#574337');for(let i=0;i<3;i++)shape([[x-9+i*8,65],[x-6+i*8,73],[x-2+i*8,66]],'#c0a083','#3c2b23',1)}
    // Main torso with muscular shoulder and haunch volumes.
    const body=ctx.createRadialGradient(-3,-12,8,0,10,78);body.addColorStop(0,'#b18b6c');body.addColorStop(.38,'#80634f');body.addColorStop(.8,'#554237');body.addColorStop(1,'#302923');
    oval(-1,3,65,37,body,'#34271f',3);oval(-37,1,31,34,'#80634f','#392b23',2);oval(39,4,25,29,'#6e5545','#392b23',2);
    // Cream segmented throat and belly plates.
    const belly=ctx.createLinearGradient(0,-4,0,47);belly.addColorStop(0,'#ddc6a5');belly.addColorStop(.55,'#b69b7b');belly.addColorStop(1,'#725b48');
    ctx.beginPath();ctx.moveTo(-24,11);ctx.bezierCurveTo(-6,35,25,39,45,11);ctx.quadraticCurveTo(22,56,-12,37);ctx.closePath();ctx.fillStyle=belly;ctx.fill();ctx.strokeStyle='#594537';ctx.lineWidth=1.5;ctx.stroke();
    for(let i=0;i<5;i++)line([[-17+i*10,25+i*1.8],[2+i*8,30+i*1.8],[17+i*6,24+i*1.8]],'#705844',1.3);
    // Near wing, shoulder and front limbs.
    drawWing(1,t*.0032);
    shape([[22,9],[40,26],[51,55],[69,64],[70,73],[42,72],[28,57],[10,28]],legShade);
    shape([[-30,12],[-42,32],[-39,57],[-55,67],[-55,74],[-28,73],[-18,59],[-13,28]],legShade);
    for(const x of [-51,66]){oval(x,72,16,6,'#6a5140');for(let i=0;i<3;i++)shape([[x-10+i*8,72],[x-8+i*8,81],[x-3+i*8,73]],'#c6a486','#38271f',1)}
    // Neck: overlapping curved segments, angled independently toward the pointer.
    ctx.save();ctx.rotate(beast.head*.55);
    const neck=ctx.createLinearGradient(20,-26,82,22);neck.addColorStop(0,'#a8896d');neck.addColorStop(.45,'#87684f');neck.addColorStop(1,'#4e4035');
    ctx.beginPath();ctx.moveTo(23,-20);ctx.bezierCurveTo(41,-54,58,-63,82,-49);ctx.lineTo(94,-22);ctx.quadraticCurveTo(72,5,45,16);ctx.lineTo(20,8);ctx.closePath();ctx.fillStyle=neck;ctx.fill();ctx.strokeStyle='#382a22';ctx.lineWidth=3;ctx.stroke();
    for(let i=0;i<6;i++){const y=-43+i*9;line([[48+i*2,y],[68+i*2,y+5],[80+i,y+2]],'#c4a383',2)}
    // Horns, spines and cheek frills.
    for(let i=0;i<4;i++){const x=56+i*9;shape([[x,-47+i*3],[x-5,-70-i*4],[x+4,-58+i*2]],'#c9aa87','#4a362a',1.4)}
    // Skull, jaw and elongated muzzle.
    const skull=ctx.createLinearGradient(55,-62,118,-8);skull.addColorStop(0,'#b39a7b');skull.addColorStop(.48,'#88715a');skull.addColorStop(1,'#4c4035');
    oval(83,-39,31,22,skull,'#392b23',2.5);
    shape([[99,-31],[132,-25],[146,-16],[137,-7],[109,-9],[92,-20]],'#79604c','#33261f',2);
    ctx.save();ctx.translate(0,beast.jaw*13);shape([[101,-17],[139,-10],[133,1],[108,4],[96,-6]],'#5b4538','#2c211b',1.7);for(let i=0;i<6;i++)shape([[111+i*4,-8],[113+i*4,-2],[115+i*4,-8]],'#eee0c8','#75614d',.5);ctx.restore();
    // Horn ridge, brow, eye and nostrils.
    for(let i=0;i<5;i++){const x=62+i*10;line([[x,-51],[x+8,-58+i*1.5],[x+13,-54+i*2]],'#d1b28e',2)}
    oval(96,-43,10,7,'#2a211a');oval(98,-43,5.4,4.8,'#e6a94d');oval(100,-43,1.4,4,'#17100b');oval(99,-45,1.4,1.1,'#fff1c9');
    line([[87,-50],[98,-54],[108,-49]],'#d8bb97',3);
    oval(136,-18,2.3,1.6,'#211913');oval(129,-21,1.5,1.2,'#211913');
    // Fine scales on temple and shoulder.
    for(let row=0;row<4;row++)for(let col=0;col<7;col++)scalePatch(53+col*8+(row%2)*3,-31+row*7,2.5,row%2?'#c0a080':'#9c7c60','#554235');
    for(let row=0;row<4;row++)for(let col=0;col<8;col++)scalePatch(-43+col*9+(row%2)*4,-14+row*8,3,'#b18a6b','#4d3b30');
    // Neck glow only during the pre-breath inhale.
    if(fireHeld){const glow=ctx.createRadialGradient(87,-8,1,87,-8,30);glow.addColorStop(0,'rgba(255,166,67,.55)');glow.addColorStop(1,'rgba(255,80,20,0)');oval(87,-8,30,20,glow)}
    ctx.restore();ctx.restore();
  }
  function drawFire(dt){for(let i=flames.length-1;i>=0;i--){const p=flames[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy+=rand(-.04,.04)*dt;p.life-=dt;if(p.life<=0){flames.splice(i,1);continue}const f=p.life/p.max,r=p.r*(.35+f);const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*2.1);g.addColorStop(0,'rgba(255,255,224,'+f+')');g.addColorStop(.18,'rgba(255,221,112,'+f+')');g.addColorStop(.5,'rgba(255,104,27,'+(f*.9)+')');g.addColorStop(1,'rgba(119,27,9,0)');oval(p.x,p.y,r*2,r,g)}
    for(let i=embers.length-1;i>=0;i--){const p=embers[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=.035*dt;p.life-=dt;if(p.life<=0){embers.splice(i,1);continue}ctx.fillStyle='rgba(255,171,85,'+Math.min(1,p.life/15)+')';ctx.fillRect(p.x,p.y,2,2)}}
  function ambience(){for(let i=0;i<38;i++){const x=(i*197+t*.009)%W,y=(i*113+Math.sin(t*.0007+i)*24)%H;ctx.fillStyle='rgba(255,146,79,'+(0.08+((Math.sin(t*.001+i)+1)*.035))+')';ctx.fillRect(x,y,1.5,1.5)}}
  function frame(now){const dt=Math.min((now-last)/16.667||1,2.2);last=now;t=now;
    const tx=pointer.inside?pointer.x:W*.61,ty=pointer.inside?pointer.y:H*.52;
    const dx=tx-beast.x,dy=ty-beast.y;
    const distance=Math.hypot(dx,dy),follow=smooth(70,520,distance);
    // Spring-damper body motion: acceleration, inertia and drag, not cursor snapping.
    const targetX=clamp(tx+ (dx<0?115:-115),W*.24,W*.78),targetY=clamp(ty+35,H*.25,H*.76);
    const ax=(targetX-beast.x)*.0018,ay=(targetY-beast.y)*.0015;
    beast.vx=(beast.vx+ax*dt)*Math.pow(.91,dt);beast.vy=(beast.vy+ay*dt)*Math.pow(.91,dt);
    beast.x+=beast.vx*dt;beast.y+=beast.vy*dt;
    beast.x=clamp(beast.x,150,W-150);beast.y=clamp(beast.y,155,H-105);
    if(fireHeld){fireCooldown-=dt;if(fireCooldown<=0){emitFire();fireCooldown=1.6}}else fireCooldown=0;
    ctx.clearRect(0,0,W,H);ambience();drawDragon(dt);drawFire(dt);
    if(!reducedMotion)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();