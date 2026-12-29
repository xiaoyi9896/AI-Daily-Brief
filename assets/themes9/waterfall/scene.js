(function(){ 'use strict';
window.YL9 = window.YL9 || {};
const ID = 'waterfall';
let S = null;
const rnd = (a,b)=>a+Math.random()*(b-a);
const clamp = (v,a,b)=>v<a?a:v>b?b:v;
const TAU = Math.PI*2;

function runtime(host, ctx){
  ctx = ctx || {};
  const R = { host, mobile:!!ctx.mobile, reduced:!!ctx.reduced, alive:true, t:ctx.reduced?6:0, raf:0, last:0, offs:[], imgs:[], W:0, H:0 };
  const base = ctx.base || ('assets/themes9/'+ID+'/'), q = ctx.v ? '?v='+encodeURIComponent(ctx.v) : '';
  R.url = (n, fixed)=>base+n+(R.mobile&&!fixed?'-m':'')+'.webp'+q;
  R.el = (cls, parent, tag)=>{ const e=document.createElement(tag||'div'); e.className=ID+'-'+cls; (parent||R.root).appendChild(e); return e; };
  R.off = [];
  R.mk = (w,h)=>{ const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); R.off.push(c); return c; };
  R.free = c=>{ if(!c)return; c.width=c.height=0; const i=R.off.indexOf(c); if(i>=0)R.off.splice(i,1); };
  R.img = (cls, n, parent, fixed)=>{ const e=R.el(cls,parent,'img'); e.alt=''; e.decoding='async'; e.draggable=false; e.src=R.url(n,fixed); R.imgs.push(e); return e; };
  R.load = (n, fixed, cb)=>{ const e=new Image(); e.decoding='async'; e.onload=()=>{ e.onload=null; if(!R.alive)return; e._ok=true; if(cb)cb(e); if(R.frame&&R.W)R.frame(R.t,0); }; e.src=R.url(n,fixed); R.imgs.push(e); return e; };
  R.on = (t,ev,fn)=>{ t.addEventListener(ev,fn,{passive:true}); R.offs.push(()=>t.removeEventListener(ev,fn)); };
  R.box = (e,x,y,w,h)=>{ const s=e.style; s.left=x+'px'; s.top=y+'px'; if(w!=null)s.width=w+'px'; if(h!=null)s.height=h+'px'; };
  R.root = document.createElement('div'); R.root.className=ID+'-root'; host.appendChild(R.root);
  // stage space = native source pixels: 1280x720 desktop, 720x1280 mobile
  R.SW=R.mobile?720:1280; R.SH=R.mobile?1280:720;
  R.bg = ()=>{ R.bgEl=R.img('bg','bg'); };
  // place source point (sx,sy) as close as possible to viewport fraction (tx,ty) while covering
  R.cover = (sx,sy,tx,ty,zoom)=>{ const k=Math.max(R.W/R.SW,R.H/R.SH)*(zoom||1), w=R.SW*k, h=R.SH*k;
    const x=clamp(R.W*tx-sx*k,R.W-w,0), y=clamp(R.H*ty-sy*k,R.H-h,0); R.box(R.bgEl,x,y,w,h); return R.st={x,y,w,h,k}; };
  // one reduced-resolution canvas carries every animated layer and overlay
  R.canvas = (scale)=>{ const c=R.el('cv',null,'canvas'); c._s=scale||1; R.cv=c; R.g=c.getContext('2d'); return c; };
  R.fitCanvas = ()=>{ const s=R.cv._s; R.cv.width=Math.round(R.W*s); R.cv.height=Math.round(R.H*s); R.kx=R.cv.width/R.W; R.ky=R.cv.height/R.H; R.reset(R.g); };
  R.reset = g=>{ g.setTransform(R.kx,0,0,R.ky,0,0); g.globalAlpha=1; };
  R.clear = ()=>{ const g=R.g; g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.clearRect(0,0,R.cv.width,R.cv.height); R.reset(g); return g; };
  R.full = (c,a)=>{ const g=R.g; g.setTransform(1,0,0,1,0,0); g.globalAlpha=a==null?1:a; g.drawImage(c,0,0); R.reset(g); };
  // offscreen layer in CSS px, same resolution as the main canvas
  R.layer = fn=>{ const c=R.mk(R.cv.width,R.cv.height), g=c.getContext('2d'); R.reset(g); fn(g); return c; };
  // pre-scaled copy of an image
  R.scaled = (im,w,h,a)=>{ const c=R.mk(w*R.kx,h*R.ky), g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.globalAlpha=a==null?1:a; g.drawImage(im,0,0,c.width,c.height); return c; };
  // CSS-equivalent gradients, stops [[pos,'rgba'],...]
  const stops=(gr,st)=>{ st.forEach(s=>gr.addColorStop(s[0],s[1])); return gr; };
  R.radial = (g,x,y,w,h,cx,cy,rx,ry,st)=>{ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.translate(x+cx,y+cy); g.scale(rx,ry);
    g.fillStyle=stops(g.createRadialGradient(0,0,0,0,0,1),st); g.fillRect(-cx/rx,-cy/ry,w/rx,h/ry); g.restore(); };
  R.glow = (g,x,y,w,h,st)=>R.radial(g,x,y,w,h,w/2,h/2,w/2,h/2,st);
  // radial-gradient(ellipse at fx fy, ...) farthest-corner
  R.vig = (g,fx,fy,st)=>{ const W=R.W,H=R.H; R.radial(g,0,0,W,H,fx*W,fy*H,Math.max(fx,1-fx)*W*Math.SQRT2,Math.max(fy,1-fy)*H*Math.SQRT2,st); };
  R.linear = (g,deg,st)=>{ const W=R.W,H=R.H,a=deg*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),L=(Math.abs(W*dx)+Math.abs(H*dy))/2;
    g.fillStyle=stops(g.createLinearGradient(W/2-dx*L,H/2-dy*L,W/2+dx*L,H/2+dy*L),st); g.fillRect(0,0,W,H); };
  R.sprite = (rgb, size, hard)=>{ size=size||32; const c=document.createElement('canvas'); c.width=c.height=size; const g=c.getContext('2d'), h=size/2;
    const gr=g.createRadialGradient(h,h,0,h,h,h); gr.addColorStop(0,'rgba('+rgb+',1)'); gr.addColorStop(hard||.3,'rgba('+rgb+',.55)'); gr.addColorStop(1,'rgba('+rgb+',0)');
    g.fillStyle=gr; g.fillRect(0,0,size,size); return c; };
  // soft light shaft sprite, origin at left-middle, widening to the right
  const beamCache={};
  R.beamSpr = (rgb)=>{ if(beamCache[rgb])return beamCache[rgb];
    const w=192,h=48,c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d'), d=g.createImageData(w,h), col=rgb.split(',').map(Number);
    for(let x=0;x<w;x++){ const u=x/(w-1), along=Math.min(1,u/0.12)*Math.pow(1-u,.9), spread=.22+.78*u;
      for(let y=0;y<h;y++){ const v=(y/(h-1)*2-1)/spread, a=Math.exp(-v*v*4.2)*along, i=(y*w+x)*4;
        d.data[i]=col[0];d.data[i+1]=col[1];d.data[i+2]=col[2];d.data[i+3]=Math.round(a*255); } }
    g.putImageData(d,0,0); return beamCache[rgb]=c; };
  R.beams = defs=>({ list:defs.map((d,i)=>Object.assign({x:0,y:0,ph:i*1.9},d)) });
  R.beamColor = (B,rgb)=>{ B.spr=R.beamSpr(rgb); };
  // angle in degrees, 0 = pointing right, 90 = down; coordinates in stage space
  R.beamFrame = (B,t,gain,shift)=>{ const g=R.g,s=R.st,k=s.k,qx=R.kx,qy=R.ky;
    for(const b of B.list){ const sp=b.sp||.5, br=.5+.5*Math.sin(t*sp+b.ph), a=(b.ang+(shift||0)+Math.sin(t*sp*.6+b.ph*1.3)*(b.sway||1.5))*Math.PI/180, co=Math.cos(a)*k, si=Math.sin(a)*k;
      g.setTransform(co*qx,si*qy,-si*qx,co*qy,(s.x+b.x*k)*qx,(s.y+b.y*k)*qy); g.globalAlpha=clamp(b.a*gain*((R.mobile?.6:.45)+(R.mobile?.4:.55)*br),0,1);
      const h=b.wid*(.9+.2*br); g.drawImage(B.spr,0,-h/2,b.len,h); }
    R.reset(g); };
  // per-phase baked overlays with a 1.2s eased cross-fade (same as the former CSS transition)
  // bake(g, tintFn): tintFn paints the current (blended) tint
  R.fader = (bake)=>{ const F={w:{},cur:null,c:null,dirty:true};
    F.set=p=>{ if(F.cur===null||R.reduced){ for(const n in PHASES)F.w[n]=n===p?1:0; } F.cur=p; F.dirty=true; };
    F.drop=()=>{ F.dirty=true; };
    F.step=dt=>{ const d=dt/1.2; for(const n in F.w){ const o=F.w[n]; F.w[n]=n===F.cur?Math.min(1,o+d):Math.max(0,o-d); if(F.w[n]!==o)F.dirty=true; } };
    F.ease=n=>{ const u=F.w[n]||0; return u*u*(3-2*u); };
    const tint=g=>{ for(const n in F.w){ const a=F.ease(n); if(a<=0)continue; g.globalAlpha=a; R.tintFill(g,n); } g.globalAlpha=1; };
    F.draw=()=>{ if(F.dirty||!F.c){ R.free(F.c); F.c=R.layer(g=>bake(g,tint)); F.dirty=false; } R.full(F.c); };
    return F; };
  R.tintFill = (g,n)=>{ const T=PHASES[n].tint; R.linear(g,T[0],[[0,T[1]],[1,T[2]]]); };
  function layout(){ R.W=host.clientWidth||innerWidth; R.H=host.clientHeight||innerHeight; R.fitCanvas(); R.layout(); R.frame(R.t,0); }
  function tick(now){ R.raf=0; if(!R.alive||document.hidden)return; const dt=R.last?Math.min(.05,(now-R.last)/1000):0; R.last=now; R.t+=dt; R.frame(R.t,dt); R.raf=requestAnimationFrame(tick); }
  function start(){ if(!R.reduced&&R.alive&&!R.raf&&!document.hidden){ R.last=0; R.raf=requestAnimationFrame(tick);} }
  function stop(){ if(R.raf)cancelAnimationFrame(R.raf); R.raf=0; }
  R.run = (n)=>{ host.dataset.particles=String(n); layout(); R.on(window,'resize',layout);
    if(!R.reduced){ R.on(document,'visibilitychange',()=>document.hidden?stop():start()); start(); } };
  R.destroy = ()=>{ R.alive=false; stop(); R.offs.forEach(f=>f()); R.offs=[]; R.imgs.forEach(i=>{i.onload=null;i.onerror=null;}); R.imgs=[];
    R.off.forEach(c=>{c.width=c.height=0;}); R.off=[]; R.root.querySelectorAll('canvas').forEach(c=>{c.width=c.height=0;}); R.root.remove(); delete host.dataset.particles; };
  return R;
}
const PHASES={
  morning:{c:'255,236,200',gain:1,  shift:0,  tint:[200,'rgba(80,64,42,.08)','rgba(30,30,20,.04)'], p:'215,232,236'},
  noon:   {c:'240,248,255',gain:1.05,shift:-7,tint:[180,'rgba(40,56,64,.07)','rgba(20,30,40,.05)'],  p:'220,236,240'},
  dusk:   {c:'255,180,130',gain:.9, shift:6,  tint:[200,'rgba(90,42,24,.26)','rgba(28,14,26,.32)'], p:'230,215,205'},
  night:  {c:'150,185,255',gain:.75,shift:-3, tint:[200,'rgba(16,34,80,.38)','rgba(6,14,40,.42)'],   p:'170,195,235'}
};
function build(R,ctx){
  const m=R.mobile;
  // geometry in source pixels
  const G=m?{box:[295,252,425,1100],cx:360,top:270,base:1080,hw:40,u:1.9}:{box:[585,98,705,600],cx:645,top:110,base:585,hw:36,u:1};
  const u=G.u;
  R.bg();
  const B=R.beams(m?[{x:760,y:300,ang:128,len:1000,wid:240,a:.36,sp:.7,sway:3},{x:800,y:480,ang:132,len:1000,wid:170,a:.36,sp:.85,sway:3},{x:620,y:150,ang:124,len:1000,wid:220,a:.3,sp:.65,sway:3}]
    :[{x:760,y:-80,ang:124,len:640,wid:150,a:.26,sp:.45},{x:850,y:-90,ang:127,len:700,wid:100,a:.28,sp:.58},
    {x:660,y:-80,ang:122,len:580,wid:120,a:.2,sp:.5},{x:520,y:-90,ang:122,len:520,wid:110,a:.16,sp:.4}]);
  R.canvas(m?1:.6);
  let mist=null; R.load('mist',true,i=>mist=i);
  const I={}; const rebake=()=>{ if(R.W)build2(); };
  ['ripple','flow1','flow2','foam'].forEach(n=>I[n]=R.load(n,true,rebake)); I.mask=R.load('mask',false,rebake);
  const F=R.fader((g,tint)=>{ R.vig(g,.6,.5,[[.45,'rgba(4,12,14,.08)'],[1,m?'rgba(4,12,14,.4)':'rgba(4,12,14,.55)']]); tint(g); });
  let ph=Object.prototype.hasOwnProperty.call(PHASES,ctx.phase)?ctx.phase:'morning', P0=PHASES[ph], gain=P0.gain, shift=P0.shift, spr;
  const NM=m?7:14, ND=m?26:52, mist_=[], drops=[];
  const newMist=(p,init)=>{ p.life=rnd(5,9); p.age=init?rnd(0,p.life):0; p.x=G.cx+rnd(-30,30)*u; p.y=G.base-rnd(0,25)*u; p.vx=rnd(-24,24)*u; p.vy=rnd(-28,-12)*u; p.s=rnd(60,110)*u; return p; };
  function step(p,dt){ p.age+=dt; p.vy+=170*u*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; }
  const newDrop=(p,init)=>{ const side=Math.random()<.5?-1:1;
    if(Math.random()<.6){ p.x=G.cx+rnd(-35,35)*u; p.y=G.base-rnd(0,20)*u; p.vx=rnd(-120,120)*u; p.vy=rnd(-200,-90)*u; }
    else { p.y=rnd(G.top+(m?250:40),G.base-100*u); p.x=G.cx+side*G.hw; p.vx=side*rnd(20,80)*u; p.vy=rnd(0,60)*u; }
    p.life=rnd(1.1,2.2); p.age=0; p.r=m?rnd(2,3.4):rnd(1.3,2.8); if(init){ step(p,rnd(0,p.life)*.6);} return p; };
  for(let i=0;i<NM;i++)mist_.push(newMist({},true));
  for(let i=0;i<ND;i++)drops.push(newDrop({},true));
  R.setPhase=(p)=>{ ph=p; P0=PHASES[p]; R.beamColor(B,P0.c); spr=R.sprite(P0.p,32,.45); F.set(p);
    if(R.reduced){gain=P0.gain;shift=P0.shift;} };
  let RG=[];
  const wrap=(v,n)=>((v%n)+n)%n;
  const region=(x,y,w,h,mask,tiles)=>{ const s=R.st,k=s.k, c=R.mk(w*k*R.kx,h*k*R.ky), g=c.getContext('2d'), fx=c.width/(w*k), fy=c.height/(h*k);
    const mk=R.mk(c.width,c.height), mg=mk.getContext('2d');
    if(mask==='img'){ if(I.mask._ok)mg.drawImage(I.mask,0,0,c.width,c.height); }
    else R.radial(mg,0,0,c.width,c.height,c.width/2,c.height*mask[0],c.width/2,c.height*mask[0],[[mask[1],'#000'],[1,'rgba(0,0,0,0)']]);
    const T=[]; for(const d of tiles){ const im=I[d[0]]; if(!im._ok)continue; const tw=Math.round(d[2]),th=Math.round(d[3]);
      const t=R.mk(tw*fx,th*fy), tg=t.getContext('2d'); tg.globalAlpha=d[1]; tg.drawImage(im,0,0,t.width,t.height);
      const big=R.mk(t.width*(Math.ceil(c.width/t.width)+1),t.height*(Math.ceil(c.height/t.height)+1)), bg=big.getContext('2d');
      bg.fillStyle=bg.createPattern(t,'repeat'); bg.fillRect(0,0,big.width,big.height); R.free(t);
      T.push({c:big,tw:big.width/(Math.ceil(c.width/Math.max(1,Math.round(tw*fx)))+1),th:big.height/(Math.ceil(c.height/Math.max(1,Math.round(th*fy)))+1),w0:tw,h0:th,vx:d[4],vy:d[5]}); }
    RG.push({c,g,mk,T,x:Math.round((s.x+x*k)*R.kx),y:Math.round((s.y+y*k)*R.ky)}); };
  const build2=()=>{ RG.forEach(r=>{ R.free(r.c); R.free(r.mk); r.T.forEach(o=>R.free(o.c)); }); RG=[];
    const q=R.st.k*u, b=G.box;
    region(G.cx-260*u,G.base,520*u,130*u,[.35,.3],[['ripple',.35,400*q,160*q,-8*q,10*q],['ripple',.25,300*q,120*q,10*q,14*q]]);
    region(b[0],b[1],b[2]-b[0],b[3]-b[1],'img',[['flow1',m?1:.85,130*q,520*q,0,360*q],['flow2',m?.9:.7,160*q,380*q,0,560*q]]);
    region(G.cx-120*u,G.base-40*u,240*u,80*u,[.5,.35],[['foam',m?.7:.55,200*q,100*q,-14*q,-22*q],['foam',m?.6:.45,150*q,75*q,18*q,-30*q]]); };
  R.layout=()=>{ R.cover(G.cx,R.SH/2,m?.5:.48,.5); build2(); F.drop(); };
  let acc=0,lastT=-1;
  R.frame=(t,dt)=>{ acc+=dt; if(dt&&t-lastT<.03)return; lastT=t; dt=acc; acc=0;
    const e=Math.min(1,dt*2.5); gain+=(P0.gain-gain)*e; shift+=(P0.shift-shift)*e; F.step(dt);
    const g=R.clear(),s=R.st,k=s.k; g.setTransform(1,0,0,1,0,0);
    for(const r of RG){ const q=r.g; q.clearRect(0,0,r.c.width,r.c.height);
      for(const o of r.T)q.drawImage(o.c,(wrap(t*o.vx,o.w0)/o.w0-1)*o.tw,(wrap(t*o.vy,o.h0)/o.h0-1)*o.th);
      q.globalCompositeOperation='destination-in'; q.drawImage(r.mk,0,0); q.globalCompositeOperation='source-over';
      g.drawImage(r.c,r.x,r.y); }
    F.draw();
    R.beamFrame(B,t,gain,shift);
    for(const p of mist_){ p.age+=dt; if(p.age>p.life)newMist(p,false); if(!mist)continue;
      const v=p.age/p.life, r=p.s*(.6+v*1.1)*k, x=s.x+(p.x+p.vx*p.age)*k, y=s.y+(p.y+p.vy*p.age)*k;
      g.globalAlpha=Math.sin(Math.PI*v)*(m?.3:.2); g.drawImage(mist,x-r,y-r,r*2,r*2); }
    g.strokeStyle='rgba('+P0.p+',1)'; g.lineCap='round';
    for(const p of drops){ step(p,dt); if(p.age>p.life||(p.y>G.base+15*u&&p.vy>0))newDrop(p,false);
      const v=p.age/p.life, x=s.x+p.x*k, y=s.y+p.y*k, r=m?p.r:p.r*Math.max(.8,k*.9), a=Math.sin(Math.PI*v)*(m?.9:.6);
      g.globalAlpha=a*.45; g.lineWidth=r*.6; g.beginPath(); g.moveTo(x,y); g.lineTo(x-p.vx*.035*k,y-p.vy*.035*k); g.stroke();
      g.globalAlpha=a; g.drawImage(spr,x-r,y-r,r*2,r*2); }
    g.globalAlpha=1; };
  document.documentElement.setAttribute('data-yl9-phase',ph);
  R.setPhase(ph); R.run(NM+ND);
}
const M = {
  mount(host, ctx){ if(S)M.unmount(); const R=runtime(host,ctx); S=R; try{ build(R,ctx||{}); }catch(e){ M.unmount(); throw e; } },
  unmount(){ if(S){ const R=S; S=null; R.destroy(); } }
};
M.setPhase = function(p){ if(!S||!Object.prototype.hasOwnProperty.call(PHASES,p))return; document.documentElement.setAttribute('data-yl9-phase',p); S.setPhase(p); S.frame(S.t,0); };
window.YL9[ID]=M;
})();
