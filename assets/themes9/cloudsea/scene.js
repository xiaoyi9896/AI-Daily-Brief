(function(){ 'use strict';
window.YL9 = window.YL9 || {};
const ID = 'cloudsea';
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
function build(R){
  const m=R.mobile; R.bg();
  const SX=m?609:1061, SY=m?513:207;
  const A={far:960/140,mid:960/240,near:960/260};
  // [name, top, height, speed (stage px/s), opacity]
  const defs=m?[['far',500,190,12,.9],['mid',640,330,24,.92],['near',880,410,40,.96]]:[['far',200,170,6,.85],['mid',300,270,12,.9],['near',450,280,22,.95]];
  const layers=defs.map(d=>{ const l={top:d[1],h:d[2],tw:d[2]*A[d[0]],v:d[3],a:d[4],c:null}; l.im=R.load(d[0],false,()=>{ if(R.W)bake(l); }); return l; });
  const bake=l=>{ R.free(l.c); l.c=null; if(!l.im._ok)return; const t=R.scaled(l.im,l.px,l.hh,l.a), n=Math.ceil(R.cv.width/t.width)+1;
    l.c=R.mk(t.width*n,t.height); const g=l.c.getContext('2d'); for(let i=0;i<n;i++)g.drawImage(t,i*t.width,0); l.tw2=t.width; R.free(t); };
  const L=m?.85:1.1, G=m?1.3:1.15;
  const B=R.beams([[196,950,130,.30],[188,1200,100,.36],[179,1300,100,.38],[170,1250,130,.38],[160,1100,150,.36],[149,950,160,.32],[137,800,160,.26]]
    .map((d,i)=>({x:SX,y:SY,ang:d[0]-(m?8:0),len:d[1]*L,wid:d[2]*(m?1.2:1),a:d[3]*G,sp:.5+(i%3)*.1+(m?.2:0),sway:m?3.5:2.2})));
  R.beamColor(B,'255,190,150');
  R.canvas(m?1:.5);
  // floaters: sparse golden dawn light dust drifting along the sunbeams (from the right), plus an occasional small distant bird flock
  const dustSpr=R.sprite('255,216,150',32,.32);
  const N=m?14:28, P=[];
  const beamAng=()=>{ const b=B.list[(Math.random()*B.list.length)|0]; return (b.ang-(m?0:0))*Math.PI/180; };
  const mkDust=(p,init)=>{ const a=beamAng()+rnd(-.04,.04); p.dx=Math.cos(a); p.dy=Math.sin(a); p.v=(m?rnd(14,26):rnd(10,20));
    p.r=m?rnd(2.0,3.6):rnd(1.7,3.2); p.ph=rnd(0,TAU); p.f=rnd(.6,1.6);
    if(init){ p.x=rnd(0,1.05); p.y=rnd(.02,.9); } else { p.x=rnd(.92,1.08); p.y=rnd(.02,.62); } return p; };
  for(let i=0;i<N;i++)P.push(mkDust({},true));
  const flock={next:rnd(4,8),cur:null};
  const birdSpr=(()=>{ // 3 wing poses of a tiny distant bird silhouette (shallow "m" gull shape)
    const out=[]; for(const pose of [-1,0,1]){ const c=document.createElement('canvas'); c.width=48; c.height=24; const g=c.getContext('2d');
      g.strokeStyle='rgba(46,34,58,1)'; g.lineWidth=2.2; g.lineCap='round'; g.beginPath();
      const wy=pose<0?5:pose>0?17:10; g.moveTo(4,wy); g.quadraticCurveTo(14,pose<0?9:pose>0?8:12,24,13); g.quadraticCurveTo(34,pose<0?9:pose>0?8:12,44,wy); g.stroke(); out.push(c); }
    return out; })();
  let over=null, glow=null, gb;
  const V=a=>'rgba(10,14,32,'+a+')';
  R.layout=()=>{
    // desktop: lift the sun into the band between the header and the hero image
    const s=m?R.cover(SX,SY,.8,.46,1.15):R.cover(SX,SY,.8,.2,1.22), k=s.k;
    layers.forEach(l=>{ l.px=Math.ceil(l.tw*k); l.hh=l.h*k; l.y=s.y+l.top*k; bake(l); });
    R.free(over); R.free(glow);
    over=R.layer(g=>{ const h=s.h-SY*k; R.radial(g,s.x,s.y+SY*k,s.w,h,0,h*.7,s.w*.75,h*.7,[[0,'rgba(12,18,44,.5)'],[.5,'rgba(14,20,48,.28)'],[1,'rgba(14,20,48,0)']]);
      R.glow(g,s.x+(SX-600)*k,s.y+(SY-200)*k,1200*k,500*k,[[0,'rgba(255,150,110,.10)'],[1,'rgba(255,140,130,0)']]); });
    gb=[s.x+(SX-380)*k,s.y+(SY-220)*k,760*k,440*k];
    glow=R.mk(gb[2]*R.kx,gb[3]*R.ky); R.glow(glow.getContext('2d'),0,0,glow.width,glow.height,[[0,'rgba(255,200,150,.2)'],[.35,'rgba(255,160,120,.08)'],[1,'rgba(255,140,130,0)']]);
    R.free(vig); vig=R.layer(g=>{ if(m)R.linear(g,180,[[0,V(.05)],[.5,V(.18)],[1,V(.12)]]); else { R.linear(g,180,[[0,V(.2)],[.5,V(.12)],[1,V(.2)]]); R.vig(g,.6,.5,[[.55,V(0)],[1,V(.5)]]); } });
    lastT=-1; };
  let acc=0,lastT=-1,vig=null;
  R.frame=(t,dt)=>{ acc+=dt; if(dt&&t-lastT<.03)return; lastT=t; dt=acc; acc=0;
    const g=R.clear(); g.setTransform(1,0,0,1,0,0);
    for(const l of layers){ if(!l.c)continue; const o=((t*l.v*R.st.k)%l.px)/l.px*l.tw2; g.drawImage(l.c,-o,Math.round(l.y*R.ky)); }
    R.full(over);
    g.globalAlpha=.75+.25*Math.sin(t*.45); g.drawImage(glow,gb[0],gb[1],gb[2],gb[3]); g.globalAlpha=1;
    R.beamFrame(B,t,1,0);
    // birds fly over the distant clouds, drawn before the vignette so they stay soft
    if(!R.reduced){
      if(!flock.cur&&t>=flock.next){ const n=3+((Math.random()*3)|0), dir=Math.random()<.6?-1:1, birds=[];
        for(let i=0;i<n;i++)birds.push({ox:-i*rnd(16,30)*(m?.7:1)*(dir<0?-1:1)+(i?rnd(-6,6):0), oy:i*rnd(-7,9)*(m?.8:1)+(i%2?6:-3), ph:rnd(0,TAU), fs:rnd(5.5,7.5)});
        flock.cur={t0:t,dir,birds,y:rnd(.09,.22),v:(m?rnd(20,28):rnd(34,46)),dur:0,x0:dir<0?1.08:-.08}; }
    }
    R.full(vig);
    // golden light dust: drifts along the beam direction, glints
    for(const p of P){ if(!R.reduced){ p.x+=p.dx*p.v*dt/R.W; p.y+=p.dy*p.v*dt/R.H; }
      if(p.x<-.05||p.y<-.05||p.y>1.02) mkDust(p,false);
      const sun=Math.max(0,Math.min(1,(p.x-.25)/.7)); const gl=.5+.5*Math.sin(t*p.f+p.ph);
      g.globalAlpha=(.14+.56*gl*gl*gl)*(.3+.7*sun)*(m?1.1:1);
      const r=p.r*(1+.35*gl); g.drawImage(dustSpr,p.x*R.W-r*1.6,p.y*R.H-r*1.6,r*3.2,r*3.2); }
    const fk=flock.cur;
    if(fk&&!R.reduced){ const el=t-fk.t0; const x=fk.x0*R.W+fk.dir*fk.v*el;
      if((fk.dir<0&&x<-.12*R.W)||(fk.dir>0&&x>1.12*R.W)){ flock.cur=null; flock.next=t+rnd(20,40); }
      else { const bs=m?.8:1;
        for(const b of fk.birds){ const ph=(t*b.fs+b.ph)%TAU, w=Math.sin(ph); const pose=w>.45?0:w<-.45?2:1;
          const bx=x+b.ox, by=fk.y*R.H+b.oy+Math.sin(t*.8+b.ph)*2.5, sz=(m?13:17)*bs*1.25;
          g.globalAlpha=m?.55:.6; g.save(); g.translate(bx,by); if(fk.dir>0)g.scale(-1,1);
          g.drawImage(birdSpr[pose],-sz/2,-sz/4,sz,sz/2); g.restore(); } } }
    g.globalAlpha=1; };
  R.run(N);
}

const M = {
  mount(host, ctx){ if(S)M.unmount(); const R=runtime(host,ctx); S=R; try{ build(R,ctx||{}); }catch(e){ M.unmount(); throw e; } },
  unmount(){ if(S){ const R=S; S=null; R.destroy(); } }
};
window.YL9[ID]=M;
})();
