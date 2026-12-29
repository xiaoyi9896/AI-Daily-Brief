(function(){ 'use strict';
window.YL9 = window.YL9 || {};
let cleanup = null;
const TAU = Math.PI*2;
function rng(s){ return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
function el(p,tag,cls){ const e=document.createElement(tag); e.className=cls; p.appendChild(e); return e; }
function sprite(size,stops){ const c=document.createElement('canvas'); c.width=c.height=size; const g=c.getContext('2d');
  const gr=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2); stops.forEach(s=>gr.addColorStop(s[0],s[1])); g.fillStyle=gr; g.fillRect(0,0,size,size); return c; }
function cover(W,H,ar,fx,fy,zoom){ zoom=zoom||1; let w=W,h=W/ar; if(h<H){h=H;w=H*ar;} w*=zoom;h*=zoom;
  const x=Math.min(0,Math.max(W-w,W/2-fx*w)), y=Math.min(0,Math.max(H-h,H/2-fy*h)); return {x,y,w,h}; }
function place(e,r){ const s=e.style; s.left=r.x+'px'; s.top=r.y+'px'; s.width=r.w+'px'; s.height=r.h+'px'; }
function fitCanvas(c,W,H,dpr){ c.width=Math.max(1,Math.round(W*dpr)); c.height=Math.max(1,Math.round(H*dpr)); const g=c.getContext('2d'); g.setTransform(c.width/W,0,0,c.height/H,0,0); return g; }


function canvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function xform(g,k,x,y,rot,sx,sy){ const c=Math.cos(rot),s=Math.sin(rot); g.setTransform(c*sx*k,s*sx*k,-s*sy*k,c*sy*k,x*k,y*k); }
// CSS radial-gradient(ellipse at cx cy, transparent s0, color a1 at 100%) baked once, farthest-corner sizing
function vignette(W,H,cx,cy,s0,rgb,a1){ const w=192,h=Math.max(8,Math.round(192*H/W)),c=canvas(w,h),g=c.getContext('2d'),d=g.createImageData(w,h);
  const rx=Math.max(cx,1-cx)*Math.SQRT2, ry=Math.max(cy,1-cy)*Math.SQRT2;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const u=((x+.5)/w-cx)/rx,v=((y+.5)/h-cy)/ry,q=Math.min(1,Math.max(0,(Math.sqrt(u*u+v*v)-s0)/(1-s0))),i=(y*w+x)*4;
    d.data[i]=rgb[0];d.data[i+1]=rgb[1];d.data[i+2]=rgb[2];d.data[i+3]=255*a1*q; }
  g.putImageData(d,0,0); return c; }
// Brightest region of the dune, computed from the blurred luminance of the source image (normalized coords).
const SPOT={x:0.5554,y:0.6707};
function beamSprite(){
  const w=64,h=256,c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d');
  const d=g.createImageData(w,h);
  for(let y=0;y<h;y++){ const v=y/(h-1); // 0 = source, 1 = landing
    const half=.5*(1-.6*v);
    const along=Math.pow(Math.min(1,v/.5),1.5)*(.6+.4*v), end=v>.82?Math.pow(Math.max(0,(1-v)/.18),1.5):1;
    for(let x=0;x<w;x++){ const u=(x/(w-1)-.5)/half; const a=Math.max(0,1-u*u); const i=(y*w+x)*4;
      d.data[i]=255; d.data[i+1]=206; d.data[i+2]=120; d.data[i+3]=255*a*a*a*along*end; } }
  g.putImageData(d,0,0); return c; }
function build(S){
  const m=S.mobile;
  const bg=S.img(S.root,'desert-bg','bg'+(m?'-m':'')+'.webp');
  const bc=el(S.root,'canvas','desert-beams');
  const bs=beamSprite();
  const pool=sprite(128,[[0,'rgba(255,200,110,.9)'],[.4,'rgba(255,180,90,.35)'],[1,'rgba(255,170,80,0)']]);
  const R=rng(777);
  const NB=m?4:6, beams=[];
  for(let i=0;i<NB;i++){ const f=i/(NB-1); beams.push({f,w:.09+R()*.09,ph:R()*TAU,sp:.45+R()*.4,off:(f-.5)*.05,a:.15+R()*.09}); }
  const N=m?110:220, grains=[];
  for(let i=0;i<N;i++){ const low=R()<.78; const z=R();
    grains.push({x:R(),y:low?.52+Math.pow(R(),.8)*.48:.2+R()*.4,z,s:.6+z*z*1.5,v:.5+R()*.8,ph:R()*TAU,glint:R()<.15,a:(low?.14:.08)+R()*(low?.3:.14),st:.3+R()*1.2}); }
  let b,r,sx,sy,vig,wind=0; const kb=m?.7:.5; grains.sort((p,q)=>p.glint-q.glint);
  return { count:N,
    layout(){ r=cover(S.W,S.H,16/9,m?SPOT.x+.01:.5,.5,m?1.25:1.2); if(m) r.y=Math.min(0,Math.max(S.H-r.h,S.H*.72-SPOT.y*r.h)); if(!m) r.x=Math.min(0,Math.max(S.W-r.w,S.W*.42-SPOT.x*r.w)); place(bg,r); sx=r.x+SPOT.x*r.w; sy=r.y+SPOT.y*r.h;
      b=fitCanvas(bc,S.W,S.H,kb); vig=vignette(S.W,S.H,.55,.6,.5,[20,12,5],.5); },
    draw(t,dt){ const W=S.W,H=S.H,D=Math.hypot(W,H);
      b.clearRect(0,0,W,H);
      const breath=.8+.2*Math.sin(t*.7);
      for(const q of beams){
        // landing point stays pinned on the bright dune; source end sweeps along the upper-left
        const tx=sx+r.w*.03+q.off*r.w+Math.sin(t*.5+q.ph)*r.w*.006, ty=sy+q.off*r.h*.35+r.h*.06;
        const ang=(m?.95:0.62)+(q.f-.5)*(m?.7:.42)+Math.sin(t*.38+q.ph)*.045+Math.sin(t*.21)*.03; // radians above horizontal, toward left
        const len=D*1.05, wid=D*q.w*(m?1.3:1);
        const pulse=.55+.45*Math.sin(t*q.sp+q.ph);
        xform(b,kb,tx,ty,ang-Math.PI/2,1,1); // sprite +y points to landing
        b.globalAlpha=q.a*(.45+.75*pulse)*breath*(m?2.1:1);
        b.drawImage(bs,-wid/2,-len,wid,len); }
      b.setTransform(kb,0,0,kb,0,0);
      const pw=r.w*.26, ph=r.h*.2;
      b.globalAlpha=(.10+.06*Math.sin(t*.7))*(m?1.4:1); b.drawImage(pool,sx-pw/2,sy-ph/2,pw,ph); b.globalAlpha=1;
      // wind gusts
      const gust=Math.pow(.5+.5*Math.sin(t*.55),3)+.5*Math.pow(.5+.5*Math.sin(t*1.3+1),4);
      const sp=(60+gust*260)*(m?.6:1);
      wind+=dt*sp;
      b.fillStyle='#c99a62'; let lit=false; const minS=.8/kb;
      for(const q of grains){ if(q.glint&&!lit){ lit=true; b.fillStyle='#ffe2a0'; }
        const k=(.4+q.z*1.2)*q.v;
        const x=((q.x*(W+80)+wind*k)%(W+80))-40;
        const y=q.y*H+Math.sin(t*1.4+q.ph)*(4+q.z*10)-Math.sin(x*.004+q.ph)*8;
        const near=Math.max(0,1-Math.hypot(x-sx,y-sy)/(D*.3));
        const sz=q.s*(m?1.4:1), len=(.5+gust*5)*k*sz*q.st*(m?1.5:1), th=Math.max(sz,minS);
        b.globalAlpha=Math.min(.85,(q.a*(.7+gust*.4)+(q.glint?.2+near*.35:near*.12))*(m?1.9:1))*(sz/th);
        b.fillRect(x-len-sz/2,y-th/2,len+sz,th); }
      b.globalAlpha=1; b.drawImage(vig,0,0,W,H); }
  };
}

window.YL9.desert = {
  mount(host, opts){
    if(cleanup){ cleanup(); cleanup=null; }
    opts=opts||{};
    const mobile=!!opts.mobile, reduced=!!opts.reduced, base=opts.base||'assets/themes9/desert/';
    const url=n=>base+n+(opts.v?'?v='+opts.v:'');
    const root=el(host,'div','desert-root');
    let dead=false, raf=0, last=0, t=0, scene=null;
    const imgs=[];
    const img=(p,cls,n)=>{ const i=el(p,'img',cls); i.alt=''; i.decoding='async'; i.draggable=false; i.src=url(n); imgs.push(i); return i; };
    const load=n=>{ const i=new Image(); i.decoding='async'; i.onload=()=>{ if(!dead&&scene) scene.draw(t,0,true); }; i.src=url(n); imgs.push(i); return i; };
    const S={root,host,mobile,reduced,img,load,W:0,H:0};
    const size=()=>{ S.W=host.clientWidth||innerWidth; S.H=host.clientHeight||innerHeight; };
    size();
    scene=build(S);
    host.dataset.particles=String(scene.count);
    const frame=now=>{ raf=0; if(dead) return; const dt=last?Math.min(0.05,Math.max(0,(now-last)/1000)):0; last=now; t+=dt; scene.draw(t,dt); raf=requestAnimationFrame(frame); };
    const start=()=>{ if(!reduced&&!dead&&!raf&&!document.hidden){ last=0; raf=requestAnimationFrame(frame); } };
    const stop=()=>{ if(raf){ cancelAnimationFrame(raf); raf=0; } };
    const onVis=()=>{ document.hidden?stop():start(); };
    const onResize=()=>{ if(dead) return; const w=S.W,h=S.H; size(); if(w===S.W&&h===S.H) return; scene.layout(); scene.draw(t,0,true); };
    scene.layout(); scene.draw(t,0,true);
    window.addEventListener('resize',onResize);
    if(!reduced){ document.addEventListener('visibilitychange',onVis); start(); }
    cleanup=()=>{ dead=true; stop(); window.removeEventListener('resize',onResize); document.removeEventListener('visibilitychange',onVis);
      imgs.forEach(i=>{ i.onload=i.onerror=null; }); imgs.length=0; root.remove(); delete host.dataset.particles; scene=null; };
  },
  unmount(){ if(cleanup){ cleanup(); cleanup=null; } }
};
})();
