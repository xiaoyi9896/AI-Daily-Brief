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

reg('aurora',(host,o)=>{
  let bg,cv,g,sc,sg,W,H,aw,ah,cur=[],rays=[],stars=[],star,cross;
  const NS=o.mobile?45:90, NRAY=o.mobile?7:12, M=o.mobile?1.25:1;
  function col(stops,soft){const c=document.createElement('canvas');c.width=soft?64:8;c.height=256;const q=c.getContext('2d'),gr=q.createLinearGradient(0,0,0,256);stops.forEach(s=>gr.addColorStop(s[0],s[1]));q.fillStyle=gr;q.fillRect(0,0,c.width,256);
    if(soft){q.globalCompositeOperation='destination-in';const m=q.createLinearGradient(0,0,64,0);[[0,0],[.25,.25],[.5,1],[.75,.25],[1,0]].forEach(s=>m.addColorStop(s[0],'rgba(0,0,0,'+s[1]+')'));q.fillStyle=m;q.fillRect(0,0,64,256);}return c;}
  return {t0:20,
  init(api){
    bg=api.el('img','au-bg');bg.alt='';bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
    sc=api.el('canvas','au-fx');sg=sc.getContext('2d');
    cv=api.el('canvas','au-fx au-cur');g=cv.getContext('2d');
    // three-layer aurora: faint pale-violet fringe at the top, ice blue upper part, pale-green main body, faint pale-violet lower hem
    const A=col([[0,'rgba(205,125,255,0)'],[.03,'rgba(208,128,255,.9)'],[.15,'rgba(200,124,255,.92)'],[.21,'rgba(160,135,255,.84)'],[.27,'rgba(70,150,255,.82)'],[.42,'rgba(55,160,255,.82)'],[.56,'rgba(55,168,255,.78)'],[.64,'rgba(60,185,255,.7)'],[.71,'rgba(75,225,215,.62)'],[.79,'rgba(95,255,180,.86)'],[.88,'rgba(100,255,175,.9)'],[.95,'rgba(95,250,185,.4)'],[1,'rgba(80,240,175,0)']]);
    const B=col([[0,'rgba(205,125,255,0)'],[.03,'rgba(208,128,255,.92)'],[.16,'rgba(200,124,255,.92)'],[.22,'rgba(160,135,255,.84)'],[.31,'rgba(65,150,255,.84)'],[.5,'rgba(55,162,255,.82)'],[.68,'rgba(60,172,255,.76)'],[.82,'rgba(70,185,255,.6)'],[.93,'rgba(90,180,255,.3)'],[1,'rgba(90,180,255,0)']]);
    const C=col([[0,'rgba(210,130,255,0)'],[.03,'rgba(214,132,255,1)'],[.24,'rgba(206,128,255,1)'],[.32,'rgba(175,140,255,.95)'],[.4,'rgba(90,160,255,.9)'],[.56,'rgba(60,172,255,.85)'],[.66,'rgba(70,200,245,.75)'],[.74,'rgba(95,245,200,.85)'],[.84,'rgba(105,255,200,.95)'],[.94,'rgba(100,250,205,.4)'],[1,'rgba(90,220,255,0)']],true);
    const D=col([[0,'rgba(190,140,255,0)'],[.05,'rgba(170,150,255,.6)'],[.14,'rgba(90,160,255,.66)'],[.3,'rgba(60,170,255,.7)'],[.46,'rgba(60,180,255,.66)'],[.56,'rgba(70,205,240,.6)'],[.64,'rgba(80,235,200,.66)'],[.74,'rgba(95,255,180,.86)'],[.88,'rgba(100,255,175,.86)'],[.95,'rgba(95,250,185,.38)'],[1,'rgba(80,240,175,0)']]);
    cur=o.mobile?[
      {c:A,y:.56,amp:.07,sl:-.10,h:.30,a:.50,sp:.3,f:3.2,o:0},{c:B,y:.44,amp:.06,sl:.08,h:.26,a:.38,sp:-.22,f:4.2,o:2},{c:D,y:.72,amp:.05,sl:-.06,h:.22,a:.30,sp:.36,f:4.6,o:4}]
     :[{c:A,y:.33,amp:.09,sl:-.14,h:.40,a:.52,sp:.3,f:3.6,o:0},{c:B,y:.25,amp:.06,sl:.10,h:.32,a:.40,sp:-.22,f:4.6,o:2},{c:D,y:.50,amp:.06,sl:-.08,h:.28,a:.28,sp:.36,f:5.4,o:4}];
    const r=rng(21);
    for(let i=0;i<NRAY;i++)rays.push({x:.04+.92*(i+.15+r()*.7)/NRAY,w:(o.mobile?.03:.008)+r()*(o.mobile?.035:.02),len:.3+r()*.35,o:.4+r()*.3,ph:r()*6.28,sp:.6+r()*1.0,c:C});
    star=sprite(32,[[0,'rgba(255,255,255,1)'],[.15,'rgba(225,240,255,.8)'],[.4,'rgba(190,220,255,.15)'],[1,'rgba(190,220,255,0)']]);
    cross=document.createElement('canvas');cross.width=cross.height=48;const q=cross.getContext('2d');q.drawImage(star,8,8,32,32);
    for(const hz of [0,1]){const gr=hz?q.createLinearGradient(0,0,48,0):q.createLinearGradient(0,0,0,48);gr.addColorStop(0,'rgba(220,240,255,0)');gr.addColorStop(.5,'rgba(230,245,255,.9)');gr.addColorStop(1,'rgba(220,240,255,0)');q.fillStyle=gr;hz?q.fillRect(0,23.5,48,1):q.fillRect(23.5,0,1,48);}
    for(let i=0;i<NS;i++){const big=i%9===0;stars.push({x:r(),y:r()*.9,s:big?14+r()*8:4+r()*6,big,ph:r()*6.28,sp:.7+r()*1.8,v:i%3===0?.004+r()*.006:0});}
    host.dataset.particles=String(NS);
  },
  resize(w,h){W=w;H=h;sc.width=W;sc.height=H;aw=Math.round(W/(o.mobile?2:4));ah=Math.round(H/(o.mobile?2:4));cv.width=aw;cv.height=ah;},
  draw(t,dt){
    g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,aw,ah);g.globalCompositeOperation='lighter';
    const edge=(c,u)=>c.y+c.sl*(u-.5)+c.amp*Math.sin(u*c.f+t*c.sp+c.o)+c.amp*.4*Math.sin(u*c.f*2.3-t*c.sp*1.7+c.o);
    const st=2, fq=o.mobile?.5:1;
    for(const c of cur){for(let x=0;x<aw;x+=st){const u=x/aw;
      const n=.5+.5*Math.sin(u*23*fq+t*.9+c.o)*Math.sin(u*9.7*fq-t*.5+c.o*2), n2=.5+.5*Math.sin(u*61*fq-t*1.6+c.o);
      const env=.45+.55*(.5+.5*Math.sin(u*4+t*.12+c.o*3));
      const hh=c.h*ah*(.7+.45*n+.15*n2), y=edge(c,u)*ah;
      g.globalAlpha=Math.min(1,c.a*M*env*(.45+.55*n)*(.75+.25*n2));g.drawImage(c.c,2,0,4,256,x,y-hh*.9,st,hh);}}
    for(const r of rays){const u=r.x+.015*Math.sin(t*.2+r.ph),y=edge(cur[0],u)*ah,w=Math.max(3,r.w*aw),L=r.len*ah;
      g.globalAlpha=Math.min(1,(.10+.30*Math.pow(.5+.5*Math.sin(t*r.sp+r.ph),1.5))*M);g.drawImage(r.c,u*aw-w,y-L*r.o,w*2,L);}
    g.globalAlpha=1;
    sg.globalAlpha=1;sg.clearRect(0,0,W,H);
    for(const s of stars){if(s.v){s.x+=s.v*dt;s.y+=s.v*.3*dt;if(s.x>1.02)s.x=-.02;if(s.y>.92)s.y=0;}
      sg.globalAlpha=.1+.75*Math.pow(.5+.5*Math.sin(t*s.sp+s.ph),2);sg.drawImage(s.big?cross:star,s.x*W-s.s/2,s.y*H-s.s/2,s.s,s.s);}
    sg.globalAlpha=1;}
  };
});
})();
