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
function cover(W,H,ar,fx,fy,tx,ty){ // place image of aspect ar so focus (fx,fy) sits near (tx,ty)
  let w=W,h=W/ar; if(h<H){h=H;w=H*ar;}
  const x=Math.min(0,Math.max(W-w,tx*W-fx*w)), y=Math.min(0,Math.max(H-h,ty*H-fy*h)); return {x,y,w,h};}
function sprite(n,stops){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(s=>r.addColorStop(s[0],s[1]));g.fillStyle=r;g.fillRect(0,0,n,n);return c;}
function reg(id,make){window.YL9=window.YL9||{};let stop=null;window.YL9[id]={mount(h,o){if(stop)stop();stop=core(h,o,make(h,o));},unmount(){if(stop){stop();stop=null;}}};}

reg('goldenpeak',(host,o)=>{
  const FX=.715,FY=.33; let bg,cv,g,W,H,R,k=.6,snow=[],beams=[],glow,flake,beam;
  const N=o.mobile?30:60, NB=11;
  // irregular spacing: clusters with gaps
  const SP=[0,.08,.13,.25,.34,.40,.52,.63,.69,.84,1];
  // desktop: lift the summit into the open band between the header and the hero image
  let fig=null,ro=null,relayout=null,T=6;
  function measure(){const e=document.querySelector('#tab-daily .hero-img');if(!e)return null;const r=e.getBoundingClientRect();
    if(!r.width||r.left<W*.4)return null;let t=0;for(let n=e;n;n=n.offsetParent)t+=n.offsetTop;return {l:r.left,w:r.width,t};}
  function place(){const f=measure()||fig||{l:Math.min(W-32,W/2+688)-550,w:550,t:265};fig=f;
    const TIP=.264,tip=Math.max(94,Math.min(H*.16,f.t-.17*R.h));
    R.y=Math.min(0,tip-TIP*R.h);R.x=Math.min(0,Math.max(W-R.w,f.l+f.w*.52-FX*R.w));}
  return {t0:6,
  init(api){
    bg=api.el('img','gp-bg');bg.alt='';bg.decoding='async';bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
    cv=api.el('canvas','gp-fx');g=cv.getContext('2d');
    glow=sprite(128,[[0,'rgba(255,196,110,.9)'],[.35,'rgba(255,170,80,.35)'],[1,'rgba(255,150,60,0)']]);
    flake=sprite(16,[[0,'rgba(235,245,255,1)'],[.4,'rgba(210,230,255,.6)'],[1,'rgba(200,225,255,0)']]);
    beam=document.createElement('canvas');beam.width=256;beam.height=64;{const q=beam.getContext('2d');let gr=q.createLinearGradient(0,0,256,0);
      [[0,.15],[.25,.7],[.6,.9],[.9,1],[1,0]].forEach(s=>gr.addColorStop(s[0],'rgba(255,204,125,'+s[1]+')'));q.fillStyle=gr;q.fillRect(0,0,256,64);
      q.globalCompositeOperation='destination-in';gr=q.createLinearGradient(0,0,0,64);[[0,0],[.25,.2],[.42,.8],[.5,1],[.58,.8],[.75,.2],[1,0]].forEach(s=>gr.addColorStop(s[0],'rgba(0,0,0,'+s[1]+')'));q.fillStyle=gr;q.fillRect(0,0,256,64);}
    const r=rng(11);
    for(let i=0;i<NB;i++)beams.push({u:SP[i],w:.007+r()*.009,sp:.3+r()*.35,ph:r()*6.28,a:.36+r()*.24,st:r()*.25});
    for(let i=0;i<N;i++)snow.push({x:r(),y:r(),s:1.5+r()*3,vx:.006+r()*.012,vy:.004+r()*.012,ph:r()*6.28,sp:1+r()*2});
    host.dataset.particles=String(N);
    if(!o.mobile&&window.ResizeObserver){const e=document.querySelector('#tab-daily .hero-img');if(e){ro=new ResizeObserver(()=>{if(api.dead||!relayout)return;const f=measure();if(f&&(!fig||Math.abs(f.t-fig.t)>2||Math.abs(f.l-fig.l)>2))relayout();});ro.observe(e);}}
  },
  resize(w,h){if(w!==W||h!==H)fig=null;W=w;H=h;R=cover(W,H,16/9,FX,FY,o.mobile?.68:.72,.33);if(!o.mobile){place();relayout=()=>{this.resize(W,H);this.draw(T,0);};}
    Object.assign(bg.style,{left:R.x+'px',top:R.y+'px',width:R.w+'px',height:R.h+'px'});
    k=o.mobile?.9:.5;cv.width=Math.round(W*k);cv.height=Math.round(H*k);g.setTransform(k,0,0,k,0,0);},
  destroy(){if(ro)ro.disconnect();ro=null;},
  draw(t,dt){T=t;
    g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
    g.globalCompositeOperation='lighter';
    const sx=R.x+FX*R.w, sy=R.y+FY*R.h, D=Math.max(W,H);
    // entry points run along the top edge (right->left) then down the left edge
    const topLen=sx*.8, leftLen=o.mobile?Math.max(H*.08,sy-R.h*.2):Math.max(H*.16,sy-R.h*.2), per=topLen+leftLen;
    for(let i=0;i<NB;i++){const b=beams[i];
      const sw=Math.sin(t*b.sp+b.ph), br=.5+.5*Math.sin(t*b.sp*1.4+b.ph*2+i*.9);
      const s=Math.max(-per*.05,b.u*per+sw*per*.018);
      let ax,ay; if(s<topLen){ax=topLen-s;ay=-20;}else{ax=-20;ay=s-topLen;}
      const ex=sx+(.5-b.u)*R.w*.07-R.w*.01+sw*R.w*.006, ey=sy+(o.mobile?(b.u-.45)*R.h*.17:(b.u-.5)*R.h*.1-.01*R.h)+sw*R.h*.01;
      let dx=ex-ax,dy=ey-ay;const L0=Math.hypot(dx,dy);dx/=L0;dy/=L0;
      const back=L0*(.15+b.st*.6); ax-=dx*back; ay-=dy*back;
      const L=(L0+back)*1.05, w1=Math.max(5,b.w*D*(1+.35*br));
      g.setTransform(dx*k,dy*k,-dy*k,dx*k,ax*k,ay*k);
      g.globalAlpha=Math.min(1,b.a*(.6+.5*br));g.drawImage(beam,0,-w1,L,w1*2);}
    g.setTransform(k,0,0,k,0,0);
    g.globalAlpha=.14+.1*(.5+.5*Math.sin(t*.8));const gs=R.w*.24;g.drawImage(glow,sx-gs/2,sy-gs/2,gs,gs);
    g.globalCompositeOperation='source-over';
    for(const p of snow){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x>1.02)p.x=-.02;if(p.y>1.02)p.y=-.02;
      g.globalAlpha=.15+.5*Math.max(0,Math.sin(t*p.sp+p.ph));const s=p.s*1.6;g.drawImage(flake,p.x*W-s/2,p.y*H-s/2,s,s);}
    g.globalAlpha=1;
  }};
});
})();
