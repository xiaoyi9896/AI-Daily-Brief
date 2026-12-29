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
const ok=i=>i.complete&&i.naturalWidth>0;
function build(S){
  const m=S.mobile, sfx=m?'-m':'';
  const bg=S.img(S.root,'nebula-bg','bg'+sfx+'.webp');
  const cimg=S.load('cloud'+sfx+'.webp');
  const cc=el(S.root,'canvas','nebula-clouds');
  const cv=el(S.root,'canvas','nebula-stars');
  const R=rng(20261229);
  const N=m?90:180, TW=m?9:18;
  const cols=['#dfe6ff','#c9b8ff','#ffd9ec','#ffe9cf'];
  const stars=[];
  for(let i=0;i<N;i++){ const z=i<N*.5?0:i<N*.82?1:2;
    stars.push({x:R(),y:R(),z,r:[.55,.8,1.1][z]*(.8+R()*.5),a:[.35,.5,.65][z]*(.6+R()*.5),c:cols[(R()*4)|0],ph:R()*TAU,sp:.5+R()*1.1,tw:i>=N-TW}); }
  const glow=sprite(32,[[0,'rgba(255,255,255,1)'],[.15,'rgba(230,220,255,.8)'],[.4,'rgba(190,160,255,.18)'],[1,'rgba(190,160,255,0)']]);
  let g,c,r1,r2,vig,small=null,lastC=-1,lastS=-1;
  const boost=m?1.9:1, kc=m?.4:.25, ks=m?1:.75, speed=m?[2.4,5,9]:[1.2,2.6,4.6], RAD=Math.PI/180;
  return { count:N,
    layout(){ const W=S.W,H=S.H;
      place(bg,cover(W,H,16/9,m?.62:.5,.5,1));
      const k=Math.max(W,H*1.1);
      r1={w:k*.95,h:k*.95*9/16}; r2={w:k*.8,h:k*.8*9/16};
      c=fitCanvas(cc,W,H,kc); g=fitCanvas(cv,W,H,ks);
      vig=vignette(W,H,.55,.5,.45,[7,6,22],.55); },
    draw(t,dt,force){ const W=S.W,H=S.H,A=Math.max(W,H);
      if(force||t-lastC>=.032){ lastC=t;
        if(!small&&ok(cimg)){ small=canvas(400,225); small.getContext('2d').drawImage(cimg,0,0,400,225); }
        c.setTransform(kc,0,0,kc,0,0); c.clearRect(0,0,W,H);
        if(small){ const b1=Math.sin(t*.42), b2=Math.sin(t*.33+2), s1=1+b1*.025, s2=1+b2*.03;
          xform(c,kc,W*.30+Math.sin(t*.09)*A*.035,H*.58+Math.cos(t*.07)*A*.018,(-14+Math.sin(t*.06)*2)*RAD,s1,s1);
          c.globalAlpha=(.24+b1*.06)*boost; c.drawImage(small,-r1.w/2,-r1.h/2,r1.w,r1.h);
          // scaleX(-1) rotate(a) == rotate(-a) scaleX(-1)
          xform(c,kc,W*.74-Math.sin(t*.11+1)*A*.05,H*.36+Math.sin(t*.08)*A*.025,-(10+Math.cos(t*.07)*2.5)*RAD,-s2,s2);
          c.globalAlpha=(.20+b2*.05)*boost; c.drawImage(small,-r2.w/2,-r2.h/2,r2.w,r2.h); }
        c.setTransform(kc,0,0,kc,0,0); c.globalAlpha=1; c.drawImage(vig,0,0,W,H); }
      if(force||t-lastS>=.032){ lastS=t;
        g.clearRect(0,0,W,H);
        for(const s of stars){ const v=speed[s.z]*t;
          const x=((s.x*W-v)%W+W)%W, y=((s.y*H+v*.35)%H+H)%H;
          if(s.tw){ const p=Math.pow(Math.max(0,Math.sin(t*s.sp+s.ph)),6); const d=(6+p*8)*(m?1.5:1);
            g.globalAlpha=.25+p*.55; g.drawImage(glow,x-d/2,y-d/2,d,d); }
          else { g.globalAlpha=Math.min(.9,s.a*(m?1.4:1)); g.fillStyle=s.c; const z=s.r*(m?2.3:1.4); g.fillRect(x,y,z,z); } }
        g.globalAlpha=1; } }
  };
}
window.YL9.nebula = {
  mount(host, opts){
    if(cleanup){ cleanup(); cleanup=null; }
    opts=opts||{};
    const mobile=!!opts.mobile, reduced=!!opts.reduced, base=opts.base||'assets/themes9/nebula/';
    const url=n=>base+n+(opts.v?'?v='+opts.v:'');
    const root=el(host,'div','nebula-root');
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
