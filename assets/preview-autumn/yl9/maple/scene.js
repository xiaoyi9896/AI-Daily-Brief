(()=>{
function reg(id,make){
  window.YL9=window.YL9||{};
  let stop=null;
  window.YL9[id]={
    mount(h,o){if(stop)stop();stop=make(h,o);},
    unmount(){if(stop){stop();stop=null;}},
    setPhase(p){if(stop&&stop.setPhase)stop.setPhase(p);}
  };
}

function makeMapleSprite(col,vein){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  g.translate(32,34);
  g.fillStyle=col;
  g.beginPath();
  // 5-lobed palmate Japanese maple leaf
  g.moveTo(0,18);
  g.lineTo(-2,10);
  g.quadraticCurveTo(-14,12,-22,6);
  g.quadraticCurveTo(-15,3,-12,-1);
  g.quadraticCurveTo(-24,-6,-26,-15);
  g.quadraticCurveTo(-15,-12,-9,-10);
  g.quadraticCurveTo(-10,-22,0,-30);
  g.quadraticCurveTo(10,-22,9,-10);
  g.quadraticCurveTo(15,-12,26,-15);
  g.quadraticCurveTo(24,-6,12,-1);
  g.quadraticCurveTo(15,3,22,6);
  g.quadraticCurveTo(14,12,2,10);
  g.closePath();
  g.fill();
  // Subtle highlight + veins
  g.strokeStyle=vein;
  g.lineWidth=1.1;
  g.lineCap='round';
  g.beginPath();
  g.moveTo(0,22);g.lineTo(0,-24);
  g.moveTo(0,6);g.lineTo(-20,-12);
  g.moveTo(0,6);g.lineTo(20,-12);
  g.moveTo(0,9);g.lineTo(-17,5);
  g.moveTo(0,9);g.lineTo(17,5);
  g.stroke();
  return c;
}

function makeGinkgoSprite(col,vein){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  g.translate(32,42);
  g.fillStyle=col;
  g.beginPath();
  // Iconic fan-shaped bilobed ginkgo leaf
  g.moveTo(0,4);
  g.quadraticCurveTo(-18,-6,-24,-22);
  g.quadraticCurveTo(-16,-34,-3,-32);
  g.lineTo(0,-24);
  g.lineTo(3,-32);
  g.quadraticCurveTo(16,-34,24,-22);
  g.quadraticCurveTo(18,-6,0,4);
  g.closePath();
  g.fill();
  // Petiole + radiating fan veins
  g.strokeStyle=vein;
  g.lineWidth=1.1;
  g.lineCap='round';
  g.beginPath();
  g.moveTo(0,16);g.lineTo(0,2);
  for(let a=-0.85;a<=0.85;a+=0.34){
    g.moveTo(0,1);
    g.lineTo(Math.sin(a)*20,-Math.cos(a)*26);
  }
  g.stroke();
  return c;
}

function makeBeamSprite(r,g0,b){
  const c=document.createElement('canvas');c.width=192;c.height=384;
  const ctx=c.getContext('2d');
  const hg=ctx.createLinearGradient(0,0,192,0);
  hg.addColorStop(0,'rgba('+r+','+g0+','+b+',0)');
  hg.addColorStop(0.28,'rgba('+r+','+g0+','+b+',0.36)');
  hg.addColorStop(0.5,'rgba('+r+','+g0+','+b+',0.82)');
  hg.addColorStop(0.72,'rgba('+r+','+g0+','+b+',0.36)');
  hg.addColorStop(1,'rgba('+r+','+g0+','+b+',0)');
  ctx.fillStyle=hg;
  ctx.fillRect(0,0,192,384);
  ctx.globalCompositeOperation='destination-in';
  const vg=ctx.createLinearGradient(0,0,0,384);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(0.12,'rgba(0,0,0,0.92)');
  vg.addColorStop(0.62,'rgba(0,0,0,0.52)');
  vg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=vg;
  ctx.fillRect(0,0,192,384);
  return c;
}

function makeMoteSprite(){
  const c=document.createElement('canvas');c.width=c.height=16;
  const ctx=c.getContext('2d');
  const rg=ctx.createRadialGradient(8,8,0,8,8,8);
  rg.addColorStop(0,'rgba(255,244,210,0.95)');
  rg.addColorStop(0.45,'rgba(251,191,36,0.42)');
  rg.addColorStop(1,'rgba(251,191,36,0)');
  ctx.fillStyle=rg;ctx.fillRect(0,0,16,16);
  return c;
}

reg('maple',(host,o)=>{
  const root=document.createElement('div');root.className='maple-root';
  const bg=document.createElement('img');bg.className='maple-bg';bg.alt='';bg.decoding='async';
  bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
  const grade=document.createElement('div');grade.className='maple-grade';
  const mist=document.createElement('div');mist.className='maple-mist';
  const cv=document.createElement('canvas');cv.className='maple-cv';
  const scrim=document.createElement('div');scrim.className='maple-scrim';
  root.append(bg,grade,mist,scrim,cv);
  host.appendChild(root);

  const g=cv.getContext('2d',{alpha:true});
  const mapleSprites=[
    makeMapleSprite('#dc2626','rgba(255,224,200,0.34)'),
    makeMapleSprite('#ef4444','rgba(255,232,212,0.34)'),
    makeMapleSprite('#c2410c','rgba(255,236,196,0.32)'),
    makeMapleSprite('#b91c1c','rgba(255,210,190,0.28)')
  ];
  const ginkgoSprites=[
    makeGinkgoSprite('#fbbf24','rgba(255,250,220,0.36)'),
    makeGinkgoSprite('#f59e0b','rgba(255,245,205,0.34)'),
    makeGinkgoSprite('#fde047','rgba(255,252,230,0.32)')
  ];
  const beamSprites={
    morning:makeBeamSprite(255,236,196),
    noon:makeBeamSprite(255,244,214),
    dusk:makeBeamSprite(255,176,84),
    night:makeBeamSprite(186,214,255)
  };
  const moteSpr=makeMoteSprite();

  const PHASES={
    morning:{beam:'morning',a:0.72,leaf:0.92},
    noon:{beam:'noon',a:0.95,leaf:1},
    dusk:{beam:'dusk',a:1.05,leaf:1},
    night:{beam:'night',a:0.42,leaf:0.62}
  };
  let phase=o.phase||document.documentElement.getAttribute('data-sun-phase')||'dusk';
  if(!PHASES[phase]) phase='dusk';

  let W=1,H=1,dpr=1;
  const mob=!!o.mobile;
  const N_LEAVES=mob?12:26;
  const N_MOTES=mob?8:16;
  // Exactly 6 beams on desktop, 4 on mobile. Placed toward the sides so the reading column stays calm.
  const beams=(mob?[
    {x:0.16,w:0.16,len:1.05,ang:0.42,spd:0.085,ph:0.3,a:0.16},
    {x:0.32,w:0.13,len:0.98,ang:0.36,spd:0.070,ph:1.8,a:0.13},
    {x:0.68,w:0.13,len:0.98,ang:0.30,spd:0.078,ph:3.4,a:0.13},
    {x:0.84,w:0.16,len:1.05,ang:0.26,spd:0.090,ph:5.0,a:0.16}
  ]:[
    {x:0.10,w:0.085,len:1.12,ang:0.48,spd:0.078,ph:0.2,a:0.17},
    {x:0.22,w:0.075,len:1.06,ang:0.42,spd:0.066,ph:1.4,a:0.15},
    {x:0.34,w:0.070,len:1.00,ang:0.36,spd:0.082,ph:2.6,a:0.12},
    {x:0.66,w:0.070,len:1.00,ang:0.32,spd:0.074,ph:3.8,a:0.12},
    {x:0.78,w:0.075,len:1.06,ang:0.28,spd:0.064,ph:4.9,a:0.15},
    {x:0.90,w:0.085,len:1.12,ang:0.24,spd:0.080,ph:5.8,a:0.17}
  ]);

  let leaves=[],motes=[];
  function spawnLeaf(i,randomY){
    const isMaple=i%2===0;
    const sprList=isMaple?mapleSprites:ginkgoSprites;
    const spr=sprList[i%sprList.length];
    let x;
    if(isMaple) x=Math.random()<0.86 ? Math.random()*W*0.30 : Math.random()*W*0.42;
    else x=Math.random()<0.86 ? W*(0.70+Math.random()*0.30) : W*(0.58+Math.random()*0.42);
    const sz=(mob?12:15)+Math.random()*(mob?9:13);
    return {
      spr,x,y:randomY?Math.random()*H:-30-Math.random()*H*0.25,
      vx:(isMaple?4:-3)+(Math.random()-0.5)*8,
      vy:18+Math.random()*18,
      sz,rot:Math.random()*6.283,
      vr:(Math.random()-0.5)*1.05,
      swayPh:Math.random()*6.283,
      swaySpd:0.8+Math.random()*0.8,
      swayAmp:10+Math.random()*16,
      flipPh:Math.random()*6.283,
      flipSpd:1.1+Math.random()*1.2,
      gustSens:0.3+Math.random()*0.8,
      baseA:0.72+Math.random()*0.18
    };
  }
  function spawnMote(randomY){
    const side=Math.random()<0.5;
    return {
      x:side?Math.random()*W*0.34:W*(0.66+Math.random()*0.34),
      y:randomY?Math.random()*H:H+10,
      vx:(Math.random()-0.5)*6,vy:-(3+Math.random()*6),
      r:1.6+Math.random()*2.2,ph:Math.random()*6.283,spd:1.0+Math.random()*1.2
    };
  }
  function resize(){
    W=host.clientWidth||innerWidth;H=host.clientHeight||innerHeight;
    dpr=Math.min(devicePixelRatio||1,mob?1.5:1.15);
    cv.width=Math.max(1,Math.round(W*dpr));cv.height=Math.max(1,Math.round(H*dpr));
    g.setTransform(dpr,0,0,dpr,0,0);
    if(!leaves.length){
      for(let i=0;i<N_LEAVES;i++)leaves.push(spawnLeaf(i,true));
      for(let i=0;i<N_MOTES;i++)motes.push(spawnMote(true));
    }
  }
  function centerAtten(x,minA){
    const d=Math.abs(x-W*0.5)/(W*0.5);
    if(d<0.46)return minA+(1-minA)*Math.pow(d/0.46,2.4);
    return 1;
  }

  let T=4.2,last=0,raf=0,dead=false,scrollingUntil=0;
  const rm=matchMedia('(prefers-reduced-motion: reduce)');

  function draw(dt){
    T+=dt;
    g.clearRect(0,0,W,H);
    const P=PHASES[phase]||PHASES.dusk;
    const beamSpr=beamSprites[P.beam];

    g.save();
    g.globalCompositeOperation='screen';
    for(let i=0;i<beams.length;i++){
      const b=beams[i];
      const sweep=Math.sin(T*b.spd+b.ph)*28;
      const breath=0.70+0.30*Math.sin(T*(b.spd*1.35)+b.ph*1.6);
      const bx=b.x*W+sweep;
      const bw=b.w*W;
      const bh=b.len*Math.max(H,W*0.72);
      const cA=centerAtten(bx,0.55);
      g.save();
      g.translate(bx,-H*0.08);
      g.rotate(b.ang+Math.sin(T*b.spd*0.55+b.ph)*0.03);
      g.globalAlpha=Math.min(0.42,b.a*breath*cA*P.a);
      g.drawImage(beamSpr,-bw*0.5,0,bw,bh);
      g.restore();
    }
    for(let i=0;i<motes.length;i++){
      const m=motes[i];
      if(dt>0){
        m.x+=m.vx*dt+Math.sin(T*0.6+m.ph)*2.2*dt;
        m.y+=m.vy*dt;
        if(m.y<-16){m.y=H+12;m.x=Math.random()<0.5?Math.random()*W*0.34:W*(0.66+Math.random()*0.34);}
      }
      const tw=0.35+0.65*Math.abs(Math.sin(T*m.spd+m.ph));
      const a=0.42*tw*centerAtten(m.x,0.12)*P.leaf;
      if(a>0.02){
        g.globalAlpha=a;
        const s=m.r*3.0;
        g.drawImage(moteSpr,m.x-s*0.5,m.y-s*0.5,s,s);
      }
    }
    g.restore();

    const cyc=T%16;
    const gust=Math.exp(-Math.pow((cyc-8.2)/1.85,2));

    for(let i=0;i<leaves.length;i++){
      const p=leaves[i];
      if(dt>0){
        p.swayPh+=p.swaySpd*dt;
        p.flipPh+=p.flipSpd*dt;
        const gForce=gust*46*p.gustSens;
        p.x+=(p.vx+Math.sin(p.swayPh)*p.swayAmp+gForce)*dt;
        p.y+=(p.vy+gust*7*p.gustSens)*dt;
        p.rot+=(p.vr+gust*1.2*p.gustSens)*dt;
        if(p.y>H+36||p.x<-48||p.x>W+48){
          leaves[i]=spawnLeaf(i,false);
          continue;
        }
      }
      const fadeBot=p.y>H-80?Math.max(0,(H-p.y)/80):1;
      const fadeTop=p.y<20?Math.max(0,(p.y+20)/40):1;
      const cA=centerAtten(p.x,0.08);
      const a=p.baseA*fadeBot*fadeTop*cA*P.leaf;
      if(a<0.02)continue;
      const flip=0.32+0.68*Math.abs(Math.cos(p.flipPh));
      g.save();
      g.translate(p.x,p.y);
      g.rotate(p.rot);
      g.scale(1,flip);
      g.globalAlpha=a;
      g.drawImage(p.spr,-p.sz*0.5,-p.sz*0.5,p.sz,p.sz);
      g.restore();
    }
  }

  function loop(now){
    if(dead)return;
    raf=requestAnimationFrame(loop);
    if(document.hidden){last=now;return;}
    if(now<scrollingUntil){last=now;return;}
    const dt=last?Math.min(0.05,(now-last)/1000):0.016;
    last=now;
    draw(dt);
  }
  function kick(){
    if(dead)return;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    if(rm.matches||o.reduced){draw(0);}
    else if(!document.hidden){last=0;raf=requestAnimationFrame(loop);}
  }
  function onScroll(){scrollingUntil=performance.now()+110;}
  const onVis=()=>kick();
  const onResize=()=>{resize();if(rm.matches||o.reduced)draw(0);};
  addEventListener('resize',onResize,{passive:true});
  addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('visibilitychange',onVis);
  rm.addEventListener('change',kick);

  function setPhase(p){
    if(!PHASES[p])return;
    phase=p;
    root.setAttribute('data-phase',p);
    if(rm.matches||o.reduced)draw(0);
  }
  setPhase(phase);

  resize();
  kick();

  const stop=()=>{
    dead=true;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    removeEventListener('resize',onResize);
    removeEventListener('scroll',onScroll);
    document.removeEventListener('visibilitychange',onVis);
    rm.removeEventListener('change',kick);
    root.remove();
  };
  stop.setPhase=setPhase;
  return stop;
});

})();
