(function(){'use strict';
function core(host, opts, scene){
  let raf=0, last=0, t=scene.t0||8, dead=false, W=0, H=0; const offs=[], imgs=[];
  const api={
    on(tg,ev,fn){tg.addEventListener(ev,fn);offs.push(()=>tg.removeEventListener(ev,fn));},
    el(tag,cls,parent){const e=document.createElement(tag);e.className=cls;(parent||host).appendChild(e);return e;},
    img(name,fn){const im=new Image();im.decoding='async';im.onload=()=>{if(dead)return;fn(im);scene.draw(t,0);};im.src=opts.base+name+(opts.v?'?v='+opts.v:'');imgs.push(im);return im;},
    get dead(){return dead}
  };
  function frame(now){raf=0;if(dead||document.hidden)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;t+=dt;scene.draw(t,dt);raf=requestAnimationFrame(frame);}
  function run(){if(opts.reduced||dead)return;if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}else if(!raf){last=0;raf=requestAnimationFrame(frame);}}
  function size(){W=host.clientWidth||innerWidth;H=host.clientHeight||innerHeight;scene.resize(W,H);scene.draw(t,0);}
  try{scene.init(api); size();}catch(e){dead=true;offs.forEach(f=>f());if(scene.destroy)scene.destroy();host.textContent='';throw e;}
  api.on(window,'resize',size); api.on(document,'visibilitychange',run); run();
  return ()=>{dead=true;if(raf)cancelAnimationFrame(raf);raf=0;offs.forEach(f=>f());imgs.forEach(i=>{i.onload=null;});if(scene.destroy)scene.destroy();host.textContent='';};
}
function rng(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};}
function sprite(n,stops){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(s=>r.addColorStop(s[0],s[1]));g.fillStyle=r;g.fillRect(0,0,n,n);return c;}
function reg(id,make){window.YL9=window.YL9||{};let stop=null;window.YL9[id]={mount(h,o){if(stop)stop();stop=core(h,o,make(h,o));},unmount(){if(stop){stop();stop=null;}}};}

