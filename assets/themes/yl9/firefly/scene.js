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
  const bg=S.img(S.root,'firefly-bg','bg'+sfx+'.webp'), gl=el(S.root,'div','firefly-glow');
  const mist=S.load('mist.webp');
  const tree=el(S.root,'div','firefly-tree');
  S.img(tree,'firefly-trunk','trunk'+sfx+'.webp');
  const can=S.img(tree,'firefly-can','canopy'+sfx+'.webp');
  can.onload=()=>{ if(can.isConnected){ mask=null; this_draw(); } };
  const grass=S.img(S.root,'firefly-grass','grass'+sfx+'.webp');
  const near=el(S.root,'canvas','firefly-near');
  const glow=sprite(128,[[0,'rgba(255,150,80,.34)'],[.35,'rgba(235,120,100,.16)'],[.68,'rgba(200,110,140,0)']]);
  const R=rng(4242);
  const sp=sprite(64,[[0,'rgba(250,255,215,1)'],[.1,'rgba(230,255,150,1)'],[.25,'rgba(205,245,100,.45)'],[.55,'rgba(190,240,90,.12)'],[1,'rgba(190,240,90,0)']]);
  const NF=m?16:32, NN=m?8:16;
  const mkF=(n,isNear)=>Array.from({length:n},(_,i)=>({a:R()*TAU,rx:.75+R()*.5,ry:.7+R()*.6,w:(.05+R()*.08)*(R()<.5?-1:1),ph:R()*TAU,ph2:R()*TAU,
    br:.6+R()*.9,s:isNear?26+R()*24:13+R()*12,low:i%5===4,ox:R(),oy:R()}));
  const F=mkF(NF,false), Nn=mkF(NN,true);
  const leaves=[{t0:1,dur:9},{t0:6.5,dur:10},{t0:13,dur:8.5}].slice(0,m?2:3).map(l=>Object.assign(l,{x:.15+R()*.6,y:.5+R()*.12,ph:R()*TAU,c:R()<.5?'#6f7a3a':'#8a6a34'}));
  let B,mask=null,gn,T,cx,cy,RX,RY,G,M1,M2,vig,lastC=-1; const kf=m?.6:.5, kn=m?.8:.6;
  function flies(g,arr,t,isNear){
    for(const f of arr){ const a=f.a+t*f.w; let x,y;
      if(f.low){ x=(isNear?f.ox:.25+f.ox*.75)*S.W+Math.sin(t*.2+f.ph)*40; y=S.H*(.78+f.oy*.14)+Math.sin(t*.5+f.ph2)*14; }
      else { const k=isNear?1.12:1; x=cx+Math.cos(a)*RX*f.rx*k*(m?.8:1)+Math.sin(t*.7+f.ph)*14; y=cy+Math.sin(a)*RY*f.ry*k+Math.cos(t*.6+f.ph2)*12; }
      const p=.5+.5*Math.sin(t*f.br+f.ph); const br=.18+.82*p*p;
      const d=f.s*(m?1.3:1)*(.75+.35*br);
      let vis=1; if(!isNear&&mask){ const u=((x-T.x)/T.w*64)|0, v=((y-T.y)/T.h*64)|0; if(u>=0&&v>=0&&u<64&&v<64) vis=1-mask[v*64+u]; }
      if(vis<.03) continue;
      g.globalAlpha=vis*Math.min(1,(m?.2+br:br)*(isNear?.9:.85)); g.drawImage(sp,x-d/2,y-d/2,d,d); }
    g.globalAlpha=1; }
  const this_draw=()=>api.draw(lastC<0?0:lastC,0,true);
  const api={ count:NF+NN,
    layout(){ const W=S.W,H=S.H;
      B=cover(W,H,16/9,m?.62:.5,.5,m?1.3:1); if(m){B.y=H-B.h;} place(bg,B);
      // keep the tree clear of the hero image (right column on desktop, top strip on mobile)
      const heroL=W/2+138; const s=m?Math.min(H*.62,W*1.25):Math.min(H*.98,W*.66);
      T={w:s,h:s,x:(m?W*.52:Math.min(W*.4,heroL-s*.36))-s*.51,y:H*(m?.9:.97)-s*.955}; place(tree,T);
      cx=T.x+s*.5; cy=T.y+s*.42; RX=s*.46; RY=s*.33;
      const gs=s*1.3; G={x:T.x+s*.3,y:B.y+B.h*.66,w:gs*1.2*.68,h:gs*.8*.68}; place(gl,{x:G.x-G.w/2,y:G.y-G.h/2,w:G.w,h:G.h});
      M1={x:-W*.3,y:B.y+B.h*.6,w:W*1.6,h:H*.26}; M2={x:-W*.2,y:H*.78,w:W*1.5,h:H*.24};
      const gw=Math.max(W,H*1.6), gh=Math.max(gw/10,H*.12); place(grass,{x:W-gw,y:H-gh+2,w:gw,h:gh});
      gn=fitCanvas(near,W,H,kn); vig=vignette(W,H,.6,.55,.5,[16,11,28],.5); },
    draw(t,dt,force){ if(!force&&t-lastC<.03) return; const w=Math.sin(t*.8)*.7+Math.sin(t*1.9+1)*.3, W=S.W,H=S.H, mo=ok(mist);
      if(force||t-lastC>=.032){ lastC=t; can.style.transform='rotate('+(w*.55).toFixed(3)+'deg) skewX('+(-w*.6).toFixed(3)+'deg)'; }
            if(!mask&&ok(can)){ const q=canvas(64,64).getContext('2d'); q.drawImage(can,0,0,64,64); try{ const d=q.getImageData(0,0,64,64).data; mask=new Float32Array(4096); for(let i=0;i<4096;i++) mask[i]=Math.min(1,d[i*4+3]/200); }catch(e){ mask=new Float32Array(4096); } }
      gn.clearRect(0,0,W,H);
      if(mo){ gn.globalAlpha=.2; gn.drawImage(mist,M1.x+Math.sin(t*.06)*W*.12,M1.y,M1.w,M1.h); }
      flies(gn,F,t,false);
      if(mo){ gn.globalAlpha=.22; gn.drawImage(mist,M2.x-Math.sin(t*.08+1)*W*.12,M2.y,M2.w,M2.h); }
      flies(gn,Nn,t,true);
      if(!S.reduced) for(const l of leaves){ const cyc=20, u=((t-l.t0)%cyc+cyc)%cyc; if(t<l.t0||u>l.dur) continue; const p=u/l.dur;
        const x=T.x+T.w*l.x-p*T.w*.18+Math.sin(u*1.8+l.ph)*22, y=T.y+T.h*l.y+p*(S.H*.95-(T.y+T.h*l.y));
        const s=m?5:5.5; gn.save(); gn.translate(x,y); gn.rotate(Math.sin(u*1.8+l.ph)*1.1+u*.6); gn.scale(1,.45+.55*Math.abs(Math.sin(u*2.3+l.ph)));
        gn.globalAlpha=Math.min(1,p*8,(1-p)*6)*.85; gn.fillStyle=l.c; gn.beginPath(); gn.moveTo(-s*1.6,0); gn.quadraticCurveTo(0,-s*1.3,s*1.6,0); gn.quadraticCurveTo(0,s*1.3,-s*1.6,0); gn.fill(); gn.restore(); }
      gn.globalAlpha=1; gn.drawImage(vig,0,0,W,H); }
  };
  return api;
}

window.YL9.firefly = {
  mount(host, opts){
    if(cleanup){ cleanup(); cleanup=null; }
    opts=opts||{};
    const mobile=!!opts.mobile, reduced=!!opts.reduced, base=opts.base||'assets/themes9/firefly/';
    const url=n=>base+n+(opts.v?'?v='+opts.v:'');
    const root=el(host,'div','firefly-root');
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
