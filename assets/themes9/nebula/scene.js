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
function makeField(W,H,m){
  const R=rng(20261229), Rd=Math.hypot(W,H)/2*1.04;
  const pick=tab=>{ let u=R(),acc=0; for(const cw of tab){ acc+=cw[1]; if(u<acc) return cw[0]; } return tab[tab.length-1][0]; };
  // colour temperatures: blue-white dominant, some warm yellow, a few orange-red
  const TEMP=[['#d6e6ff',.32],['#f4f7ff',.30],['#bcd2ff',.12],['#fff1d2',.14],['#ffdca6',.07],['#ffc39a',.035],['#ffab86',.015]];
  const gauss=()=>{ let u=0,v=0; while(!u)u=R(); while(!v)v=R(); return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v); };
  const stars=[], N=m?170:360;
  for(let i=0;i<N;i++){ const rr=Rd*Math.sqrt(R()), an=R()*TAU, u=R(), mag=u<.62?0:u<.9?1:2;
    stars.push({x:Math.cos(an)*rr,y:Math.sin(an)*rr,mag,r:[.45,.8,1.25][mag]*(.75+R()*.5),a:[.36,.6,.9][mag]*(.7+R()*.3),c:pick(TEMP),ph:R()*TAU,sp:.35+R()*.7}); }
  const NB=m?4:8; for(let i=0;i<NB;i++){ const s=stars[(R()*N)|0]; s.mag=3; s.r=1.7+R()*.6; s.a=1; }
  const mw={ang:-32*Math.PI/180, x:Rd*.10, y:-Rd*.04, w:Rd*.13};
  const mwStars=[], NM=m?300:720, ca=Math.cos(mw.ang), sa=Math.sin(mw.ang);
  for(let i=0;i<NM;i++){ const along=(R()*2-1)*Rd*1.05, across=gauss()*mw.w*(R()<.15?2.0:1);
    const x=mw.x+along*ca-across*sa, y=mw.y+along*sa+across*ca; if(Math.hypot(x,y)>Rd) continue;
    mwStars.push({x,y,r:.3+R()*.45,a:(.16+R()*.38)*Math.exp(-across*across/(mw.w*mw.w*1.8)),c:pick(TEMP)}); }
  const dust=[], ND=m?22:46;
  for(let i=0;i<ND;i++) dust.push({x:R(),y:R(),vx:(R()-.5)*.004,vy:-(.0015+R()*.003),r:.35+R()*.45,a:.10+R()*.14,ph:R()*TAU});
  const pts=[], NP=m?5:9;
  for(let i=0;i<NP;i++) pts.push({x:R(),y:R(),vx:(R()-.5)*.006,vy:(R()-.5)*.004-.001,s:5+R()*4,c:i%2?'190,170,255':'160,205,255',ph:R()*TAU,sp:.25+R()*.3});
  const haloCache={};
  const halo=c=>{ if(!haloCache[c]){ const n=parseInt(c.slice(1),16), rgb=[n>>16&255,n>>8&255,n&255].join(',');
      haloCache[c]=sprite(64,[[0,'rgba(255,255,255,.95)'],[.08,'rgba('+rgb+',.7)'],[.28,'rgba('+rgb+',.2)'],[.6,'rgba('+rgb+',.05)'],[1,'rgba('+rgb+',0)']]); } return haloCache[c]; };
  const ptSpr={}; for(const c of ['190,170,255','160,205,255']) ptSpr[c]=sprite(32,[[0,'rgba(255,255,255,.9)'],[.18,'rgba('+c+',.6)'],[.5,'rgba('+c+',.16)'],[1,'rgba('+c+',0)']]);
  return {Rd,stars,mw,mwStars,dust,pts,halo,ptSpr,omega:TAU/(m?3600:2700),
    shoot:{next:4+R()*4,cur:null}, comet:{next:16+R()*10,cur:null}};
}
function build(S){
  const m=S.mobile, sfx=m?'-m':'';
  const bg=S.img(S.root,'nebula-bg','bg'+sfx+'.webp');
  const cimg=S.load('cloud'+sfx+'.webp');
  const cc=el(S.root,'canvas','nebula-clouds');
  const cv=el(S.root,'canvas','nebula-stars');
  const R=rng(20261229);
  let field=null, mwHaze=null;
  const glow=sprite(32,[[0,'rgba(255,255,255,1)'],[.15,'rgba(230,236,255,.8)'],[.4,'rgba(190,205,255,.18)'],[1,'rgba(190,205,255,0)']]);
  let g,c,r1,r2,vig,small=null,lastC=-1,lastS=-1;
  const boost=m?1.9:1, kc=m?.4:.25, ks=m?1:.75, speed=m?[2.4,5,9]:[1.2,2.6,4.6], RAD=Math.PI/180;
  return { count:0,
    layout(){ const W=S.W,H=S.H; field=null;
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
        if(!field) field=makeField(W,H,m);
        const F=field; g.clearRect(0,0,W,H);
        const A2=Math.max(W,H);
        // whole star field rotates extremely slowly around the screen centre
        g.save(); g.translate(W/2,H/2); g.rotate(t*F.omega);
        if(!mwHaze){ mwHaze=canvas(256,64); const q=mwHaze.getContext('2d'); const d=q.createImageData(256,64);
          for(let y=0;y<64;y++)for(let x=0;x<256;x++){ const v=(y/63*2-1), u=x/255, cl=.6+.4*Math.pow(Math.sin(u*11.3)*Math.sin(u*4.1+1),2), e=Math.exp(-v*v*3.4)*cl, i=(y*256+x)*4;
            d.data[i]=206; d.data[i+1]=214; d.data[i+2]=242; d.data[i+3]=Math.round(255*e); }
          q.putImageData(d,0,0); }
        g.save(); g.translate(F.mw.x,F.mw.y); g.rotate(F.mw.ang);
        g.globalAlpha=m?.11:.09; g.drawImage(mwHaze,-F.Rd*1.05,-F.mw.w*2.4,F.Rd*2.1,F.mw.w*4.8); g.restore();
        for(const q of F.mwStars){ g.globalAlpha=q.a*(m?1.15:1); g.fillStyle=q.c; const z=q.r*(m?1.7:1.05); g.fillRect(q.x,q.y,z,z); }
        for(const s of F.stars){
          if(s.mag>=2){ const tw=.5+.5*Math.sin(t*s.sp+s.ph); const hs=s.r*(s.mag===3?17:11)*(m?1.35:1);
            g.globalAlpha=(s.mag===3?.5:.32)*(.8+.2*tw); g.drawImage(F.halo(s.c),s.x-hs/2,s.y-hs/2,hs,hs);
            g.globalAlpha=Math.min(1,s.a*(.84+.16*tw)); g.fillStyle=s.c; const z=s.r*(m?1.9:1.3); g.fillRect(s.x-z/2,s.y-z/2,z,z); }
          else { g.globalAlpha=Math.min(.9,s.a*(m?1.25:1)); g.fillStyle=s.c; const z=s.r*(m?1.8:1.15); g.fillRect(s.x,s.y,z,z); } }
        g.restore();
        const wrap=v=>((v%1)+1)%1;
        // very fine cosmic dust, barely visible, drifting slowly
        for(const d of F.dust){ if(!S.reduced){ d.x+=d.vx*dt; d.y+=d.vy*dt; } d.x=wrap(d.x); d.y=wrap(d.y);
          g.globalAlpha=d.a*(.7+.3*Math.sin(t*.4+d.ph)); g.fillStyle='#dfe6ff'; const z=d.r*(m?1.5:1); g.fillRect(d.x*W,d.y*H,z,z); }
        // a few pale-blue / pale-violet glowing micro points
        for(const p of F.pts){ if(!S.reduced){ p.x+=p.vx*dt; p.y+=p.vy*dt; } p.x=wrap(p.x); p.y=wrap(p.y);
          const br=.55+.45*(.5+.5*Math.sin(t*p.sp+p.ph)), d=p.s*(m?1.3:1);
          g.globalAlpha=.4*br; g.drawImage(F.ptSpr[p.c],p.x*W-d/2,p.y*H-d/2,d,d); }
        if(!S.reduced){
          // shooting stars: one every 10-20 s, thin with a tail, fading fast
          const SH=F.shoot;
          if(!SH.cur&&t>=SH.next){ const dir=R()<.5?-1:1; SH.cur={t0:t,dur:.75+R()*.35,x0:W*(.12+R()*.76),y0:H*(.04+R()*.32),ang:dir<0?Math.PI-(.3+R()*.4):(.3+R()*.4),len:A2*(.15+R()*.09),dist:A2*(.32+R()*.12)}; }
          const sh=SH.cur;
          if(sh){ const u=(t-sh.t0)/sh.dur; if(u>=1){ SH.cur=null; SH.next=t+10+R()*10; }
            else { const fade=Math.pow(Math.sin(Math.PI*u),1.1), dx=Math.cos(sh.ang), dy=Math.sin(sh.ang), hx=sh.x0+dx*sh.dist*u, hy=sh.y0+dy*sh.dist*u;
              const tl=sh.len*Math.sin(Math.PI*Math.min(1,.25+u*.75)); const gr=g.createLinearGradient(hx,hy,hx-dx*tl,hy-dy*tl);
              gr.addColorStop(0,'rgba(240,246,255,'+(.8*fade).toFixed(3)+')'); gr.addColorStop(.3,'rgba(210,225,255,'+(.3*fade).toFixed(3)+')'); gr.addColorStop(1,'rgba(190,210,255,0)');
              g.globalAlpha=1; g.strokeStyle=gr; g.lineWidth=m?1.1:.9; g.lineCap='round'; g.beginPath(); g.moveTo(hx,hy); g.lineTo(hx-dx*tl,hy-dy*tl); g.stroke();
              const d=5*(m?1.3:1); g.globalAlpha=.65*fade; g.drawImage(glow,hx-d/2,hy-d/2,d,d); } }
          // small comet with tail, slowly crossing diagonally every 60-120 s
          const CM=F.comet;
          if(!CM.cur&&t>=CM.next){ const dir=R()<.5?-1:1; CM.cur={t0:t,dur:17+R()*6,x0:dir<0?W*1.06:-W*.06,y0:H*(.05+R()*.16),dx:dir,dy:.3+R()*.16}; }
          const cm=CM.cur;
          if(cm){ const u=(t-cm.t0)/cm.dur; if(u>=1){ CM.cur=null; CM.next=t+60+R()*60; }
            else { const fade=Math.min(1,u*6,(1-u)*6), hx=cm.x0+cm.dx*u*W*1.12, hy=cm.y0+cm.dy*u*W*1.12, n=Math.hypot(cm.dx,cm.dy), ux=cm.dx/n, uy=cm.dy/n;
              const tl=A2*(m?.28:.23), ex=hx-ux*tl, ey=hy-uy*tl, px=-uy, py=ux, wdt=Math.max(1.2,A2*.0022);
              const gr=g.createLinearGradient(hx,hy,ex,ey); gr.addColorStop(0,'rgba(215,234,255,'+(.56*fade).toFixed(3)+')'); gr.addColorStop(.45,'rgba(195,216,255,'+(.24*fade).toFixed(3)+')'); gr.addColorStop(1,'rgba(170,190,255,0)');
              g.globalAlpha=1; g.fillStyle=gr; g.beginPath(); g.moveTo(hx+px*wdt,hy+py*wdt); g.lineTo(ex+px*wdt*3,ey+py*wdt*3); g.lineTo(ex-px*wdt*3,ey-py*wdt*3); g.lineTo(hx-px*wdt,hy-py*wdt); g.closePath(); g.fill();
              const d=A2*(m?.03:.022); g.globalAlpha=.68*fade; g.drawImage(F.ptSpr['160,205,255'],hx-d/2,hy-d/2,d,d);
              const d2=d*.32; g.globalAlpha=.95*fade; g.drawImage(glow,hx-d2/2,hy-d2/2,d2,d2); } }
        }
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
