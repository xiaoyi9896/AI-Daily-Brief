
(function(){const U=n=>window.yl8.u('yl9/nebula/'+n+'.webp','621ee1fc');
  const root=document.documentElement, cv=document.getElementById('ylNebLite'), g=cv.getContext('2d');
  const fx=document.getElementById('ylLabNebulaFx'), beamsEl=document.getElementById('ylLabBeams');
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const M=120; // margin around beam sprites (css px)
  let clouds=[], beams=[], beamImgs={}, raf=0, DPR=1, ready=false, last=0;
  const baseImgs={}, vigImgs={};
  for(const t of ['d','m']){ const a=new Image(); a.src=U('neb-base-'+t); a.onload=()=>{ if(active()) draw(performance.now()); }; baseImgs[t]=a;
    const v=new Image(); v.src=U('neb-vig-'+t); v.onload=()=>{ if(active()) draw(performance.now()); }; vigImgs[t]=v; }
  function bez(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
    const sx=t=>((ax*t+bx)*t+cx)*t, sy=t=>((ay*t+by)*t+cy)*t, dx=t=>(3*ax*t+2*bx)*t+cx;
    return x=>{ if(x<=0)return 0; if(x>=1)return 1; let t=x; for(let i=0;i<8;i++){const e=sx(t)-x; if(Math.abs(e)<1e-6)break; const d=dx(t); if(Math.abs(d)<1e-6)break; t-=e/d;}
      if(!(t>=0&&t<=1)){let lo=0,hi=1;t=x;for(let i=0;i<30;i++){if(sx(t)<x)lo=t;else hi=t;t=(lo+hi)/2;}}
      return sy(t);} }
  const easeIO=bez(0.42,0,0.58,1);
  function altEase(t,dur,delay){ // alternate infinite, t/dur/delay in ms
    let lt=t-delay; if(lt<0) lt=0; const n=Math.floor(lt/dur); let p=(lt-n*dur)/dur; if(n%2===1)p=1-p; return easeIO(p); }
  const active=()=>root.hasAttribute('data-yl8')&&root.dataset.ylSkin==='nebula' && !root.hasAttribute('data-yl9');
  function load(){
    if(ready) return; ready=true;
    clouds=[...fx.querySelectorAll('img.cloud')].map((im,i)=>({im, delay:-[0,6000,11000][i]||0}));
    Promise.all(clouds.map(c=>c.im.decode().catch(()=>{}))).then(()=>draw(performance.now()));
  }
  function beamList(){
    const tag=innerWidth<768?'m':'d';
    beams=[...beamsEl.querySelectorAll('.yl-lb')].map((d,i)=>{
      const st=d.style; return {i, left:d.offsetLeft, top:d.offsetTop, w:d.offsetWidth, h:d.offsetHeight,
        dur:parseFloat(st.getPropertyValue('--dur'))*1000||11000, del:parseFloat(st.getPropertyValue('--del'))*1000||0,
        ang:parseFloat(st.getPropertyValue('--ang'))||-22, tag};
    });
    // offsets are 0 while display:none -> compute from inline style (vw)
    beams.forEach((b,i)=>{ const d=beamsEl.querySelectorAll('.yl-lb')[i];
      b.left=parseFloat(d.style.left)/100*innerWidth; b.top=-0.18*innerHeight; b.w=parseFloat(d.style.width)/100*innerWidth; b.h=1.4*innerHeight; });
    beams.forEach(b=>{ const k=b.tag+b.i; if(!beamImgs[k]){ const im=new Image(); im.src=U('neb-beam-'+b.tag+'-'+b.i); im.onload=()=>{ if(active()) draw(performance.now()); }; beamImgs[k]=im; } });
  }
  function resize(){ DPR=0.5; cv.width=Math.round(innerWidth*DPR); cv.height=Math.round(innerHeight*DPR); if(active()){ beamList(); draw(performance.now()); } }
  function draw(t){
    const W=innerWidth,H=innerHeight;
    g.setTransform(DPR,0,0,DPR,0,0); g.globalAlpha=1; g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H);
    const tag0=W<768?'m':'d'; const base=baseImgs[tag0], vig=vigImgs[tag0];
    if(base.complete&&base.naturalWidth) g.drawImage(base,0,0,W,H);
    const still=RM.matches;
    for(const c of clouds){
      if(!c.im.complete||!c.im.naturalWidth) continue;
      let tx=0,ty=0,sc=1,op=1;
      if(!still){ const e=altEase(t,17000,c.delay); tx=(-7+15*e)/100*W; ty=(-3+7*e)/100*H; sc=0.94+0.18*e; op=0.78+0.22*e; }
      // transform-origin center (default), base inset:0 => element box = viewport
      const w=W*sc, h=H*sc, x=(W-w)/2+tx, y=(H-h)/2+ty;
      g.globalCompositeOperation='screen'; g.globalAlpha=op; g.drawImage(c.im,x,y,w,h);
    }
    if(vig.complete&&vig.naturalWidth){ g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.drawImage(vig,0,0,W,H); }
    const bop=0.62; // night: #ylLabBeams opacity
    for(const b of beams){
      const im=beamImgs[b.tag+b.i]; if(!im||!im.complete||!im.naturalWidth) continue;
      let dx=0, rot=b.ang, sx=1, op=0.52;
      if(!still){ const e=altEase(t,b.dur,b.del);
        // piecewise keyframes 0/50/100 with ease-in-out between keyframes
        const lt=Math.max(0,t-b.del), n=Math.floor(lt/b.dur); let p=(lt-n*b.dur)/b.dur; if(n%2===1)p=1-p;
        let A,B,q;
        if(p<0.5){q=easeIO(p/0.5);A=[ -3,0,0.92,0.32];B=[2,3,1.12,0.66];} else {q=easeIO((p-0.5)/0.5);A=[2,3,1.12,0.66];B=[5,-2,0.96,0.40];}
        const L=(k)=>A[k]+(B[k]-A[k])*q;
        dx=L(0)/100*W; rot=b.ang+L(1); sx=L(2); op=L(3);
      } else { rot=0; }
      g.save(); g.globalCompositeOperation='screen'; g.globalAlpha=op*bop;
      const ox=b.left+b.w/2, oy=b.top; // transform-origin: top center
      g.translate(ox,oy);
      if(!still){ g.translate(dx,0); g.rotate(rot*Math.PI/180); g.scale(sx,1); }
      g.translate(-ox,-oy);
      g.translate(b.left,b.top);
      g.drawImage(im,-M,-M,im.naturalWidth/2,im.naturalHeight/2);
      g.restore();
    }
    g.globalAlpha=1; g.globalCompositeOperation='source-over';
  }
  function loop(t){ raf=0; if(!active()) return; draw(t); raf=requestAnimationFrame(loop); }
  function kick(){ if(active()){ load(); beamList(); if(RM.matches){ if(raf)cancelAnimationFrame(raf); raf=0; draw(performance.now()); } else if(!raf && !document.hidden) raf=requestAnimationFrame(loop); } else if(raf){cancelAnimationFrame(raf); raf=0;} }
  window.yl8Neb=kick;
  addEventListener('resize',resize); document.addEventListener('visibilitychange',kick); RM.addEventListener('change',kick);
  DPR=0.5; cv.width=Math.round(innerWidth*DPR); cv.height=Math.round(innerHeight*DPR);
  kick();
})();
