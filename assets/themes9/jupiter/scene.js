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

reg('jupiter',(host,o)=>{
  let bg,cv,g,pc,pg,W,H,cx,cy,rad,stars=[],rocks=[],rockSpr=[],star,gl,U=null,tex=null,c2=null,img2=null,map=null,acc=1;
  const NS=o.mobile?40:80, NR=o.mobile?6:12, TILT=-.2;
  function mkRock(r){const n=64,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d');
    const pts=[];const m=9;for(let i=0;i<m;i++){const a=i/m*6.283,d=16+r()*11;pts.push([32+Math.cos(a)*d,32+Math.sin(a)*d*.82]);}
    q.beginPath();pts.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.closePath();
    const gr=q.createLinearGradient(10,10,54,54);gr.addColorStop(0,'#b9a48e');gr.addColorStop(.45,'#6b5d52');gr.addColorStop(1,'#231d1b');q.fillStyle=gr;q.fill();
    q.save();q.clip();for(let i=0;i<7;i++){q.fillStyle=i%2?'rgba(20,15,12,.35)':'rgba(230,210,190,.16)';q.beginPath();q.arc(14+r()*36,16+r()*32,2+r()*7,0,6.283);q.fill();}q.restore();return c;}
  const VS='attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  let GAIN=o.mobile?'.75':'.72';
  const FS='precision highp float;varying vec2 v;uniform sampler2D T;uniform float rot;'+
  'float ring(float r){float a=(r-1.62)/'+(o.mobile?'.02':'.026')+',b=(r-1.70)/'+(o.mobile?'.012':'.016')+';return exp(-a*a)+.35*exp(-b*b);}'+
  'void main(){vec2 q=v*1.8;q=vec2(q.x*.98007+q.y*.19867,-q.x*.19867+q.y*.98007);float e=.26;vec3 L=normalize(vec3(-.62,.38,.68));'+
  // planet
  'float d=length(q*vec2(1.,1.05));vec4 P=vec4(0.);if(d<1.01){vec2 s=q*vec2(1.,1.05);float z=sqrt(max(0.,1.-dot(s,s)));vec3 n=normalize(vec3(s,z));'+
  'float ct=cos(.263),st=sin(.263);vec3 m=vec3(n.x,n.y*ct+n.z*st,-n.y*st+n.z*ct);'+
  'vec2 uv=vec2(fract(atan(m.x,m.z)/6.2832+rot),.5-asin(clamp(m.y,-1.,1.))/3.1416);vec3 c=texture2D(T,uv).rgb;'+
  'float df=smoothstep(-.12,.95,dot(n,L));float limb=.55+.45*pow(z,.6);vec3 col=c*(.06+'+GAIN+'*df)*limb;'+
  'col+=vec3(.9,.7,.5)*pow(1.-z,3.)*.35*df;P=vec4(col,1.-smoothstep(.992,1.004,d));}'+
  // rings
  'vec2 rp=vec2(q.x,q.y/e);float rr=length(rp);float ra=ring(rr)*'+(o.mobile?'.26':'.36')+';float lit=.55+.45*clamp(-rp.x*.5+.5,0.,1.);'+
  'if(q.y>0.){vec2 sp=vec2(rp.x*.8+rp.y*.6,0.);ra*=mix(.25,1.,smoothstep(.7,1.1,abs(rp.x*.75+rp.y*.66)));}'+
  'vec3 rc=vec3(.86,.74,.6)*lit;vec4 o;if(q.y<0.){o=vec4(rc*ra+P.rgb*P.a*(1.-ra),ra+P.a*(1.-ra));}else{o=vec4(P.rgb*P.a+rc*ra*(1.-P.a),P.a+ra*(1.-P.a));}'+
  'float h=max(0.,1.-(d-1.)/.12)*step(.99,d)*.10*clamp(dot(normalize(q),L.xy)+.4,0.,1.);o+=vec4(vec3(.95,.75,.55)*h,h);gl_FragColor=o;}';
  function initGL(){
    gl=pc.getContext('webgl',{premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:!!o.reduced});if(!gl)return false;
    const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(x));return null;}return x;};
    const a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,FS);if(!a||!b)return false;
    const pr=gl.createProgram();gl.attachShader(pr,a);gl.attachShader(pr,b);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;
    gl.useProgram(pr);const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);U=gl.getUniformLocation(pr,'rot');return true;}
  function setTex(im){
    if(gl&&U){const c=document.createElement('canvas');c.width=2048;c.height=1024;c.getContext('2d').drawImage(im,0,0,2048,1024);
      const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);
      gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);tex=tx;return;}
    const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d');q.drawImage(im,0,0,512,256);tex=q.getImageData(0,0,512,256).data;}
  function draw2d(rot){ // fallback sphere
    const n=pc.width,R=n/3.6,c=n/2;if(!map||map.n!==n){img2=pg.createImageData(n,n);map={n,list:[]};
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=(x-c)/R,Y=(c-y)/R,d=X*X+Y*Y;if(d>=1)continue;const Z=Math.sqrt(1-d);
        map.list.push((y*n+x)*4,Math.atan2(X,Z)/6.2832,Math.min(255,((.5-Math.asin(Y)/3.1416)*256)|0),.05+.75*Math.max(0,-.62*X+.38*Y+.68*Z));}}
    const D=img2.data,M=map.list;for(let i=0;i<M.length;i+=4){const u=((((M[i+1]+rot)%1)+1)%1*512)|0,s=(M[i+2]*512+u)*4,j=M[i],f=M[i+3];D[j]=tex[s]*f;D[j+1]=tex[s+1]*f;D[j+2]=tex[s+2]*f;D[j+3]=255;}
    pg.putImageData(img2,0,0);pg.strokeStyle='rgba(220,190,150,.15)';pg.lineWidth=1;pg.beginPath();pg.ellipse(c,c,R*1.62,R*.42,0,0,Math.PI);pg.stroke();}
  function planet(t){if(!tex)return;const rot=(.42-t/70)%1; // one turn every 70 s
    if(U){gl.viewport(0,0,pc.width,pc.height);gl.uniform1f(U,rot);gl.drawArrays(gl.TRIANGLES,0,3);}else draw2d(rot);}
  function moon(x,y,r,c){const gr=g.createRadialGradient(x-r*.45,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,c[0]);gr.addColorStop(.6,c[1]);gr.addColorStop(1,'#0b0a10');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.283);g.fill();}
  // [orbit radius, angle, size, colours]; desktop puts one moon on each side of the planet
  const C1=['#e8cf8a','#8a6f3c'],C2=['#d8d2c8','#77706a'];
  const moons=o.mobile?[[1.95,2.75,.08,C1],[2.6,3.05,.065,C2]]:[[2.15,2.8,.09,C1],[2.3,.3,.075,C2]];
  let nMoon=2,box=null,ro=null,T=0,key='';
  const ct=Math.cos(TILT),st=Math.sin(TILT);
  const mpos=(m,a)=>{const X=Math.cos(a)*m[0],Y=Math.sin(a)*m[0]*.26;return [X*ct-Y*st,X*st+Y*ct];};
  const mr=m=>Math.max(3,m[2]*rad);
  function drawMoons(t,front){
    for(let i=0;i<nMoon;i++){const m=moons[i],a=m[1]+.12*Math.sin(t*.05+i*2);if((Math.sin(a)>0)!==front)continue;
      const p=mpos(m,a);moon(cx+p[0]*rad,cy+p[1]*rad,mr(m),m[3]);}}
  // extents of planet + ring (+ moons over their whole swing), in planet radii
  function ext(n){let e=[-1.04,-1.0,1.04,1.0];const add=(x,y,r)=>{e=[Math.min(e[0],x-r),Math.min(e[1],y-r),Math.max(e[2],x+r),Math.max(e[3],y+r)];};
    for(let i=0;i<48;i++){const a=i/48*6.2832,X=Math.cos(a)*1.74,Y=Math.sin(a)*1.74*.26;add(X*ct-Y*st,X*st+Y*ct,0);}
    for(let i=0;i<n;i++)for(const d of [-.12,0,.12]){const p=mpos(moons[i],moons[i][1]+d);add(p[0],p[1],moons[i][2]+.03);}
    return e;}
  const absTop=e=>{let t=0;for(let n=e;n;n=n.offsetParent)t+=n.offsetTop;return t;};
  function measure(){
    const q=s=>document.querySelector(s),im=q('#tab-daily .hero-img'),tx=q('#tab-daily .hero-txt'),hd=q('header.top .tb')||q('header.top');
    if(!im||!tx||!im.offsetWidth)return null;
    const f=im.getBoundingClientRect(),x=tx.getBoundingClientRect(),ft=absTop(im);
    if(f.left<W*.4)return null;
      const hb=hd?absTop(hd)+hd.offsetHeight:80,pad=12;
      return {l:x.right+pad*2,t:hb+pad,r:W-24,b:ft-pad,want:f.left+f.width*.6};
  }
  function fit(){
    if(W<768){nMoon=2;rad=Math.round(W*.27);cx=W*.80;cy=Math.min(H*.47,395);return;}
    const m=measure();if(m)box=m;
    if(!box){const r0=Math.min(W-32,W/2+688);box={l:r0-560,t:92,r:W-24,b:250,want:r0-220};}
    const bw=box.r-box.l,bh=box.b-box.t,cap=150;
    const size=n=>{const e=ext(n);return Math.min(cap,bw/(e[2]-e[0]),bh/(e[3]-e[1]));};
    nMoon=2;while(nMoon>0&&size(nMoon)<Math.min(40,size(0)*.8))nMoon--;
    const e=ext(nMoon);rad=Math.max(8,Math.floor(size(nMoon)));
    cx=Math.max(box.l-e[0]*rad,Math.min(box.r-e[2]*rad,box.want));cy=(box.t+box.b)/2-(e[1]+e[3])/2*rad;
    host.dataset.juBox=[cx+e[0]*rad,cy+e[1]*rad,cx+e[2]*rad,cy+e[3]*rad,rad,nMoon].map(Math.round).join(',');}
  let back,bgc;
  return {t0:0,
  init(api){
    bg=api.el('img','ju-bg');bg.alt='';bg.src=o.base+(o.mobile?'bg-m.webp':'bg.webp')+'?v='+o.v;
    
    pc=api.el('canvas','ju-planet');if(!initGL()){gl=null;U=null;pc.remove();pc=api.el('canvas','ju-planet');pg=pc.getContext('2d');}
    cv=api.el('canvas','ju-fx');g=cv.getContext('2d');
    star=sprite(32,[[0,'rgba(255,255,255,1)'],[.15,'rgba(230,238,255,.8)'],[.4,'rgba(200,215,255,.15)'],[1,'rgba(200,215,255,0)']]);
    const r=rng(5);for(let i=0;i<5;i++)rockSpr.push(mkRock(r));
    for(let i=0;i<NS;i++)stars.push({x:r(),y:r(),s:4+r()*7,ph:r()*6.28,sp:.6+r()*1.6});
    for(let i=0;i<NR;i++)rocks.push({x:r(),y:r(),s:9+r()*12,vx:-.004-r()*.008,vy:.002+r()*.005,a:r()*6.28,va:(r()-.5)*1.2,tb:r()*6.28,vt:.5+r(),k:i%5});
    host.dataset.particles=String(NS+NR);
    if(!o.mobile&&window.ResizeObserver){ro=new ResizeObserver(()=>{if(api.dead)return;const m=measure();if(!m)return;const k=Object.values(m).map(Math.round).join();if(k===key)return;key=k;this.resize(W,H);this.draw(T,0);});
      for(const s of ['#tab-daily .hero','#tab-daily .hero-img','#tab-daily .hero-txt']){const e=document.querySelector(s);if(e)ro.observe(e);}}
    api.img('surface.webp',im=>{setTex(im);acc=1;});
  },
  resize(w,h){if(w!==W||h!==H)box=null;W=w;H=h;cv.width=W;cv.height=H;fit();
        const S=rad*3.6,dpr=o.mobile?Math.min(devicePixelRatio||1,1.5):Math.min(Math.max(devicePixelRatio||1,1.5),2),px=U?Math.min(800,Math.round(S*dpr)):360;
    pc.width=pc.height=px;Object.assign(pc.style,{left:(cx-S/2)+'px',top:(cy-S/2)+'px',width:S+'px',height:S+'px',transform:U?'none':'rotate('+TILT+'rad)'});acc=1;},
  draw(t,dt){T=t;
    acc+=dt;if(acc>=1/24||!dt){acc=0;planet(t);}
    g.globalAlpha=1;g.clearRect(0,0,W,H);
    for(const s of stars){const dx=s.x*W-cx,dy=s.y*H-cy;if(dx*dx+dy*dy<rad*rad*1.05)continue;g.globalAlpha=.12+.7*Math.pow(.5+.5*Math.sin(t*s.sp+s.ph),2);g.drawImage(star,s.x*W-s.s/2,s.y*H-s.s/2,s.s,s.s);}
    g.globalAlpha=.85;drawMoons(t,false);drawMoons(t,true);
    for(const r of rocks){r.x+=r.vx*dt;r.y+=r.vy*dt;r.a+=r.va*dt;r.tb+=r.vt*dt;if(r.x<-.03)r.x=1.03;if(r.y>1.03)r.y=-.03;
      const c=Math.cos(r.a),s=Math.sin(r.a),sq=.6+.4*Math.abs(Math.cos(r.tb));
      g.setTransform(c*sq,s*sq,-s,c,r.x*W,r.y*H);g.globalAlpha=.75;g.drawImage(rockSpr[r.k],-r.s/2,-r.s/2,r.s,r.s);}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;},
  destroy(){if(ro)ro.disconnect();ro=null;delete host.dataset.juBox;if(gl){const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();}gl=null;tex=null;}
  };
});
})();
