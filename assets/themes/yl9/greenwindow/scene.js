(function(){ 'use strict';
window.YL9 = window.YL9 || {};
const ID = 'greenwindow';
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
  morning:{c:'255,226,170',gain:1,  shift:0,  tint:[135,'rgba(90,66,30,.10)','rgba(60,50,20,.04)']},
  noon:   {c:'255,246,220',gain:1.05,shift:9, tint:[180,'rgba(50,66,60,.08)','rgba(20,40,30,.06)']},
  dusk:   {c:'255,168,108',gain:.95,shift:-8, tint:[135,'rgba(100,44,18,.26)','rgba(36,14,22,.30)']},
  night:  {c:'160,190,255',gain:.75,shift:4,  tint:[135,'rgba(18,36,84,.40)','rgba(8,16,44,.42)']}
};
function build(R,ctx){
  const m=R.mobile; R.bg();
  const B=R.beams(m?[
    {x:60,y:120,ang:62,len:1300,wid:240,a:.42,sp:.7,sway:3},{x:150,y:60,ang:64,len:1400,wid:170,a:.46,sp:.85,sway:3},
    {x:-60,y:300,ang:58,len:1300,wid:240,a:.4,sp:.65,sway:3},{x:240,y:80,ang:66,len:1300,wid:160,a:.38,sp:.8,sway:3},
    {x:-80,y:560,ang:56,len:1100,wid:220,a:.36,sp:.75,sway:3}]:[
    {x:150,y:-40,ang:52,len:900,wid:170,a:.30,sp:.5},{x:230,y:-50,ang:55,len:1000,wid:120,a:.34,sp:.62},
    {x:290,y:-30,ang:50,len:850,wid:200,a:.24,sp:.45},{x:360,y:-60,ang:57,len:950,wid:110,a:.28,sp:.55},
    {x:440,y:-60,ang:54,len:800,wid:150,a:.20,sp:.4}]);
  R.canvas(m?1:.6);
  // foliage that sways
  const I={}; const rebake=()=>{ if(R.W)bake(); };
  ['vine','fern','rail','sill','sash-l','sash-r'].forEach(n=>I[n]=R.load(n,false,rebake)); I.curtain=R.load('curtain',true,rebake);
  const fol=[['vine',0,0,.0,1.8,.7],['vine',1,0,2.1,1.5,.55],['fern',0,1,1.0,1.1,.8],['fern',1,1,3.3,1.2,.65]].map(d=>({n:d[0],flip:d[1],low:d[2],ph:d[3],amp:d[4],sp:d[5],ar:d[0]==='vine'?754/894:642/954}));
  const cur=[0,1].map(i=>({i}));
  let vig=null,glow=null,gb,top=0,bot=0,sw=0,sh=0,sy=0;
  const F=R.fader((g,tint)=>{ const W=R.W,H=R.H;
    // inset 0 0 60px 20px rgba(4,10,6,.55)
    const O=4000; g.save(); g.shadowColor='rgba(4,10,6,.55)'; g.shadowBlur=60*R.kx; g.shadowOffsetX=O*R.kx; g.fillStyle='#000';
    g.beginPath(); g.rect(-O-500,-500,W+1000,H+1000); g.rect(-O+20,20,W-40,H-40); g.fill('evenodd'); g.restore();
    if(I.rail._ok)g.drawImage(I.rail,0,0,W,top); if(I.sill._ok)g.drawImage(I.sill,0,H-bot,W,bot);
    g.save(); if(m){ g.beginPath(); g.rect(0,sy+sh*28/700,W,sh*(1-72/700)); g.clip(); }
    if(I['sash-l']._ok)g.drawImage(I['sash-l'],0,sy,sw,sh); if(I['sash-r']._ok)g.drawImage(I['sash-r'],W-sw,sy,sw,sh); g.restore();
    tint(g); });
  const bake=()=>{ const seen={}; fol.forEach(f=>{ if(!f.c0&&f.c)R.free(f.c); }); fol.forEach(f=>{ f.c=null; f.c0=false; if(!I[f.n]._ok)return; if(seen[f.n]){f.c=seen[f.n];f.c0=true;} else f.c=seen[f.n]=R.scaled(I[f.n],f.w,f.h); });
    R.free(cur[0].c); cur[0].c=cur[1].c=I.curtain._ok?R.scaled(I.curtain,cur[0].w,cur[0].h,m?.275:.5):null; F.drop(); };
  let ph=Object.prototype.hasOwnProperty.call(PHASES,ctx.phase)?ctx.phase:'morning', P0=PHASES[ph], gain=P0.gain, shift=P0.shift, spr;
  const N=m?20:40, P=[];
  const spawn=(p,init)=>{ p.b=B.list[(Math.random()*B.list.length)|0]; p.u=init?rnd(.1,.8):rnd(.08,.3); p.o=rnd(-.35,.35); p.r=m?rnd(3,6):rnd(1.6,3.8); p.v=m?rnd(.02,.04):rnd(.008,.02); p.ph=rnd(0,TAU); p.f=rnd(.6,1.6); return p; };
  for(let i=0;i<N;i++)P.push(spawn({},true));
  R.setPhase=(p)=>{ ph=p; P0=PHASES[p]; R.beamColor(B,P0.c); spr=R.sprite(P0.c); F.set(p);
    if(R.reduced){gain=P0.gain;shift=P0.shift;} };
  R.layout=()=>{ const W=R.W,H=R.H, s=R.cover(R.SW/2,R.SH/2,.5,.5,1.04), k=s.k;
    gb=[s.x-160*k,s.y+(m?-60:-200)*k,760*k,640*k];
    R.free(glow); glow=R.mk(gb[2]*R.kx,gb[3]*R.ky); R.glow(glow.getContext('2d'),0,0,glow.width,glow.height,[[0,'rgba(255,220,150,.14)'],[1,'rgba(255,220,150,0)']]);
    R.free(vig); vig=R.layer(g=>R.vig(g,.45,.45,[[.4,'rgba(6,16,10,.18)'],[1,'rgba(6,16,10,.55)']]));
    // frame geometry: source sash is 172x700, top rail 28/700, sill 44/700
    sw=m?Math.round(clamp(W*.09,28,44)):Math.round(clamp(H*.19,100,W*.12));
    top=Math.round(H*28/700*(m?.55:1)); bot=Math.round(H*44/700*(m?.5:1));
    sh=m?(H-top-bot)/ (1-72/700):H; sy=m?top-sh*28/700:0;
    fol.forEach(f=>{ const w=(f.low?(m?W*.62:Math.min(W*.3,H*.52)):(m?W*.6:Math.min(W*.27,H*.5))), h=w*f.ar;
      f.w=w; f.h=h; f.x=f.flip?W-w+w*.04-sw*.3:-w*.04+sw*.3; f.y=f.low?H-h+h*.06-bot*.5:-h*.03+top*.3; });
    cur.forEach(c=>{ const w=m?W*.16:Math.min(W*.13,220); c.w=w; c.h=H-top*.6-bot*.6; c.x=c.i?W-w-sw*.15:sw*.15; c.y=top*.6; });
    bake();
  };
  const GO={morning:1,noon:1,dusk:.8,night:.35}, RAD=Math.PI/180;
  let acc=0,lastT=-1;
  R.frame=(t,dt)=>{ acc+=dt; if(dt&&t-lastT<.03)return; lastT=t; dt=acc; acc=0;
    const e=Math.min(1,dt*2.5), tt=m?t*1.5:t; gain+=(P0.gain-gain)*e; shift+=(P0.shift-shift)*e; F.step(dt);
    const g=R.clear(),s=R.st; let go=0; for(const n in GO)go+=GO[n]*F.ease(n);
    g.globalAlpha=clamp(go,0,1); g.drawImage(glow,gb[0],gb[1],gb[2],gb[3]); g.globalAlpha=1;
    for(const f of fol){ if(!f.c)continue; const a=(Math.sin(tt*f.sp+f.ph)+.4*Math.sin(tt*f.sp*2.3+f.ph*2))*f.amp*(m?2.2:1)*RAD, ox=f.low?f.w*.1:0, oy=f.low?f.h:0;
      g.save(); g.translate(f.flip?f.x+f.w:f.x,f.y); if(f.flip)g.scale(-1,1); g.translate(ox,oy); g.rotate(a); g.transform(1,0,Math.tan(a*.5),1,0,0);
      g.drawImage(f.c,-ox,-oy,f.w,f.h); g.restore(); }
    R.full(vig);
    for(const p of P){ p.u+=p.v*dt; if(p.u>.85)spawn(p,false);
      const b=p.b, an=(b.ang+shift)*Math.PI/180, d=p.u*b.len, o=p.o*b.wid*(.3+p.u)+Math.sin(t*.7+p.ph)*6;
      const x=s.x+(b.x+Math.cos(an)*d-Math.sin(an)*o)*s.k, y=s.y+(b.y+Math.sin(an)*d+Math.cos(an)*o)*s.k;
      g.globalAlpha=clamp(((m?.5:.3)+.5*(.5+.5*Math.sin(t*p.f+p.ph)))*Math.sin(Math.PI*clamp((p.u-.05)/.8,0,1))*gain,0,1);
      g.drawImage(spr,x-p.r,y-p.r,p.r*2,p.r*2); }
    g.globalAlpha=1;
    for(const c of cur){ if(!c.c)continue; const a=Math.sin(t*.6+c.i*2)+.3*Math.sin(t*1.3+c.i);
      g.save(); g.translate(c.i?c.x+c.w:c.x,c.y); if(c.i)g.scale(-1,1); g.transform(1,0,Math.tan(a*(m?3:1.6)*RAD),1,0,0); g.scale(1+a*.04,1); g.drawImage(c.c,0,0,c.w,c.h); g.restore(); }
    R.beamFrame(B,t,m?gain*.85:gain,shift);
    F.draw(); };
  document.documentElement.setAttribute('data-yl9-phase',ph);
  R.setPhase(ph); R.run(N);
}

const M = {
  mount(host, ctx){ if(S)M.unmount(); const R=runtime(host,ctx); S=R; try{ build(R,ctx||{}); }catch(e){ M.unmount(); throw e; } },
  unmount(){ if(S){ const R=S; S=null; R.destroy(); } }
};
M.setPhase = function(p){ if(!S||!Object.prototype.hasOwnProperty.call(PHASES,p))return; document.documentElement.setAttribute('data-yl9-phase',p); S.setPhase(p); S.frame(S.t,0); };
window.YL9[ID]=M;
})();
