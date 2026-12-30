(()=>{
function reg(id,make){
  window.YL9=window.YL9||{};
  let stop=null;
  window.YL9[id]={
    mount(h,o){if(stop)stop();stop=make(h,o);},
    unmount(){if(stop){stop();stop=null;}}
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
  const cv=document.createElement('canvas');cv.className='maple-cv';
  const scrim=document.createElement('div');scrim.className='maple-scrim';
  root.append(bg,scrim,cv);
  host.appendChild(root);

  const g=cv.getContext('2d',{alpha:true});
  const mapleSprites=[
    makeMapleSprite('#dc2626','rgba(255,224,200,0.34)'),
    makeMapleSprite('#ef4444','rgba(255,232,212,0.34)'),
    makeMapleSprite('#ea580c','rgba(255,236,196,0.32)'),
    makeMapleSprite('#b91c1c','rgba(255,210,190,0.28)')
  ];
  const ginkgoSprites=[
    makeGinkgoSprite('#fbbf24','rgba(255,250,220,0.36)'),
    makeGinkgoSprite('#f59e0b','rgba(255,245,205,0.34)'),
    makeGinkgoSprite('#fde047','rgba(255,252,230,0.32)')
  ];
  const beamSpr=makeBeamSprite(255,214,132);
  const moteSpr=makeMoteSprite();

  let W=1,H=1,dpr=1;
  const mob=!!o.mobile;
  const N_LEAVES=mob?16:34;
  const N_MOTES=mob?10:22;
  const beams=(mob?[
    {x:0.34,w:0.20,len:0.95,ang:0.36,spd:0.12,ph:0.4,a:0.16},
    {x:0.56,w:0.24,len:1.02,ang:0.32,spd:0.10,ph:2.1,a:0.18},
    {x:0.74,w:0.18,len:0.88,ang:0.28,spd:0.14,ph:4.0,a:0.14}
  ]:[
    {x:0.24,w:0.11,len:1.05,ang:0.44,spd:0.11,ph:0.2,a:0.18},
    {x:0.38,w:0.14,len:1.12,ang:0.38,spd:0.09,ph:1.7,a:0.20},
    {x:0.52,w:0.15,len:1.08,ang:0.34,spd:0.10,ph:3.1,a:0.16},
    {x:0.65,w:0.12,len:1.02,ang:0.29,spd:0.12,ph:4.6,a:0.18},
    {x:0.78,w:0.10,len:0.96,ang:0.25,spd:0.08,ph:5.5,a:0.15}
  ]);

  let leaves=[],motes=[];
  function spawnLeaf(i,randomY){
    const isMaple=i%2===0;
    const sprList=isMaple?mapleSprites:ginkgoSprites;
    const spr=sprList[i%sprList.length];
    // Bias maple to left side, ginkgo to right side, with gentle overlap
    let x;
    if(isMaple) x=Math.random()<0.72 ? Math.random()*W*0.36 : Math.random()*W;
    else x=Math.random()<0.72 ? W*(0.64+Math.random()*0.36) : Math.random()*W;
    const sz=(mob?13:16)+Math.random()*(mob?10:15);
    return {
      spr,x,y:randomY?Math.random()*H:-30-Math.random()*H*0.25,
      vx:(isMaple?6:-4)+(Math.random()-0.5)*10,
      vy:20+Math.random()*22,
      sz,rot:Math.random()*6.283,
      vr:(Math.random()-0.5)*1.15,
      swayPh:Math.random()*6.283,
      swaySpd:0.9+Math.random()*0.9,
      swayAmp:14+Math.random()*20,
      flipPh:Math.random()*6.283,
      flipSpd:1.2+Math.random()*1.4,
      gustSens:0.35+Math.random()*0.9,
      baseA:0.78+Math.random()*0.18
    };
  }
  function spawnMote(randomY){
    return {
      x:Math.random()*W,y:randomY?Math.random()*H:H+10,
      vx:3+Math.random()*6,vy:-(4+Math.random()*7),
      r:1.8+Math.random()*2.6,ph:Math.random()*6.283,spd:1.1+Math.random()*1.4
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
    if(d<0.52)return minA+(1-minA)*Math.pow(d/0.52,2.2);
    return 1;
  }

  let T=4.2,last=0,raf=0,dead=false,scrollingUntil=0;
  const rm=matchMedia('(prefers-reduced-motion: reduce)');

  function draw(dt){
    T+=dt;
    g.clearRect(0,0,W,H);

    // 1. Slanted warm golden sunbeams slowly sweeping through canopy gaps
    g.save();
    g.globalCompositeOperation='screen';
    for(let i=0;i<beams.length;i++){
      const b=beams[i];
      const sweep=Math.sin(T*b.spd+b.ph)*34;
      const breath=0.72+0.28*Math.sin(T*(b.spd*1.45)+b.ph*1.7);
      const bx=b.x*W+sweep;
      const bw=b.w*W;
      const bh=b.len*Math.max(H,W*0.72);
      const cA=centerAtten(bx,0.62);
      g.save();
      g.translate(bx,-H*0.08);
      g.rotate(b.ang+Math.sin(T*b.spd*0.6+b.ph)*0.035);
      g.globalAlpha=b.a*breath*cA;
      g.drawImage(beamSpr,-bw*0.5,0,bw,bh);
      g.restore();
    }
    // 2. Warm dust motes in the sunbeams
    for(let i=0;i<motes.length;i++){
      const m=motes[i];
      if(dt>0){
        m.x+=m.vx*dt+Math.sin(T*0.7+m.ph)*2.5*dt;
        m.y+=m.vy*dt;
        if(m.y<-16){m.y=H+12;m.x=Math.random()*W;}
        if(m.x>W+16)m.x=-12;
      }
      const tw=0.35+0.65*Math.abs(Math.sin(T*m.spd+m.ph));
      const a=0.52*tw*centerAtten(m.x,0.28);
      if(a>0.02){
        g.globalAlpha=a;
        const s=m.r*3.2;
        g.drawImage(moteSpr,m.x-s*0.5,m.y-s*0.5,s,s);
      }
    }
    g.restore();

    // 3. Occasional soft autumn gust (every ~16s)
    const cyc=T%16;
    const gust=Math.exp(-Math.pow((cyc-8.2)/1.85,2));

    // 4. Falling maple & ginkgo leaves
    for(let i=0;i<leaves.length;i++){
      const p=leaves[i];
      if(dt>0){
        p.swayPh+=p.swaySpd*dt;
        p.flipPh+=p.flipSpd*dt;
        const gForce=gust*58*p.gustSens;
        p.x+=(p.vx+Math.sin(p.swayPh)*p.swayAmp+gForce)*dt;
        p.y+=(p.vy+gust*8*p.gustSens)*dt;
        p.rot+=(p.vr+gust*1.35*p.gustSens)*dt;
        if(p.y>H+36||p.x<-48||p.x>W+48){
          leaves[i]=spawnLeaf(i,false);
          continue;
        }
      }
      const fadeBot=p.y>H-80?Math.max(0,(H-p.y)/80):1;
      const fadeTop=p.y<20?Math.max(0,(p.y+20)/40):1;
      const cA=centerAtten(p.x,0.24);
      const a=p.baseA*fadeBot*fadeTop*cA;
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

  resize();
  kick();

  return ()=>{
    dead=true;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    removeEventListener('resize',onResize);
    removeEventListener('scroll',onScroll);
    document.removeEventListener('visibilitychange',onVis);
    rm.removeEventListener('change',kick);
    root.remove();
  };
});
})();
