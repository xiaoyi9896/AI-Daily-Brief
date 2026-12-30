(()=>{
function reg(id,make){
  window.YL9=window.YL9||{};
  let stop=null;
  window.YL9[id]={
    mount(h,o){if(stop)stop();stop=make(h,o);},
    unmount(){if(stop){stop();stop=null;}}
  };
}

function makeBeamSprite(r,g0,b){
  const c=document.createElement('canvas');c.width=192;c.height=384;
  const ctx=c.getContext('2d');
  const hg=ctx.createLinearGradient(0,0,192,0);
  hg.addColorStop(0,'rgba('+r+','+g0+','+b+',0)');
  hg.addColorStop(0.25,'rgba('+r+','+g0+','+b+',0.32)');
  hg.addColorStop(0.5,'rgba('+r+','+g0+','+b+',0.86)');
  hg.addColorStop(0.75,'rgba('+r+','+g0+','+b+',0.32)');
  hg.addColorStop(1,'rgba('+r+','+g0+','+b+',0)');
  ctx.fillStyle=hg;
  ctx.fillRect(0,0,192,384);
  ctx.globalCompositeOperation='destination-in';
  const vg=ctx.createLinearGradient(0,0,0,384);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(0.10,'rgba(0,0,0,0.95)');
  vg.addColorStop(0.65,'rgba(0,0,0,0.55)');
  vg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=vg;
  ctx.fillRect(0,0,192,384);
  return c;
}

function makeMoteSprite(r,g0,b){
  const c=document.createElement('canvas');c.width=c.height=16;
  const ctx=c.getContext('2d');
  const rg=ctx.createRadialGradient(8,8,0,8,8,8);
  rg.addColorStop(0,'rgba(255,252,232,0.96)');
  rg.addColorStop(0.45,'rgba('+r+','+g0+','+b+',0.45)');
  rg.addColorStop(1,'rgba('+r+','+g0+','+b+',0)');
  ctx.fillStyle=rg;ctx.fillRect(0,0,16,16);
  return c;
}

reg('forestreal',(host,o)=>{
  const root=document.createElement('div');root.className='forestreal-root';
  const bg=document.createElement('img');bg.className='forestreal-bg';bg.alt='';bg.decoding='async';
  bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
  const cv=document.createElement('canvas');cv.className='forestreal-cv';
  const scrim=document.createElement('div');scrim.className='forestreal-scrim';
  root.append(bg,scrim,cv);
  host.appendChild(root);

  const g=cv.getContext('2d',{alpha:true});
  const goldBeam=makeBeamSprite(253,228,142);
  const mistBeam=makeBeamSprite(178,244,210);
  const goldMote=makeMoteSprite(253,230,138);
  const mintMote=makeMoteSprite(110,231,183);

  let W=1,H=1,dpr=1;
  const mob=!!o.mobile;
  const N_MOTES=mob?18:36;

  // 6 volumetric time-lapse Tyndall sunbeams matching 森林晨光's slow sweeping feel
  const beams=(mob?[
    {x:0.14,w:0.22,len:1.05,ang:0.52,spd:0.09,ph:0.3,a:0.21,spr:goldBeam},
    {x:0.32,w:0.26,len:1.12,ang:0.48,spd:0.075,ph:1.6,a:0.19,spr:goldBeam},
    {x:0.50,w:0.20,len:1.00,ang:0.44,spd:0.10,ph:3.2,a:0.21,spr:mistBeam},
    {x:0.68,w:0.18,len:0.94,ang:0.40,spd:0.085,ph:4.9,a:0.14,spr:goldBeam}
  ]:[
    {x:0.08,w:0.12,len:1.18,ang:0.58,spd:0.085,ph:0.2,a:0.22,spr:goldBeam},
    {x:0.20,w:0.15,len:1.24,ang:0.54,spd:0.070,ph:1.3,a:0.15,spr:goldBeam},
    {x:0.33,w:0.13,len:1.16,ang:0.50,spd:0.095,ph:2.6,a:0.17,spr:mistBeam},
    {x:0.46,w:0.16,len:1.20,ang:0.46,spd:0.068,ph:3.8,a:0.18,spr:goldBeam},
    {x:0.60,w:0.12,len:1.10,ang:0.42,spd:0.088,ph:5.0,a:0.16,spr:mistBeam},
    {x:0.74,w:0.11,len:1.04,ang:0.38,spd:0.076,ph:6.0,a:0.15,spr:goldBeam}
  ]);

  let motes=[];
  function spawnMote(randomY){
    return {
      x:Math.random()*W,
      y:randomY?Math.random()*H:H+12,
      vx:4+Math.random()*8,
      vy:-(5+Math.random()*9),
      r:1.8+Math.random()*2.8,
      ph:Math.random()*6.283,
      spd:0.9+Math.random()*1.4,
      spr:Math.random()<0.7?goldMote:mintMote
    };
  }
  function resize(){
    W=host.clientWidth||innerWidth;H=host.clientHeight||innerHeight;
    dpr=Math.min(devicePixelRatio||1,mob?1.5:1.15);
    cv.width=Math.max(1,Math.round(W*dpr));cv.height=Math.max(1,Math.round(H*dpr));
    g.setTransform(dpr,0,0,dpr,0,0);
    if(!motes.length){
      for(let i=0;i<N_MOTES;i++)motes.push(spawnMote(true));
    }
  }
  function centerAtten(x,minA){
    const d=Math.abs(x-W*0.5)/(W*0.5);
    if(d<0.54)return minA+(1-minA)*Math.pow(d/0.54,2.0);
    return 1;
  }

  let T=5.0,last=0,raf=0,dead=false,scrollingUntil=0;
  const rm=matchMedia('(prefers-reduced-motion: reduce)');

  function draw(dt){
    T+=dt;
    g.clearRect(0,0,W,H);

    g.save();
    g.globalCompositeOperation='screen';
    // 1. Slow time-lapse sweeping Tyndall sunbeams
    for(let i=0;i<beams.length;i++){
      const b=beams[i];
      const sweep=Math.sin(T*b.spd+b.ph)*46;
      const breath=0.68+0.32*Math.sin(T*(b.spd*1.35)+b.ph*1.6);
      const bx=b.x*W+sweep;
      const bw=b.w*W;
      const bh=b.len*Math.max(H,W*0.75);
      const cA=centerAtten(bx,0.62);
      g.save();
      g.translate(bx,-H*0.10);
      g.rotate(b.ang+Math.sin(T*b.spd*0.55+b.ph)*0.04);
      g.globalAlpha=b.a*breath*cA;
      g.drawImage(b.spr,-bw*0.5,0,bw,bh);
      g.restore();
    }
    // 2. Floating dust motes in the sunbeams
    for(let i=0;i<motes.length;i++){
      const m=motes[i];
      if(dt>0){
        m.x+=m.vx*dt+Math.sin(T*0.65+m.ph)*3.2*dt;
        m.y+=m.vy*dt;
        if(m.y<-16){m.y=H+12;m.x=Math.random()*W;}
        if(m.x>W+16)m.x=-12;
      }
      const tw=0.32+0.68*Math.abs(Math.sin(T*m.spd+m.ph));
      const a=0.62*tw*centerAtten(m.x,0.30);
      if(a>0.02){
        g.globalAlpha=a;
        const s=m.r*3.4;
        g.drawImage(m.spr,m.x-s*0.5,m.y-s*0.5,s,s);
      }
    }
    g.restore();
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
