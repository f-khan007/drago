(() => {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const crosshair = document.getElementById('crosshair');
  const soundToggle = document.getElementById('soundToggle');
  const scene = document.getElementById('scene');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, time = 0, last = 0, audio = null;
  const pointer = {x: innerWidth*.76, y: innerHeight*.58, active:false, down:false};
  const dragon = {x: innerWidth*.72, y: innerHeight*.59, angle:0, scale:1};
  const particles = [];
  const rand = (a,b) => a + Math.random()*(b-a);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  addEventListener('resize',resize); resize();
  function point(e){const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;pointer.active=true;crosshair.style.left=e.clientX+'px';crosshair.style.top=e.clientY+'px'}
  canvas.addEventListener('pointermove',point);
  canvas.addEventListener('pointerdown',e=>{point(e);pointer.down=true;fire();canvas.setPointerCapture?.(e.pointerId)});
  canvas.addEventListener('pointerup',()=>pointer.down=false);
  canvas.addEventListener('pointerleave',()=>{pointer.active=false;pointer.down=false});
  function fire(){for(let i=0;i<65;i++){const a=dragon.angle+rand(-.22,.22);const speed=rand(3,10);particles.push({x:dragon.x+Math.cos(a)*85,y:dragon.y+Math.sin(a)*35,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:rand(22,43),max:43,size:rand(5,17),hue:rand(18,48)})}playFlame()}
  function playFlame(){if(!audio||soundToggle.getAttribute('aria-pressed')!=='true')return;try{const o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(95,audio.currentTime);o.frequency.exponentialRampToValueAtTime(38,audio.currentTime+.35);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.4);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.4)}catch{}}
  soundToggle.addEventListener('click',()=>{const on=soundToggle.getAttribute('aria-pressed')!=='true';soundToggle.setAttribute('aria-pressed',String(on));soundToggle.querySelector('b').textContent=on?'ON':'OFF';if(on&&window.AudioContext)audio=audio||new AudioContext()});
  function ellipse(x,y,rx,ry,fill,stroke=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
  function path(points,fill,stroke='#241c18',lw=2){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}
  function dragonArt(){
    ctx.save();ctx.translate(dragon.x,dragon.y);ctx.rotate(dragon.angle);ctx.scale(dragon.scale,dragon.scale);
    const pulse=Math.sin(time*.004)*2;
    // Tail: layered, tapering, spined silhouette.
    ctx.beginPath();ctx.moveTo(-48,14);ctx.bezierCurveTo(-105,24,-137,58+ pulse,-184,40);ctx.bezierCurveTo(-151,34,-143,8,-111,0);ctx.lineTo(-51,-13);ctx.closePath();
    const tailGrad=ctx.createLinearGradient(-180,0,-45,0);tailGrad.addColorStop(0,'#45251d');tailGrad.addColorStop(.55,'#8d3c25');tailGrad.addColorStop(1,'#263c32');ctx.fillStyle=tailGrad;ctx.fill();ctx.strokeStyle='#241c18';ctx.lineWidth=3;ctx.stroke();
    for(let i=0;i<8;i++){const x=-66-i*13;const y=8+Math.sin(i*.45)*7;path([[x,y-5],[x-10,y-18],[x-3,y+1]],'#b46a38','#43261d',1)}
    // Far wing, articulated bones and translucent membrane.
    ctx.save();ctx.translate(-25,-10);ctx.rotate(-.12+Math.sin(time*.003)*.07);
    path([[0,0],[-26,-39],[-62,-100],[-54,-24],[-103,-67],[-82,-8],[-116,9],[-56,24]],'rgba(100,48,35,.83)','#291c19',3);
    ctx.strokeStyle='#c17a49';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-62,-100);ctx.moveTo(-4,2);ctx.lineTo(-103,-67);ctx.moveTo(-9,5);ctx.lineTo(-116,9);ctx.stroke();ctx.restore();
    // Hind and front legs.
    const legGrad=ctx.createLinearGradient(0,0,0,75);legGrad.addColorStop(0,'#52705a');legGrad.addColorStop(1,'#273c32');
    path([[-44,19],[-58,42],[-83,59],[-75,67],[-48,58],[-23,35]],legGrad,'#1b2925',3);
    path([[35,16],[49,40],[71,52],[68,61],[39,54],[20,31]],legGrad,'#1b2925',3);
    for(const x of [-75,67])for(let i=0;i<3;i++)path([[x+i*5,58],[x+i*5+4,68],[x+i*5+8,59]],'#d1b18a','#33251e',1);
    // Body and plated belly.
    const body=ctx.createRadialGradient(-4,-15,7,0,4,75);body.addColorStop(0,'#8ca078');body.addColorStop(.45,'#48654f');body.addColorStop(1,'#20352e');
    ellipse(0,0,62,34,body,'#172923',3);
    ctx.save();ctx.beginPath();ctx.ellipse(3,16,48,17,0,0,Math.PI);ctx.clip();
    for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(-37+i*13,12);ctx.quadraticCurveTo(-23+i*13,26,-10+i*13,12);ctx.strokeStyle='#b18b5f';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#5d4935';ctx.lineWidth=1;ctx.stroke()}ctx.restore();
    // Near wing with scalloped membrane.
    ctx.save();ctx.translate(-13,-15);ctx.rotate(.04+Math.sin(time*.003)*.08);
    path([[0,0],[-13,-34],[-35,-113],[-47,-37],[-91,-82],[-76,-19],[-111,1],[-54,24]],'rgba(128,61,39,.94)','#271b18',3);
    ctx.strokeStyle='#d0905c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-35,-113);ctx.moveTo(-4,1);ctx.lineTo(-91,-82);ctx.moveTo(-8,4);ctx.lineTo(-111,1);ctx.moveTo(-13,4);ctx.lineTo(-47,-37);ctx.stroke();
    for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-15-i*17,-12-i*3);ctx.lineTo(-26-i*13,-25-i*8);ctx.strokeStyle='rgba(36,22,18,.5)';ctx.lineWidth=1;ctx.stroke()}ctx.restore();
    // Neck, head, jaw and horns.
    const neck=ctx.createLinearGradient(30,-25,92,26);neck.addColorStop(0,'#78906a');neck.addColorStop(1,'#344e3e');
    ctx.beginPath();ctx.moveTo(28,-18);ctx.quadraticCurveTo(54,-39,79,-32);ctx.lineTo(96,-9);ctx.lineTo(72,22);ctx.quadraticCurveTo(45,24,25,9);ctx.fillStyle=neck;ctx.fill();ctx.strokeStyle='#1c2b25';ctx.lineWidth=3;ctx.stroke();
    path([[56,-25],[66,-57],[73,-39],[82,-61],[84,-31]],'#d2b58b','#453124',2);
    const head=ctx.createLinearGradient(55,-37,111,8);head.addColorStop(0,'#9aab7b');head.addColorStop(.5,'#617c5d');head.addColorStop(1,'#30483a');
    ctx.beginPath();ctx.moveTo(57,-27);ctx.quadraticCurveTo(76,-48,99,-32);ctx.lineTo(119,-14);ctx.lineTo(111,1);ctx.lineTo(87,8);ctx.lineTo(65,-3);ctx.closePath();ctx.fillStyle=head;ctx.fill();ctx.strokeStyle='#1a2923';ctx.lineWidth=3;ctx.stroke();
    // Snout and nostrils.
    path([[91,-13],[127,-10],[139,-1],[128,8],[99,5]],'#526c50','#1b2923',2);
    ellipse(121,-6,2.8,2,'#171b16');ellipse(132,-3,2,1.5,'#171b16');
    // Eye socket, molten iris, slit pupil.
    ellipse(91,-25,9,6,'#18211b');ellipse(93,-25,5,4,'#f2a53d');ellipse(95,-25,1.4,4,'#160f0b');
    ellipse(94,-27,1.5,1.2,'#fff0b2');
    // Brow ridge and facial ridges.
    ctx.strokeStyle='#b6a17b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(82,-32);ctx.quadraticCurveTo(92,-38,102,-30);ctx.stroke();
    for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(77+i*8,-8);ctx.lineTo(82+i*8,-3);ctx.strokeStyle='rgba(26,39,31,.6)';ctx.lineWidth=1.2;ctx.stroke()}
    // Dorsal armor and small scales.
    for(let i=0;i<11;i++){const x=-42+i*11;const y=-23-Math.sin(i/10*Math.PI)*5;path([[x,y],[x+5,y-12],[x+11,y]],i%2?'#9b6844':'#b27a4c','#3b2920',1)}
    for(let row=0;row<3;row++)for(let col=0;col<10;col++){const x=-38+col*8+(row%2)*4;const y=-12+row*9+Math.sin(col*.6)*2;ctx.beginPath();ctx.arc(x,y,1.35,0,Math.PI*2);ctx.fillStyle=row===0?'#b3a17a':'#243b30';ctx.fill()}
    // Ember glow around the throat when preparing to attack.
    if(pointer.down){const glow=ctx.createRadialGradient(85,0,1,85,0,38);glow.addColorStop(0,'rgba(255,174,54,.45)');glow.addColorStop(1,'rgba(255,80,20,0)');ellipse(85,0,38,24,glow)}
    ctx.restore();
  }
  function drawParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy+=.015*dt;p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}const alpha=p.life/p.max;const r=p.size*alpha;const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*2.2);g.addColorStop(0,'rgba(255,250,190,'+alpha+')');g.addColorStop(.22,'hsla('+p.hue+',100%,62%,'+alpha+')');g.addColorStop(.65,'hsla('+(p.hue-8)+',100%,42%,'+(alpha*.65)+')');g.addColorStop(1,'rgba(110,24,5,0)');ellipse(p.x,p.y,r*2.2,r*1.4,g)}}
  function drawAmbient(){for(let i=0;i<26;i++){const x=(i*173+time*.012)%w;const y=(i*97+Math.sin(time*.001+i)*35)%h;ctx.fillStyle='rgba(255,145,69,'+(0.12+Math.sin(time*.003+i)*.08)+')';ctx.fillRect(x,y,2,2)}}
  function frame(now){const dt=Math.min((now-last)/16.67||1,2);last=now;time=now;
    ctx.clearRect(0,0,w,h);
    const tx=pointer.active?pointer.x:w*.73,ty=pointer.active?pointer.y:h*.56;
    const dx=tx-dragon.x,dy=ty-dragon.y;
    const targetAngle=Math.atan2(dy,dx);
    let diff=Math.atan2(Math.sin(targetAngle-dragon.angle),Math.cos(targetAngle-dragon.angle));
    dragon.angle+=diff*.055*dt;
    dragon.x+=(tx-dragon.x)*.018*dt;dragon.y+=(ty-dragon.y)*.018*dt;
    dragon.x=clamp(dragon.x,100,w-100);dragon.y=clamp(dragon.y,130,h-100);
    dragon.scale=clamp(Math.min(w/1100,1.12),.68,1.12);
    drawAmbient();dragonArt();drawParticles(dt);
    if(pointer.down&&Math.random()<.28)fire();
    if(!reducedMotion)requestAnimationFrame(frame);
  }
  if(reducedMotion){frame(16)}else requestAnimationFrame(frame);
})();