reg('saturn',(host,o)=>{
  let bg,cv,g,W,H,stars=[],rocks=[],rockSpr=[],star,ice=[],im=null,lay=null,mask=null,bx=0,by=0,bw=0,bh=0,k=1;
  const NS=o.mobile?9:16, NR=o.mobile?2:4, NI=o.mobile?1:2, AR=16/9;
  // Saturn geometry in source-image fractions (1280x720)
  const PC=[.632,.505], PR=[.132,.232], TILT=-.19, RIN=[.27,.40], ROUT=[.60,.70];
  function mkRock(r){const n=64,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d');
    const pts=[];const m=9;for(let i=0;i<m;i++){const a=i/m*6.283,d=16+r()*11;pts.push([32+Math.cos(a)*d,32+Math.sin(a)*d*.82]);}
    q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.closePath();
    const gr=q.createLinearGradient(10,10,54,54);gr.addColorStop(0,'#c9b79c');gr.addColorStop(.45,'#6f6256');gr.addColorStop(1,'#221d1a');q.fillStyle=gr;q.fill();
    q.save();q.clip();for(let i=0;i<7;i++){q.fillStyle=i%2?'rgba(20,15,12,.35)':'rgba(235,220,195,.16)';q.beginPath();q.arc(14+r()*36,16+r()*32,2+r()*7,0,6.283);q.fill();}q.restore();return c;}
  // layout of the background image: desktop cover anchored left (planet sits right of centre);
  // mobile: zoom so the planet is large, planet centre near 66% width, rings may run past the edges
  function layout(){
    if(!o.mobile){
      // desktop: scaled up and pushed right; planet centre ~ (0.80W, 0.46H), right ring runs past the right edge
      bh=H*1.55;bw=bh*AR;
      bx=W*.80-PC[0]*bw;by=H*.46-PC[1]*bh;
      if(bx>0)bx=0; if(bx+bw<W)bx=W-bw;
      if(by>0)by=0; if(by+bh<H)by=H-bh;
    }
    else{const want=W*1.12;bw=Math.max(want,H*AR*.62);bh=bw/AR;bx=W*.66-PC[0]*bw;by=H*.40-PC[1]*bh;
      if(bh>=H){by=Math.min(0,Math.max(H-bh,by));}else{by=(H-bh)/2;}
      bx=Math.min(0,Math.max(W-bw,bx));}
    k=bw/1280;
  }
  const P=(fx,fy)=>[bx+fx*bw,by+fy*bh];
  // performance: the drifting sphere is kept on a small cropped layer (planet box + drift margin) instead of a full-size 2560x1440 layer,
  // and is only recomputed when the drift offset moved by >= 0.5 image px (drift is very slow)
  let cx0=0,cy0=0,cw=0,ch=0,lastDx=null;
  function buildLayers(){
    if(!im)return;
    const IW=im.naturalWidth, IH=im.naturalHeight;
    const mrg=PR[0]*IW*.16+4;
    cx0=Math.max(0,Math.floor(PC[0]*IW-PR[0]*IW-mrg)); cy0=Math.max(0,Math.floor(PC[1]*IH-PR[1]*IH-4));
    cw=Math.min(IW,Math.ceil(PC[0]*IW+PR[0]*IW+mrg))-cx0; ch=Math.min(IH,Math.ceil(PC[1]*IH+PR[1]*IH+4))-cy0;
    mask=document.createElement('canvas');mask.width=cw;mask.height=ch;const m=mask.getContext('2d');
    m.save();m.translate(PC[0]*IW-cx0,PC[1]*IH-cy0);m.scale(PR[0]*IW,PR[1]*IH);
    const rg=m.createRadialGradient(0,0,.9,0,0,1.0);rg.addColorStop(0,'#fff');rg.addColorStop(1,'rgba(255,255,255,0)');m.fillStyle=rg;m.beginPath();m.arc(0,0,1,0,6.283);m.fill();m.restore();
    lay=document.createElement('canvas');lay.width=cw;lay.height=ch;lastDx=null;
  }
  function drawSphereDrift(t){
    if(!im||!mask)return;
    const IW=im.naturalWidth, IH=im.naturalHeight;
    // slow rotation: horizontal bands drift sideways across the visible face, one pass ~ 90 s, eased back and forth
    const ph=Math.sin(t*6.283/180), dx=ph*PR[0]*IW*.16;
    if(lastDx===null||Math.abs(dx-lastDx)>=0.5){
      const q=lay.getContext('2d');
      q.globalCompositeOperation='source-over';q.clearRect(0,0,cw,ch);
      q.drawImage(im,dx-cx0,-cy0);
      // fade the drift near the limb so the silhouette stays put
      q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);q.globalCompositeOperation='source-over';
      lastDx=dx;}
    const sx=bw/IW, sy=bh/IH;
    g.save();g.globalAlpha=.85;g.drawImage(lay,bx+cx0*sx,by+cy0*sy,cw*sx,ch*sy);g.restore();
  }
  function ringShimmer(t){
    const [cx,cy]=P(PC[0],PC[1]);
    g.save();g.translate(cx,cy);g.rotate(TILT);
    g.globalCompositeOperation='lighter';
    for(let j=0;j<2;j++){
      const a=(t/ (j?47:61) + j*.5)%1, ang=Math.PI*(j?1.05+a*.9:.05+a*.9); // glints travel along the ring arcs
      const rr=(RIN[j?1:0]+ROUT[j?0:1])*.5, ex=Math.cos(ang)*rr*bw*.5*1.0, ey=Math.sin(ang)*rr*bw*.5*.30;
      const rad=bw*(o.mobile?.10:.075);
      const gr=g.createRadialGradient(ex,ey,0,ex,ey,rad);const al=.10+.06*Math.sin(t*.7+j);
      gr.addColorStop(0,'rgba(255,238,205,'+al.toFixed(3)+')');gr.addColorStop(1,'rgba(255,238,205,0)');
      g.fillStyle=gr;g.beginPath();g.arc(ex,ey,rad,0,6.283);g.fill();}
    g.restore();g.globalCompositeOperation='source-over';
  }
  return {t0:12,
  init(api){
    bg=api.el('img','sa-bg');bg.alt='';bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
    cv=api.el('canvas','sa-fx');g=cv.getContext('2d');
    star=sprite(32,[[0,'rgba(255,250,240,1)'],[.15,'rgba(245,235,215,.75)'],[.4,'rgba(230,220,200,.12)'],[1,'rgba(230,220,200,0)']]);
    const r=rng(7);for(let i=0;i<5;i++)rockSpr.push(mkRock(r));
    for(let i=0;i<NS;i++)stars.push({x:r(),y:r(),s:3+r()*5,ph:r()*6.28,sp:.4+r()*1.1});
    for(let i=0;i<NR;i++)rocks.push({x:r(),y:r()*.9,s:(o.mobile?6:8)+r()*(o.mobile?5:7),vx:-.003-r()*.005,vy:.0015+r()*.003,a:r()*6.28,va:(r()-.5)*.6,tb:r()*6.28,vt:.3+r()*.5,k:i%5});
    for(let i=0;i<NI;i++)ice.push({a:r()*6.28,rr:.46+r()*.1,sp:.012+r()*.01,s:2+r()*1.6,ph:r()*6.28});
    host.dataset.particles=String(NS+NR+NI);
    api.img(o.mobile?'bg-m.webp':'bg.webp',i=>{im=i;buildLayers();});
  },
  resize(w,h){W=w;H=h;const dpr=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);layout();
    Object.assign(bg.style,{left:bx+'px',top:by+'px',width:bw+'px',height:bh+'px'});},
  draw(t,dt){
    // slow breathing 1.00 -> 1.02 over 60 s
    const sc=1+.01*(1-Math.cos(t*6.283/60));
    bg.style.transform='scale('+sc.toFixed(4)+')';
    const dpr0=cv.width/W;g.setTransform(dpr0,0,0,dpr0,0,0);g.clearRect(0,0,W,H);
    const [cx,cy]=P(PC[0],PC[1]), prx=PR[0]*bw, pry=PR[1]*bh;
    for(const s of stars){const x=s.x*W,y=s.y*H,dx=(x-cx)/(prx*2.2),dy=(y-cy)/(pry*1.6);if(dx*dx+dy*dy<1)continue;
      g.globalAlpha=.10+.55*Math.pow(.5+.5*Math.sin(t*s.sp+s.ph),2);g.drawImage(star,x-s.s/2,y-s.s/2,s.s,s.s);}
    g.globalAlpha=1;
    if(!o.reduced) drawSphereDrift(t);
    // ring shimmer removed: it rendered as a faint rectangular patch beside the planet
    // tiny ice particles drifting slowly along the ring plane
    g.save();g.translate(cx,cy);g.rotate(TILT);
    for(const p of ice){const a=p.a+t*p.sp, x=Math.cos(a)*p.rr*bw*.5, y=Math.sin(a)*p.rr*bw*.5*.30;
      if(Math.sin(a)<0 && ((x/prx)**2+(y/pry)**2)<1.05) continue;
      g.globalAlpha=.35+.3*Math.sin(t*.8+p.ph);g.drawImage(star,x-p.s*1.5,y-p.s*1.5,p.s*3,p.s*3);}
    g.restore();
    for(const r of rocks){r.x+=r.vx*dt;r.y+=r.vy*dt;r.a+=r.va*dt;r.tb+=r.vt*dt;if(r.x<-.03)r.x=1.03;if(r.y>1.03)r.y=-.03;
      const c=Math.cos(r.a),s=Math.sin(r.a),sq=.6+.4*Math.abs(Math.cos(r.tb));
      g.setTransform(c*sq,s*sq,-s,c,r.x*W,r.y*H);g.globalAlpha=.6;g.drawImage(rockSpr[r.k],-r.s/2,-r.s/2,r.s,r.s);}
    const dpr=cv.width/W;g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;},
  destroy(){}
  };
});
})();
