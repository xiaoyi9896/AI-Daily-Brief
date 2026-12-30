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
  const M=o.mobile, TAU=6.283185;
  const url=n=>window.yl8&&window.yl8.u?window.yl8.u('yl9/saturn/'+n,o.v):o.base+n+'?v='+o.v;
  let bg,cv,g,W=0,H=0,dpr=1,tex=null,P=[],sun=null,sunGlow,corona,star,belt,orbits,meteor=null,nextM=0,sy=0,syT=0,last=0,acc=0,rr=0;
  let mask,mg,rects=[],maskKey='',scanY=-1e9,scanSec=null,scanT=0,dirty=true,mo=null,fade=0;
  const MS=12,EXT=110;
  // name, atlas rect, radius (px @1440), tilt, pitch, spin (rev/s), phase0, atmosphere rgb, fallback
  const DEF=[
   ['mercury',256,768,256,128,12,.05,.2,.0160,.3,null,[150,140,130]],
   ['venus',512,768,256,128,19,.05,.2,.0125,.1,[255,225,170],[236,208,156]],
   ['earth',512,512,512,256,22,.38,.25,.0110,.55,[90,160,255],[60,110,190]],
   ['mars',0,768,256,128,15,.40,.25,.0100,.2,[255,160,110],[200,110,70]],
   ['jupiter',0,0,1024,512,64,.06,.12,.0086,.36,[255,225,190],[210,180,150]],
   ['saturn',0,512,512,256,47,-.30,.34,.0074,.1,[255,230,180],[225,200,155]],
   ['uranus',768,768,256,128,29,1.35,.35,.0062,.4,[150,230,240],[160,220,226]],
   ['neptune',0,896,256,128,28,.45,.25,.0052,.6,[90,140,255],[80,128,225]]];
  // desktop layout: fractions of W,H. Ecliptic leaves the Sun at the lower-left and sweeps up across the page.
  const FX=[.165,.222,.30,.375,.50,.68,.835,.925];
  let base=.735,laid=false;
  const arcY=x=>base+.03*Math.sin((x-.12)/.85*Math.PI)-.022;
  
  const LM=[[.34,.10],[.52,.15],[.70,.22],[.86,.31],[.93,.47],[.80,.64],[.95,.79],[.74,.88]];
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};

  function sphere(p,R,L){
    const N=Math.ceil(R*2)+2, c=mk(N,N), q=c.getContext('2d'), img=q.createImageData(N,N);
    const d=p.d, tw=d[3], th=d[4], ct=Math.cos(d[6]), st=Math.sin(d[6]), cp=Math.cos(d[7]), sp=Math.sin(d[7]);
    const idx=[],row=[],uu=[],sh=[],al=[],rim=[],vf=[],row1=[];
    const ring=d[0]==='saturn';
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const x=(i+.5-N/2)/R, y=(j+.5-N/2)/R, r2=x*x+y*y, r=Math.sqrt(r2);
      const a=Math.min(1,Math.max(0,(1-r)*R+.5)); if(a<=0)continue;
      const k=r>.999?.999/r:1, X=x*k,Y=y*k,Z=Math.sqrt(Math.max(0,1-X*X-Y*Y));
      // planet frame
      const x1=X*ct+Y*st, y1=-X*st+Y*ct;
      const y2=y1*cp-Z*sp, z2=y1*sp+Z*cp;
      const lat=Math.asin(Math.max(-1,Math.min(1,y2))), lon=Math.atan2(x1,z2);
      let l=X*L[0]+Y*L[1]+Z*L[2];
      let s=Math.max(0,(l+.12)/1.12); s=Math.pow(s,.85)*1.18;
      s*=.72+.28*Math.pow(Z,.5);
      if(ring){ // shadow of rings on the globe
        const lx=L[0]*ct+L[1]*st, ly=-L[0]*st+L[1]*ct, ly2=ly*cp-L[2]*sp, lz2=ly*sp+L[2]*cp;
        if(Math.abs(ly2)>.01){const tt=-y2/ly2; if(tt>0){const hx=x1+lx*tt,hz=z2+lz2*tt,hr=Math.hypot(hx,hz); if(hr>1.5&&hr<2.25)s*=.55;}}
      }
      idx.push((j*N+i)*4); const vv=Math.min(th-1.001,Math.max(0,(lat/Math.PI+.5)*th-.5)),v0=Math.floor(vv);vf.push(vv-v0);row.push((d[2]+v0)*1024);row1.push((d[2]+Math.min(th-1,v0+1))*1024);
      uu.push((lon/TAU)*tw); sh.push(.035+s); al.push(a*255);
      rim.push(d[10]?Math.pow(1-Z,2.6)*Math.max(0,l+.25)*.9:0);
    }
    Object.assign(p,{c,q,img,N,idx:Int32Array.from(idx),row:Int32Array.from(row),uu:Float32Array.from(uu),sh:Float32Array.from(sh),aa:Uint8Array.from(al),rim:Float32Array.from(rim),vf:Float32Array.from(vf),row1:Int32Array.from(row1),lastU:null});
    // halo
    if(d[10]){const h=R*1.35,hc=mk(h*2,h*2),hq=hc.getContext('2d'),col=d[10].join(',');
      const gr=hq.createRadialGradient(h,h,R*.92,h,h,h);gr.addColorStop(0,'rgba('+col+',.55)');gr.addColorStop(.35,'rgba('+col+',.16)');gr.addColorStop(1,'rgba('+col+',0)');
      hq.fillStyle=gr;hq.fillRect(0,0,h*2,h*2);
      hq.globalCompositeOperation='destination-in';const ln=Math.hypot(L[0],L[1])||1,lg=hq.createLinearGradient(h+L[0]/ln*R,h+L[1]/ln*R,h-L[0]/ln*R*.6,h-L[1]/ln*R*.6);
      lg.addColorStop(0,'#000');lg.addColorStop(1,'rgba(0,0,0,0)');hq.fillStyle=lg;hq.fillRect(0,0,h*2,h*2);p.halo=hc;p.hr=h;}
    else p.halo=null;
  }
  function spin(p,t){
    const d=p.d,tw=d[3],th=d[4],off=(d[9]-t*d[8])*tw;
    if(p.lastU===off)return; p.lastU=off;
    const D=p.img.data,n=p.idx.length,A=d[10]||[0,0,0],F=d[11];const base=d[1];
    const o2=((off%tw)+tw*2)%tw+tw*2;
    if(tex){const uu=p.uu,rw=p.row,sh=p.sh,rm=p.rim,ix=p.idx,aa=p.aa,vf=p.vf,T=tex;
      const A0=A[0],A1=A[1],A2=A[2];
      for(let i=0;i<n;i++){
        const u=uu[i]+o2,u0=u|0,f=u-u0,rw0=rw[i]+base,rw1=p.row1[i]+base,fy=vf[i];
        const c0=u0%tw,c1=(u0+1)%tw;
        const a=(rw0+c0)<<2,b=(rw0+c1)<<2,a1=(rw1+c0)<<2,b1=(rw1+c1)<<2,s=sh[i],m=rm[i],k=ix[i];
        const t0=T[a]+(T[b]-T[a])*f, t1=T[a1]+(T[b1]-T[a1])*f;
        const t2=T[a+1]+(T[b+1]-T[a+1])*f, t3=T[a1+1]+(T[b1+1]-T[a1+1])*f;
        const t4=T[a+2]+(T[b+2]-T[a+2])*f, t5=T[a1+2]+(T[b1+2]-T[a1+2])*f;
        D[k]=(t0+(t1-t0)*fy)*s+A0*m;D[k+1]=(t2+(t3-t2)*fy)*s+A1*m;D[k+2]=(t4+(t5-t4)*fy)*s+A2*m;
        D[k+3]=aa[i];}
    }else{for(let i=0;i<n;i++){const s=p.sh[i],k=p.idx[i];D[k]=F[0]*s;D[k+1]=F[1]*s;D[k+2]=F[2]*s;D[k+3]=p.aa[i];}}
    p.q.putImageData(p.img,0,0);
  }
  // ring profile
  const prof=(()=>{const r=rng(11),a=new Float32Array(512);let v=0;for(let i=0;i<512;i++){const x=1.22+i/511*1.12;v=v*.8+(r()-.5)*.12;let o;
    if(x<1.52)o=.22+.12*(x-1.22)/.3;else if(x<1.95)o=.78+.17*Math.sin((x-1.52)/.43*3.1);else if(x<2.03)o=.07;else if(x<2.27)o=(Math.abs(x-2.215)<.008)?.1:.62;else if(Math.abs(x-2.32)<.008)o=.35;else o=0;
    a[i]=Math.max(0,Math.min(1,o?o+v:0));}return a;})();
  function rings(p,R,L,thin){
    const d=p.d,ext=thin?1.95:2.36,S=Math.ceil(R*ext)+2,K=2,N=S*2*K;
    const ct=Math.cos(d[6]),st=Math.sin(d[6]),cp=Math.cos(d[7]),sp=Math.sin(d[7]);
    const T=mk(N,N),q=T.getContext('2d');
        // ring plane -> screen: x' = x1*ct + y1*st ... use matrix matching the old projection (inverse of [ct,st;-st,ct] then /sp on y)
    q.setTransform(K,0,0,K,K*S,K*S);q.transform(ct,st,-st*Math.abs(sp),ct*Math.abs(sp),0,0);
    const gr=q.createRadialGradient(0,0,0,0,0,R*ext),E=ext;
    const add=(r,c,a)=>gr.addColorStop(Math.max(0,Math.min(1,r/E)),'rgba('+c+','+a+')');
    if(thin){const c='190,230,240';add(1.50,c,0);add(1.535,c,.25);add(1.565,c,.25);add(1.585,c,0);
      add(1.70,c,0);add(1.725,c,.5);add(1.775,c,.5);add(1.80,c,0);add(E,c,0);}
    else{add(1.19,'170,150,125',0);add(1.225,'170,150,125',.2);add(1.50,'170,150,125',.32);
      for(let i=0;i<=24;i++){const x=1.52+i/24*.43;add(x,'238,218,182',(.78+.17*Math.sin(i/24*3.1))*.92);}
      add(1.955,'238,218,182',.3);add(1.975,'214,198,172',.06);add(2.025,'214,198,172',.06);add(2.045,'214,198,172',.58);
      add(2.27,'214,198,172',.58);add(2.30,'214,198,172',.2);add(2.315,'214,198,172',.3);add(2.335,'214,198,172',0);add(E,'214,198,172',0);}
    q.fillStyle=gr;q.beginPath();q.arc(0,0,R*ext,0,TAU);q.fill();
    // planet shadow on the ring (away from the sun), soft edges
    const L1x=L[0]*ct+L[1]*st, L1y=(-L[0]*st+L[1]*ct)/sp, ll=Math.hypot(L1x,L1y)||1;
    q.save();q.rotate(Math.atan2(L1y,L1x));
    const sg=q.createLinearGradient(0,-R*1.15,0,R*1.15);sg.addColorStop(0,'rgba(0,0,0,.85)');sg.addColorStop(.42,'rgba(0,0,0,.8)');sg.addColorStop(.58,'rgba(0,0,0,0)');sg.addColorStop(1,'rgba(0,0,0,0)');
    q.globalCompositeOperation='destination-out';q.fillStyle=sg;q.fillRect(-R*1.0,-R*3,-R*2,R*6);q.restore();
    // split into back (far side) and front (near side) along the major axis, with a 1px soft seam hidden by the planet
    const B=mk(N,N),F=mk(N,N),farNeg=cp>0; // old code: Z=y1*cp/sp ; back when Z<0
    for(const [C,back] of [[B,true],[F,false]]){
      const c=C.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.save();c.setTransform(K,0,0,K,K*S,K*S);c.rotate(d[6]);
      const neg=(back===farNeg);const m=1.0;
      if(!back){c.beginPath();c.arc(0,0,R*1.0,0,TAU);c.clip();}
      if(!back){c.beginPath();if(neg)c.rect(-S*2,-S*2,S*4,S*2);else c.rect(-S*2,0,S*4,S*2);c.clip();}
      c.setTransform(1,0,0,1,0,0);c.drawImage(T,0,0);
      c.restore();
      c.restore();
    }
    const dn=C0=>{const D=mk(S*2,S*2),q2=D.getContext('2d');q2.imageSmoothingEnabled=true;q2.imageSmoothingQuality='high';q2.drawImage(C0,0,0,S*2,S*2);return D;};
    p.rb=dn(B);p.rf=dn(F);p.rs=S;
  }
  function buildSun(){
    const R=sun.r*dpr,N=Math.ceil(R*2)+2,c=mk(N,N),q=c.getContext('2d');
    if(tex){const im=q.createImageData(N,N),D=im.data;
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5-N/2)/R,y=(j+.5-N/2)/R,r=Math.hypot(x,y),a=Math.min(1,Math.max(0,(1-r)*R/2+.5));if(a<=0)continue;
        const z=Math.sqrt(Math.max(0,1-Math.min(1,r*r)));
        const u=Math.floor((Math.atan2(x,z)/3.1416+.5)*500),v=Math.floor((Math.asin(Math.max(-1,Math.min(1,y)))/3.1416+.5)*127),s=((896+v)*1024+512+u)*4,k=(j*N+i)*4;
        const l=Math.pow(z,.55),n=(tex[s+1]-180)*.45;
        D[k]=255;D[k+1]=175+75*l+n;D[k+2]=70+140*l*l+n;D[k+3]=a*255;}
      q.putImageData(im,0,0);}
    else{const gr=q.createRadialGradient(N/2,N/2,0,N/2,N/2,R);gr.addColorStop(0,'#fff0c0');gr.addColorStop(.8,'#ffb050');gr.addColorStop(1,'#f08a30');q.fillStyle=gr;q.beginPath();q.arc(N/2,N/2,R,0,TAU);q.fill();}
    sun.c=c;sun.N=N;
    // soft corona: many faint overlapping lobes
    const C=256,cc=mk(C,C),cq=cc.getContext('2d'),r=rng(5);cq.globalCompositeOperation='lighter';
    for(let i=0;i<46;i++){const a=r()*TAU,d=C*(.25+r()*.07),l=C*(.06+r()*.10),x=C/2+Math.cos(a)*d,y=C/2+Math.sin(a)*d;const gr=cq.createRadialGradient(x,y,0,x,y,l);gr.addColorStop(0,'rgba(255,170,80,.10)');gr.addColorStop(1,'rgba(255,140,60,0)');cq.fillStyle=gr;cq.fillRect(x-l,y-l,l*2,l*2);}
    corona=cc;
  }
  function layout(){
    const k=M?Math.min(1.2,W/390)*.8:Math.min(1.35,Math.max(.7,Math.min(W/1440,H/900)));
    if(!M){const hm=document.querySelector('#tab-daily .hero-src'),ld=document.querySelector('#tab-daily section.lead');
      if(hm&&ld&&hm.offsetHeight&&ld.offsetHeight){laid=true;const a=hm.getBoundingClientRect().bottom+scrollY-20,b=ld.getBoundingClientRect().top+scrollY;const c=Math.min(.84,(a+b)/2/H);if(c>.5)base=c;}}
    sun=M?{x:-W*.14,y:H*.05,r:W*.26}:(()=>{const r=Math.min(H*.2,W*.14);return {x:-r+Math.max(44,W*.042),y:H*base,r};})();
    const LY=M?LM:FX.map(x=>[x,arcY(x)]);
    P=DEF.map((d,i)=>{const x=LY[i][0]*W,y=LY[i][1]*H,r=d[5]*k;let lx=sun.x-x,ly=sun.y-y,lz;const n=Math.hypot(lx,ly);lx/=n;ly/=n;lz=.8;const m=Math.hypot(lx,ly,lz);
      const p={d,x,y,r,i,L:[lx/m,ly/m,lz/m]};sphere(p,r*dpr,p.L);if(d[0]==='saturn')rings(p,r*dpr,p.L,false);if(d[0]==='uranus')rings(p,r*dpr,p.L,true);return p;});
    buildMoons(k);
    buildSun();buildBeams();beamTmp.width=beams.width;beamTmp.height=beams.height;
    // faint ecliptic path + short orbit arcs through each planet
    orbits=mk(W,H+EXT);const q=orbits.getContext('2d');
    for(const p of P){const dx=p.x-sun.x,dy=p.y-sun.y;
      if(M){const R=Math.hypot(dx,dy);q.strokeStyle='rgba(170,190,230,.08)';q.lineWidth=1;q.beginPath();q.arc(sun.x,sun.y,R,0,TAU);q.stroke();p.orb=null;continue;}
      const fl=.5,R=Math.hypot(dx,dy/fl),a0=Math.atan2(dy/fl,dx);p.orb={R,a0,fl,c:1,s:0};
      const span=Math.min(.8,260/(R*.7));q.save();q.translate(sun.x,sun.y);
      for(let j=0;j<30;j++){const f0=j/30,f1=(j+1)/30,al=.11*Math.pow(Math.sin(Math.PI*(f0+f1)/2),1.5);q.strokeStyle='rgba(175,195,235,'+al.toFixed(3)+')';q.lineWidth=1;
        q.beginPath();q.ellipse(0,0,R,R*fl,0,a0-span+2*span*f0,a0-span+2*span*f1);q.stroke();}
      q.restore();}
    belt=[];const r=rng(21),a=P[3],b=P[4];
    for(let i=0;i<(M?0:40);i++){const o3=a.orb,R=(o3.R+(b.orb.R-o3.R)*(.36+(r()-.5)*.2));belt.push({R,a:o3.a0+(r()-.5)*.5,s:.6+r()*1.1,al:.15+r()*.35,v:.004+r()*.004});}
  }
  const DRIFT=[52,64,78,92,110,128,146,164];
  // moons: parent planet index, orbit radius (planet radii), period s (negative = retrograde), phase, size (planet radii), colour
  // periods are artistic; relative order follows the real orbital periods
  const MOONS=[
   [2,'moon',2.35,26,.9,.27,[190,190,190]],
   [3,'phobos',1.55,9,.2,.11,[150,135,120]],
   [3,'deimos',2.15,20,3.6,.08,[160,148,132]],
   [4,'io',1.62,13,.4,.085,[225,205,120]],
   [4,'europa',2.08,21,2.2,.075,[215,205,190]],
   [4,'ganymede',2.62,34,4.1,.11,[170,160,150]],
   [4,'callisto',3.45,58,1.3,.10,[125,115,105]],
   [5,'enceladus',2.62,16,2.8,.045,[235,240,245]],
   [5,'rhea',2.98,27,.6,.06,[205,205,200]],
   [5,'titan',3.75,62,4.6,.12,[222,178,105]],
   [6,'titania',2.75,30,1.1,.09,[175,180,185]],
   [6,'oberon',3.35,46,4.0,.085,[160,160,165]],
   [7,'triton',2.65,-40,2.5,.11,[215,205,200]]];
  const MOON_M=new Set(['moon','io','europa','ganymede','callisto','titan']);
  let moons=[];
  function buildMoons(k){
    moons=[];
    for(const m of MOONS){
      if(M&&!MOON_M.has(m[1]))continue;
      const p=P[m[0]],r=Math.max(m[1]==='moon'?2.2:1.1,p.r*m[5]);
      const mn={d:[m[1],256,896,256,128,r,0,.1,.004,m[3]*.13,null,m[6]],r,p,a:p.r*m[2],per:m[3],ph:m[4],tint:m[6],name:m[1]};
      sphere(mn,r*dpr,p.L);moons.push(mn);
    }
    for(const p of P)p.moons=moons.filter(m=>m.p===p);
  }
  // moon centre in canvas coords; z>0 = in front of the planet. Orbit plane follows the planet's tilt/pitch.
  function moonPos(m,x,y,t){
    const d=m.p.d,a=m.ph+TAU*t/m.per,ca=Math.cos(a),sa=Math.sin(a);
    const fl=m.p.i===5?.42:m.p.i===6?.55:.36;
    const ex=ca*m.a, ey=sa*m.a*fl, ez=sa*m.a*Math.sqrt(1-fl*fl);
    const ct=Math.cos(d[6]),st=Math.sin(d[6]);
    m.z=ez; m.sx=x+ex*ct-ey*st; m.sy=y+ex*st+ey*ct;
    // hidden behind the planet disc?
    m.hide=ez<0&&Math.hypot(m.sx-x,m.sy-y)<m.p.r+m.r*.3;
  }
  function drawMoons(p,x,y,t,front){
    if(!p.moons)return;
    for(const m of p.moons){moonPos(m,x,y,t);if(m.hide||(m.z>=0)!==front)continue;
      spin(m,t);const s=1/dpr;g.drawImage(m.c,m.sx-m.N/2*s,m.sy-m.N/2*s,m.N*s,m.N*s);}
  }

  // ---------- floating meteoroids (same look as the old 土星流云 rocks) ----------
  let rocks=[],rockSpr=[];
  function mkRock(r){const n=64,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d');
    const pts=[];const m=9;for(let i=0;i<m;i++){const a=i/m*6.283,d=16+r()*11;pts.push([32+Math.cos(a)*d,32+Math.sin(a)*d*.82]);}
    q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.closePath();
    // lit from the Sun side (left)
    const gr=q.createLinearGradient(6,14,58,50);gr.addColorStop(0,'#c9b79c');gr.addColorStop(.45,'#6f6256');gr.addColorStop(1,'#221d1a');q.fillStyle=gr;q.fill();
    q.save();q.clip();for(let i=0;i<7;i++){q.fillStyle=i%2?'rgba(20,15,12,.35)':'rgba(235,220,195,.16)';q.beginPath();q.arc(14+r()*36,16+r()*32,2+r()*7,0,6.283);q.fill();}q.restore();return c;}
  function initRocks(){const r=rng(7);rockSpr=[];for(let i=0;i<5;i++)rockSpr.push(mkRock(r));rocks=[];const NR=M?2:4;
    for(let i=0;i<NR;i++)rocks.push({x:r(),y:r()*.9,s:(M?6:8)+r()*(M?5:7),vx:-.003-r()*.005,vy:.0015+r()*.003,a:r()*6.28,va:(r()-.5)*.6,tb:r()*6.28,vt:.3+r()*.5,k:i%5});}
  function drawRocks(dt){
    for(const r of rocks){if(dt){r.x+=r.vx*dt;r.y+=r.vy*dt;r.a+=r.va*dt;r.tb+=r.vt*dt;}if(r.x<-.03)r.x=1.03;if(r.y>1.03)r.y=-.03;
      const c=Math.cos(r.a),s=Math.sin(r.a),sq=.6+.4*Math.abs(Math.cos(r.tb)),X=r.x*W,Y=r.y*(H+EXT);
      const dm=dimFor(r,X,Y-sy);
      g.setTransform(dpr*c*sq,dpr*s*sq,-dpr*s,dpr*c,dpr*X,dpr*Y);g.globalAlpha=.6*fade*dm;g.drawImage(rockSpr[r.k],-r.s/2,-r.s/2,r.s,r.s);}
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;
  }

  // ---------- sun beams (god rays), pre-rendered once ----------
  let beams=null,beamFade=null;
  function buildBeams(){
    const L=Math.hypot(W,H+EXT)*1.15,BW=Math.ceil(Math.min(W,sun.x+L)),BH=Math.ceil(Math.min(H+EXT,Math.max(sun.y+L*.9,L*.6)));
    beams=mk(BW*Math.min(dpr,1),BH*Math.min(dpr,1));const q=beams.getContext('2d'),bd=Math.min(dpr,1);q.setTransform(bd,0,0,bd,0,0);
    q.globalCompositeOperation='lighter';
    const rays=M?[[.55,.07],[1.05,.05],[1.45,.08]]:[[-.42,.045],[-.2,.07],[.02,.05],[.24,.08],[.46,.05],[.68,.065],[.95,.04]];
    for(const [a,w] of rays){
      q.save();q.translate(sun.x,sun.y);q.rotate(a);
      const hw=Math.tan(w)*L;
      const lg=q.createLinearGradient(0,0,L,0);lg.addColorStop(0,'rgba(255,214,150,.0)');lg.addColorStop(.12,'rgba(255,206,140,.24)');lg.addColorStop(.45,'rgba(255,190,120,.07)');lg.addColorStop(1,'rgba(255,180,110,0)');
      q.fillStyle=lg;q.beginPath();q.moveTo(sun.r*.6,0);q.lineTo(L,-hw);q.lineTo(L,hw);q.closePath();q.fill();
      // soft edges: two wider, fainter copies
      q.globalAlpha=.45;q.beginPath();q.moveTo(sun.r*.6,0);q.lineTo(L,-hw*1.7);q.lineTo(L,hw*1.7);q.closePath();q.fill();q.globalAlpha=1;
      q.restore();}
    beams.lw=BW;beams.lh=BH;
    // fade mask: keep beams near the sun, fade them out toward the reading column
    beamFade=mk(beams.width,beams.height);const f=beamFade.getContext('2d');f.setTransform(bd,0,0,bd,0,0);
    const x0=Math.max(0,sun.x)+sun.r*(M?.9:1.1),x1=M?W*.95:W*.62;
    const gr=f.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');
    f.fillStyle=gr;f.fillRect(0,0,BW,BH);
    q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-in';q.drawImage(beamFade,0,0);
    // soften the ray edges once: downscale + upscale with smoothing (no runtime filter)
    let src=beams;for(const k of [4,3]){const t=mk(Math.ceil(beams.width/k),Math.ceil(beams.height/k)),tq=t.getContext('2d');tq.imageSmoothingEnabled=true;tq.imageSmoothingQuality='high';tq.drawImage(src,0,0,t.width,t.height);src=t;}
    const bq=beams.getContext('2d');bq.setTransform(1,0,0,1,0,0);bq.globalCompositeOperation='source-over';bq.clearRect(0,0,beams.width,beams.height);bq.imageSmoothingEnabled=true;bq.imageSmoothingQuality='high';bq.drawImage(src,0,0,beams.width,beams.height);
  }
  function drawBeams(t){
    if(!beams)return;
    g.save();g.globalCompositeOperation='lighter';
    const rot=Math.sin(t*.045)*.035, br=.72+.28*Math.sin(t*.21);
    g.translate(sun.x,sun.y);g.rotate(rot);g.translate(-sun.x,-sun.y);
    g.globalAlpha=fade*br*(M?.55:.8)*(.55+.45*(sun.al===undefined?1:sun.al));
    // masked copy: draw beams into beamTmp, mask, blit
    g.drawImage(beams,0,0,beams.lw,beams.lh);
    g.restore();
  }
  let beamTmp;
  function orbPos(ob,R,a){const x=Math.cos(a)*R,y=Math.sin(a)*R*ob.fl;return [sun.x+x*ob.c-y*ob.s,sun.y+x*ob.s+y*ob.c];}

  // ---- text-aware dimming: collect visible text line boxes (document coords) ----
  const CARDS='.co,.card,.trio-c,.arch-card,.pd-card,.pd-home-card,.pd-feat,.hero-facts,.nc,.hc,.hcard,.day,.tpc,.xp,.vc,.deep,.ac,.ag-side,.en-c,.ycal-i';
  function scan(){
    const sec=[...document.querySelectorAll('main section.tab')].find(s=>s.offsetHeight>0)||document.querySelector('main');
    rects=[];scanN++;scanSec=sec;scanY=scrollY;dirty=false;maskKey='';if(!sec)return;
    const top=-H*1.2,bot=H*2.2,rg=document.createRange();
    (function walk(el){
      const b=el.getBoundingClientRect();
      if(b.height>0&&(b.bottom<top||b.top>bot))return;
      if(b.width===0&&b.height===0&&getComputedStyle(el).display==='none')return;
      const tn=el.tagName;
      if(b.width>150&&b.height>80&&el.matches(CARDS))rects.push([b.left,b.top+scrollY,b.width,b.height,0]);if(tn==='svg'||tn==='IMG'||tn==='SCRIPT'||tn==='STYLE'||tn==='CANVAS'){if(tn==='svg'&&b.width>60)rects.push([b.left,b.top+scrollY,b.width,b.height,.6]);return;}
      const closed=tn==='DETAILS'&&!el.open;
      for(let n=el.firstChild;n;n=n.nextSibling){
        if(closed&&n.tagName!=='SUMMARY')continue;
        if(n.nodeType===1)walk(n);
        else if(n.nodeType===3&&n.data.trim().length){rg.selectNodeContents(n);for(const r of rg.getClientRects())if(r.width>2&&r.bottom>top&&r.top<bot)rects.push([r.left,r.top+scrollY,r.width,r.height,1]);}
      }})(sec);
  }
  function drawPlanet(p,x,y,t){
    spin(p,t);
    const s=1/dpr;
    if(p.halo)g.drawImage(p.halo,x-p.hr*s,y-p.hr*s,p.hr*2*s,p.hr*2*s);
    if(p.rb){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(p.rb,x-p.rs*s,y-p.rs*s,p.rs*2*s,p.rs*2*s);}
    g.drawImage(p.c,x-p.N/2*s,y-p.N/2*s,p.N*s,p.N*s);
    if(p.rf)g.drawImage(p.rf,x-p.rs*s,y-p.rs*s,p.rs*2*s,p.rs*2*s);
  }
  let stars=[];
  let lastNow=0,force=true,lastSc=-1,scv,sg,sunKey='',lastCt=null,lastBt=null,ready=false,tmr=0,tmr2=0,scanN=0;
  function paint(t,dt){
    if(!W)return;
    const now=performance.now();
    const sc0=scrollY;
    if((dirty&&(now-scanT>400||!dt))||Math.abs(sc0-scanY)>H*.9||(dt&&now-scanT>4000)){scan();scanT=now;if(!M&&!laid&&scanSec&&scanSec.id==='tab-daily'){laid=true;layout();sunKey='';}}
    syT=o.reduced?0:-Math.min(H*.10,EXT-5,sc0*.035);
    const pdt=Math.min(.1,(now-lastNow)/1000);lastNow=now;sy=dt?sy+(syT-sy)*Math.min(1,pdt*6):syT;
    const bt=sy*.3;if(bt!==lastBt){lastBt=bt;bg.style.transform='translate3d(0,'+bt+'px,0)';}
    const ct=sy;if(ct!==lastCt){lastCt=ct;cv.style.transform=scv.style.transform='translate3d(0,'+ct+'px,0)';}
    if(dt&&!force)return;
    g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H+EXT);
    for(const s of stars){g.globalAlpha=.12+.5*Math.pow(.5+.5*Math.sin(t*s.sp+s.ph),2);g.drawImage(star,s.x*W-s.s/2,s.y*(H+EXT)-s.s/2,s.s,s.s);}
    g.globalAlpha=1;
    if(!ready)return;
    fade=Math.min(1,fade+(dt?dt*1.5:0));if(o.reduced)fade=1;
    

    // sun on its own layer, repainted only when needed
    const stg=sunDim();
    sun.al=(sun.al===undefined||!dt)?stg:sun.al+(stg-sun.al)*Math.min(1,dt*4);
    const sk=Math.round(sun.al*40)+'|'+Math.round(fade*12)+'|'+(tex?1:0)+'|'+Math.floor(t*4);
    if(sk!==sunKey){sunKey=sk;const G=sun.r*3.9*(1+.02*Math.sin(t*.5));
      sg.globalCompositeOperation='source-over';sg.globalAlpha=1;sg.clearRect(0,0,scv.width,scv.height);
      const sa=fade;sg.globalAlpha=sa;sg.globalCompositeOperation='lighter';sg.drawImage(sunGlow,sun.x-G,sun.y-G,G*2,G*2);
      sg.save();sg.translate(sun.x,sun.y);sg.rotate(t*.012);const C=sun.r*2.05;sg.globalAlpha=sa*.8;sg.drawImage(corona,-C,-C,C*2,C*2);sg.restore();
      sg.globalCompositeOperation='source-over';sg.globalAlpha=fade*(M?.75:.95);const sn=sun.N/dpr;sg.drawImage(sun.c,sun.x-sn/2,sun.y-sn/2,sn,sn);
      // where text sits near the limb, fade the whole sun layer smoothly away from the screen edge
      const k=(1-sun.al);if(k>.01){const gr=sg.createLinearGradient(0,0,sun.x+sun.r+30,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.2,'rgba(0,0,0,'+(k*.15)+')');gr.addColorStop(.55,'rgba(0,0,0,'+(k*.68)+')');gr.addColorStop(1,'rgba(0,0,0,'+(k*.4)+')');
        sg.globalCompositeOperation='destination-out';sg.globalAlpha=1;sg.fillStyle=gr;sg.fillRect(0,0,scv.width,scv.height);}}
    drawBeams(t);
    g.save();g.globalAlpha=fade;g.drawImage(orbits,0,0,W,H+EXT);
    // belt
    if(belt.length){g.fillStyle='#cbbba5';const ob=P[3].orb;for(const b of belt){const a=b.a+Math.sin(t*b.v*6+b.R)*.05;const q=orbPos(ob,b.R,a);g.globalAlpha=fade*b.al;g.fillRect(q[0],q[1],b.s,b.s);}g.globalAlpha=fade;}
    for(const p of P){
      let x=p.x,y=p.y;const ph=Math.sin((t-20)*TAU/DRIFT[p.i]);
      const amp=(M?6:14)/(1+p.i*.06);
      if(p.orb){x+=ph*amp;y=arcY(x/W)*H+Math.sin((t-20)*.11+p.i*1.7)*3;}
      else{x+=ph*amp;y+=Math.cos((t-20)*.05+p.i)*amp*.5;}
      const tgt=dimFor(p,x,y+sy);p.al=(p.al===undefined||!dt)?tgt:p.al+(tgt-p.al)*Math.min(1,dt*6);g.globalAlpha=fade*p.al;
      drawMoons(p,x,y,t,false);
      drawPlanet(p,x,y,t);
      drawMoons(p,x,y,t,true);
    }
    g.restore();
    drawRocks(o.reduced?0:dt);
    // meteor
    if(!o.reduced&&dt){
      if(!meteor&&t>nextM){const r=Math.random;meteor={x:W*(.35+r()*.6),y:H*(.08+r()*.3),a:2.55+r()*.25,l:0,d:1.1+r()*.5,v:(M?260:520)};}
      if(meteor){meteor.l+=dt;const f=meteor.l/meteor.d;if(f>=1){meteor=null;nextM=t+(M?16:9)+Math.random()*10;}
        else{const c=Math.cos(meteor.a),s=Math.sin(meteor.a),x=meteor.x+c*meteor.v*meteor.l,y=meteor.y+s*meteor.v*meteor.l,len=M?60:130,al=Math.sin(f*Math.PI)*.6;
          const gr=g.createLinearGradient(x,y,x-c*len,y-s*len);gr.addColorStop(0,'rgba(235,242,255,'+al+')');gr.addColorStop(1,'rgba(160,190,255,0)');
          g.strokeStyle=gr;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x-c*len,y-s*len);g.stroke();}}}
    g.globalAlpha=1;
  }
  function sunDim(){
    const key=Math.round(scrollY/6)+':'+scanN+':'+Math.round(sy/4);if(sun.dk===key)return sun.dv;
    const cy=sun.y+sy+scrollY,R=sun.r+18;let cov=0;
    for(const r of rects){const dy=Math.max(0,Math.abs(r[1]+r[3]/2-cy)-r[3]/2);if(dy>=R)continue;const edge=sun.x+Math.sqrt(R*R-dy*dy);const ox=edge-r[0];if(ox>0)cov+=Math.min(ox,r[2])*r[3]*r[4];}
    sun.dk=key;return sun.dv=1-Math.min(1,cov/500);
  }
  // uniform per-planet dimming by how much of the disc lies behind text
  const FLOOR=M?.32:.28;
  function dimFor(p,x,y){
    const key=Math.round(scrollY/6)+':'+scanN+':'+Math.round(x/6)+':'+Math.round(y/6);if(p.dk===key)return p.dv;
    const rx=p.r*(p.rb&&p.i===5?1.8:1)+18,ry=p.r+14,cy=y+scrollY;let cov=0,card=0;
    for(const r of rects){const ox=Math.min(x+rx,r[0]+r[2])-Math.max(x-rx,r[0]);if(ox<=0)continue;const oy=Math.min(cy+ry,r[1]+r[3])-Math.max(cy-ry,r[1]);if(oy>0){if(r[4])cov+=ox*oy*r[4];else card+=ox*oy;}}
    const A=rx*ry*4,f=Math.max(Math.min(1,cov/Math.min(A*.12,350)),.7*Math.min(1,card/(A*.6)));p.dk=key;return p.dv=1-(1-FLOOR)*f;
  }
  return {t0:20,
  init(api){
    bg=api.el('img','so-bg');bg.alt='';bg.decoding='async';bg.src=url(M?'bg-m.webp':'bg.webp');
    scv=api.el('canvas','so-sun');sg=scv.getContext('2d');cv=api.el('canvas','so-fx');g=cv.getContext('2d');
    star=sprite(32,[[0,'rgba(255,255,255,1)'],[.15,'rgba(220,230,255,.7)'],[.4,'rgba(180,200,255,.1)'],[1,'rgba(180,200,255,0)']]);
    sunGlow=sprite(256,[[0,'rgba(255,190,110,.9)'],[.25,'rgba(255,170,90,.75)'],[.29,'rgba(255,150,70,.42)'],[.4,'rgba(255,130,60,.17)'],[.6,'rgba(240,110,50,.06)'],[1,'rgba(220,100,50,0)']]);
    const r=rng(3);for(let i=0;i<(M?10:26);i++)stars.push({x:r(),y:r(),s:3+r()*6,ph:r()*TAU,sp:.3+r()*.9});
    nextM=24;initRocks();beamTmp=document.createElement('canvas');
    const im=new Image();im.decoding='async';
    im.onload=()=>{if(api.dead)return;try{const c=mk(1024,1024),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0,1024,1024);tex=q.getImageData(0,0,1024,1024).data;}catch(e){tex=null;}
      ready=true;buildSun();P.forEach(p=>p.lastU=null);moons.forEach(m=>m.lastU=null);if(o.reduced){fade=1;dirty=true;clearTimeout(tmr2);tmr2=setTimeout(()=>{if(!api.dead){dirty=true;paint(last||20,0);}},1200);}paint(last||20,0);};
    im.onerror=()=>{ready=true;fade=1;paint(last||20,0);};
    im.src=url('atlas.webp');
    host.dataset.particles=String(stars.length+8);
    api.on(window,'scroll',()=>{if(o.reduced){if(Math.abs(scrollY-scanY)>H*.9)dirty=true;paint(last||20,0);}});
    mo=new MutationObserver(ms=>{for(const m of ms){if(m.target.closest&&m.target.closest('#yl9Host'))continue;dirty=true;break;}if(dirty&&o.reduced&&!tmr)tmr=setTimeout(()=>{tmr=0;if(!api.dead){dirty=true;paint(last||20,0);}},150);});
    if(o.reduced){const re=()=>{clearTimeout(tmr2);tmr2=setTimeout(()=>{if(!api.dead){dirty=true;paint(last||20,0);}},350);};api.on(document,'click',re);api.on(window,'hashchange',re);api.on(window,'load',re);}
    const main=document.querySelector('main');if(main)mo.observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['class','open','hidden']});
  },
  resize(w,h){W=w;H=h;dpr=Math.min(devicePixelRatio||1,M?1.25:1.5);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);dirty=true;layout();
    cv.style.height=(H+EXT)+'px';cv.height=Math.round((H+EXT)*dpr);
    scv.width=Math.ceil(Math.min(W,sun.x+sun.r*4));scv.height=Math.ceil(Math.min(H+EXT,sun.y+sun.r*4));scv.style.width=scv.width+'px';scv.style.height=scv.height+'px';sunKey='';},
  draw(t,dt){last=t;force=true;paint(t,dt);},
  destroy(){if(mo)mo.disconnect();clearTimeout(tmr);clearTimeout(tmr2);}
  };
});
})();
