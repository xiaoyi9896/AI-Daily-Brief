(function(){
var root=document.documentElement,RECS=null,on=false,SKIP=".xkw,.tr-arrows,.tr-d-up,.tr-d-down,.tr-d-dn,.rc.up,.rc.dn,.yup,.ydn,.mono,#ylSkinSwitch,.yl-skin-fx,[data-semantic-color],.yl-world";
var RE=/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,\/]\s*([\d.]+%?)\s*)?\)/g;
var ATTRS=['fill','stroke','stop-color','color','flood-color','style'],Q='[style],[fill],[stroke],[stop-color],[color],[flood-color]';
var seenEls=new WeakSet();
var AH=211.698,AS=0.964,NH=218.889,NS=0.574;
function h2r(h,l,s){h=((h%360)+360)%360/360;var q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;function c(t){t=(t+1)%1;var v=t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;return Math.round(v*255);}return c(h+1/3)+','+c(h)+','+c(h-1/3);}
function MAP(r,g,b){var mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(d<3)return null;var l=(mx+mn)/510,s=(d/255)/(1-Math.abs(2*l-1)),h;
h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;if(h<66||h>186||s<.06)return null;var ch=d/255;
if(l<.2||s<.36||(l>.9&&ch<.08)){var sat=Math.min(s,Math.max(NS,.18))*(l<.2?.85:l>.9?.6:.75);return h2r(l>=.2&&l>.5?AH:NH,l,sat);}
return h2r(AH+(h-152)*.18,l,Math.min(1,s*Math.min(1,AS+.1)));}
function mapVal(v){return v.replace(RE,function(full,hx,r,g,b,a){
 if(hx){if(hx.length===3)hx=hx.replace(/./g,'$&$&');r=parseInt(hx.substr(0,2),16);g=parseInt(hx.substr(2,2),16);b=parseInt(hx.substr(4,2),16);a=hx.length===8?(parseInt(hx.substr(6,2),16)/255).toFixed(3):null;}
 else{r=Math.round(+r);g=Math.round(+g);b=Math.round(+b);}
 var o=MAP(r,g,b);if(!o)return full;return a!=null?'rgba('+o+','+a+')':'rgb('+o+')';});}
function grab(el){if(seenEls.has(el)||el.closest(SKIP))return;seenEls.add(el);
 for(var i=0;i<ATTRS.length;i++){var k=ATTRS[i],v=el.getAttribute(k);if(!v||(v.indexOf('#')<0&&v.indexOf('rgb')<0))continue;
  var n=mapVal(v);if(n===v)continue;el.setAttribute(k,n);RECS.push([el,k,v,n]);}}
function scan(n){if(n.matches(Q))grab(n);n.querySelectorAll(Q).forEach(grab);}
function enter(){if(on)return;on=true;RECS=[];seenEls=new WeakSet();document.body.querySelectorAll(Q).forEach(grab);}
function leave(){if(!on)return;on=false;RECS.forEach(function(r){var now=r[0].getAttribute(r[1]);
  if(now===r[3])r[0].setAttribute(r[1],r[2]);
  else{var extra=(now||'').match(/--m[xy]\s*:[^;]+/g);r[0].setAttribute(r[1],r[2]+(extra?';'+extra.join(';'):''));}});RECS=null;}
// undo our colors synchronously, before the shared switcher recolors the DOM for the next theme
var sa=root.setAttribute;
root.setAttribute=function(n,v){if(n==='data-yl-skin'&&v!=='rainwindow')leave();return sa.call(this,n,v);};
function sync(){if(root.getAttribute('data-yl-skin')==='rainwindow')enter();else leave();}
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-yl-skin']});
new MutationObserver(function(ms){if(!on)return;ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1)scan(n);});});}).observe(document.body,{childList:true,subtree:true});
sync();})();

(function(){
'use strict';
const root=document.documentElement, box=document.getElementById('ylrw');
if(!box||window.ylRainInfo) return;
const $=id=>document.getElementById(id);
const rainC=$('ylrwRain'), glassC=$('ylrwGlass'), bloomC=$('ylrwBloom'), boltC=$('ylrwBolt');
const sky=$('ylrwSky'), glow=$('ylrwGlow'), lit=$('ylrwSkyLit'), btn=$('ylrwFlashBtn');
const rc=rainC.getContext('2d'), gc=glassC.getContext('2d');
const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
const R=Math.random, rnd=(a,b)=>a+R()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};

const P={warm:.52,bok:.95,rain:1.08,drop:1,flash:1,tint:'190,215,255'};
let W=0,H=0,dpr=1,mobile=false,active=false,raf=0,last=0,clock=0;
const phase='night';
let reduced=mq.matches, flashOn=true, quality=1;
try{flashOn=localStorage.getItem('yl_rain_flash')!=='0';}catch(e){}
let far=[],near=[],beads=[],movers=[],trails=[],orbs=[],sprites=[],orbSpr={};
let gust=0,gustT=0,gustHold=0,nextGust=6,ang=-12,dens=.86;
let nextFlash=rnd(20,40), fl=null, spawnT=0, repop=0;
let perfAcc=0,perfN=0,warm=0,slowN=0;

/* 0 at centre -> 1 at edges */
const edge=x=>clamp(Math.abs(x-W/2)/(W/2),0,1);
const rainK=x=>[.74,.85,1][edge(x)<.4?0:edge(x)<.72?1:2];
const dropK=x=>mobile? .5+.4*edge(x) : .42+.58*Math.pow(edge(x),1.3);
function pickX(power){for(let i=0;i<8;i++){const x=R()*W;const k=mobile?.6:.3;if(R()<k+(1-k)*Math.pow(edge(x),power))return x;}return R()<.5?R()*W*.18:W-R()*W*.18;}

/* ---------- sprites ---------- */
function makeSprites(){
  sprites=[];
  const tints=['150,195,255','255,196,120','200,220,255'];
  for(let v=0;v<12;v++){
    const tint=tints[v%3], S=64, c=mk(S,S*1.25), g=c.getContext('2d');
    const cx=S/2, cy=S*.66, r=S*.42, ry=r*(1.0+R()*.15), tear=.1+R()*.6, lean=(R()-.5)*5;
    const path=()=>{g.beginPath();
      g.moveTo(cx+lean,cy-ry-tear*6);
      g.bezierCurveTo(cx+r*.45+lean,cy-ry-tear*5,cx+r,cy-ry*.55,cx+r,cy+ry*.1);
      g.bezierCurveTo(cx+r,cy+ry*.7,cx+r*.55,cy+ry,cx,cy+ry);
      g.bezierCurveTo(cx-r*.55,cy+ry,cx-r,cy+ry*.7,cx-r,cy+ry*.1);
      g.bezierCurveTo(cx-r,cy-ry*.55,cx-r*.45+lean,cy-ry-tear*5,cx+lean,cy-ry-tear*6);g.closePath();};
    path();
    // lens: darker upper body, light refracted into the lower body
    let gr=g.createLinearGradient(0,cy-ry-6,0,cy+ry);
    gr.addColorStop(0,'rgba(2,6,16,.62)');gr.addColorStop(.42,'rgba(8,16,34,.28)');
    gr.addColorStop(.7,'rgba('+tint+',.16)');gr.addColorStop(1,'rgba('+tint+',.55)');
    g.fillStyle=gr;g.fill();
    g.save();path();g.clip();
    gr=g.createRadialGradient(cx+r*.1,cy+ry*.72,0,cx+r*.1,cy+ry*.72,r*.75);
    gr.addColorStop(0,'rgba('+tint+',.6)');gr.addColorStop(1,'rgba('+tint+',0)');
    g.fillStyle=gr;g.fillRect(0,0,S,S*1.3);
    path();g.lineWidth=5;g.strokeStyle='rgba(0,4,12,.5)';g.stroke();
    g.restore();
    path();gr=g.createLinearGradient(0,cy-ry,0,cy+ry);
    gr.addColorStop(0,'rgba(220,235,255,.35)');gr.addColorStop(.45,'rgba(200,220,255,.06)');gr.addColorStop(1,'rgba('+tint+',.7)');
    g.lineWidth=1.8;g.strokeStyle=gr;g.stroke();
    g.save();g.translate(cx-r*.36,cy-ry*.42);g.rotate(-.6);
    gr=g.createRadialGradient(0,0,0,0,0,r*.3);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.45,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.scale(1,.65);g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.3,0,7);g.fill();g.restore();
    sprites.push({c,warm:v%3===1});
  }
  for(const [k,col] of [['warm','255,170,70'],['cool','80,170,255'],['rose','255,120,90']]){
    const c=mk(128,128),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'rgba('+col+',.55)');gr.addColorStop(.55,'rgba('+col+',.5)');gr.addColorStop(.74,'rgba('+col+',.62)');gr.addColorStop(.84,'rgba('+col+',.3)');gr.addColorStop(1,'rgba('+col+',0)');
    g.fillStyle=gr;g.fillRect(0,0,128,128);orbSpr[k]=c;
  }
}
function pickSpr(x){ // mostly warm on the left, cool on the right, matching the photo
  const w=R()<(x<W*.5?.6:(phase==='dusk'?.45:.15));
  const base=Math.floor(R()*4)*3;return sprites[base+(w?1:(R()<.5?0:2))].c;}
function drawDrop(g,s,x,y,r,a,stretch){const w=r*2.4,h=w*1.25*(stretch||1);g.globalAlpha=a;g.drawImage(s,x-w/2,y-h*.53,w,h);}

/* ---------- bloom (pre-baked once per size) ---------- */
const img=new Image();
function bakeBloom(){
  if(!img.complete||!img.naturalWidth||!W)return;
  const sc=.25,w=Math.round(W*sc),h=Math.round(H*sc);bloomC.width=w;bloomC.height=h;
  const g=bloomC.getContext('2d');
  const s=Math.max(W/img.naturalWidth,H/img.naturalHeight),iw=img.naturalWidth*s*sc,ih=img.naturalHeight*s*sc;
  const t=mk(w,h),tg=t.getContext('2d');
  tg.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);
  try{const d=tg.getImageData(0,0,w,h),p=d.data;
    for(let i=0;i<p.length;i+=4){const l=Math.max(p[i],p[i+1],p[i+2]);const k=clamp((l-90)/140,0,1);p[i+3]=255*k*.8;}
    tg.putImageData(d,0,0);}catch(e){bloomC.style.display='none';return;}
  g.clearRect(0,0,w,h);
  if('filter' in g){g.filter='blur(5px)';g.drawImage(t,0,0);g.filter='blur(12px)';g.drawImage(t,0,0);g.filter='none';}
  else{const q=mk(w/8,h/8);q.getContext('2d').drawImage(t,0,0,q.width,q.height);g.drawImage(q,0,0,w,h);}
  if(!mobile){const m=g.createLinearGradient(0,0,w,0);m.addColorStop(0,'rgba(0,0,0,.3)');m.addColorStop(.5,'rgba(0,0,0,.5)');m.addColorStop(.75,'#000');g.globalCompositeOperation='destination-in';g.fillStyle=m;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';}
}
img.onload=bakeBloom;

/* ---------- build scene ---------- */
function area(){return clamp((W*H)/(1440*900),.85,1.5);}
function newStreak(isNear,any){
  const o={x:rnd(-60,W+260),y:0,v:0,l:0,b:Math.floor(R()*3)};
  o.v=isNear?rnd(1250,1650):rnd(650,900);o.l=isNear?rnd(44,78)*(mobile?.75:1):rnd(14,30)*(mobile?.8:1);
  o.y=any?rnd(-100,H):rnd(-160,-20);
  if(!any)o.x=rnd(-20,W+H*.45);return o;}
function newBead(cluster){
  const x=cluster?cluster.x+(R()-.5)*40:pickX(.9), y=cluster?cluster.y+(R()-.5)*40:rnd(-5,H+5);
  const big=R()<.2, r=big?rnd(5,9):1.8+Math.pow(R(),2)*4.2;
  return {x,y,r,s:pickSpr(x),dead:false};}
function drawBead(b){drawDrop(gc,b.s,b.x,b.y,(b.r<2.5?.8:1)*dropK(b.x)*P.drop);}
function redrawGlass(){
  gc.setTransform(dpr,0,0,dpr,0,0);gc.clearRect(0,0,W,H);
  for(const b of beads)if(!b.dead)drawBead(b);
  gc.globalAlpha=1;}
function orbPos(o){
  const side=R();
  o.left=side<P.warm;
  o.x=o.left?rnd(-.05,.36)*W:rnd(.6,1.05)*W;
  if(phase==='dusk'&&R()<.3)o.x=R()*W;
  o.y=rnd(.18,.9)*H;o.k=o.left?(phase==='dusk'&&R()<.25?'rose':'warm'):(phase==='dusk'&&R()<.3?'warm':'cool');
  o.r=rnd(14,46)*(mobile?.65:1);o.vx=rnd(-5,5);o.vy=rnd(-2.5,2.5);o.a=rnd(.1,.24)*(o.left&&!mobile?.6:1);o.ph=R()*6.28;o.sp=rnd(.2,.5);return o;}
function buildOrbs(){orbs=[];const n=Math.round((mobile?8:16)*Math.max(.6,quality));for(let i=0;i<n;i++)orbs.push(orbPos({}));}
function buildRain(){
  const tot=mobile?150:Math.round(390*Math.min(area(),1.15));
  const n=Math.round(tot*quality), nn=Math.round(n*.2);
  far=[];near=[];for(let i=0;i<n-nn;i++)far.push(newStreak(false,true));for(let i=0;i<nn;i++)near.push(newStreak(true,true));}
let beadN=0;
function buildBeads(){
  beadN=Math.round((mobile?150:480*area())*(quality<1?.4+.6*quality:1));
  beads=[];let seed=null;
  for(let i=0;i<beadN;i++){const b=newBead(seed&&R()<.25?seed:null);beads.push(b);if(R()<.15)seed=b;}
  redrawGlass();}
function resize(){
  const w=window.innerWidth,h=window.innerHeight;
  if(w===W&&Math.abs(h-H)<120&&mobile)return; // ignore mobile URL-bar jitter
  W=w;H=h;mobile=W<768;dpr=Math.min(window.devicePixelRatio||1,mobile?1.25:1.5);
  for(const [c,hh] of [[rainC,H],[glassC,H],[boltC,H*.35]]){c.width=Math.round(W*dpr);c.height=Math.round(hh*dpr);}
  movers=[];trails=[];buildRain();buildOrbs();buildBeads();bakeBloom();
  if(!reduced){for(let i=0;i<(mobile?2:4);i++)spawnMover(true);}
  render(0);}

/* ---------- sliding drops ---------- */
function spawnMover(now){
  let x=pickX(.6);
  let y=rnd(.04,.55)*H;
  // gather around an existing cluster
  const m={x,y,r:now?rnd(7.5,10):3,target:rnd(8,11)*(mobile?.8:1),v:0,base:rnd(90,190),st:now?'slide':'grow',t:0,hold:0,drift:0,ph:R()*6,s:pickSpr(x),acc:0,tr:{pts:[{x,y,t:clock}],w:0,life:5}};
  if(now){m.v=m.base;m.hold=rnd(.4,1.2);}
  m.tr.w=m.target*.4;trails.push(m.tr);movers.push(m);}
function eatBeads(m){
  for(const b of beads){
    if(b.dead||Math.abs(b.y-m.y)>m.r+b.r||Math.abs(b.x-m.x)>(m.r+b.r)*.85)continue;
    b.dead=true;m.r=Math.min(12,Math.sqrt(m.r*m.r+b.r*b.r*.6));m.v+=12;
    const e=b.r*2.2;gc.clearRect(b.x-e,b.y-e*1.3,e*2,e*2.4);
    for(const o of beads)if(!o.dead&&o!==b&&Math.abs(o.x-b.x)<e+o.r*2.2&&Math.abs(o.y-b.y)<e*1.3+o.r*2.8){
      // repaint only inside the cleared rect to avoid double-drawing
      gc.save();gc.beginPath();gc.rect(b.x-e,b.y-e*1.3,e*2,e*2.4);gc.clip();drawBead(o);gc.restore();}}
}
function stepMovers(dt){
  spawnT-=dt;
  const cap=Math.max(1,Math.round((mobile?3:7)*quality));
  if(spawnT<=0&&movers.length<cap){spawnMover(false);spawnT=rnd(.7,2.2)*(mobile?1.8:1)/quality;}
  for(let i=movers.length-1;i>=0;i--){
    const m=movers[i];m.t+=dt;
    if(m.st==='grow'){m.r+=dt*2.6;if(m.r>=m.target){m.st='slide';m.hold=rnd(.5,1.4);m.v=20;}continue;}
    m.hold-=dt;
    if(m.st==='pause'){if(m.hold<=0){m.st='slide';m.hold=rnd(.4,1.5);}continue;}
    if(m.hold<=0&&R()<.7){m.st='pause';m.hold=rnd(.15,.7);m.v=0;m.drift=rnd(-40,40);continue;}
    else if(m.hold<=0){m.hold=rnd(.4,1.2);m.drift=rnd(-45,45);}
    m.v+=(m.base*(.7+m.r/25)-m.v)*Math.min(1,dt*4);
    m.drift*=Math.pow(.25,dt);
    m.ph+=dt*7;
    m.x+=(m.drift+Math.sin(m.ph)*14)*dt*(.6+m.v/200);
    const dy=m.v*dt;m.y+=dy;m.acc+=dy;m.r-=dy*.0016;
    if(m.acc>7){m.acc=0;eatBeads(m);
      if(R()<.05){const b={x:m.x+(R()-.5)*2,y:m.y-m.r*3,r:rnd(1.3,2.4),s:m.s,dead:false};beads.push(b);drawBead(b);}}
    const pts=m.tr.pts,l=pts[pts.length-1];
    if(m.y-l.y>5){pts.push({x:m.x,y:m.y,t:clock});m.tr.w=m.r*.38;}
    if(m.y>H+30)movers.splice(i,1);}
  for(let i=trails.length-1;i>=0;i--){const t=trails[i];while(t.pts.length>1&&clock-t.pts[1].t>t.life)t.pts.shift();
    if(clock-t.pts[t.pts.length-1].t>t.life&&!movers.some(m=>m.tr===t))trails.splice(i,1);}
  repop+=dt*(beadN/22);
  while(repop>=1){repop-=1;let n=0;for(const b of beads)if(!b.dead)n++;
    if(n<beadN){if(beads.length>beadN*1.6)beads=beads.filter(b=>!b.dead);const b=newBead();beads.push(b);drawBead(b);}}
}

/* ---------- lightning ---------- */
function jag(x0,y0,x1,y1,d){if(d<3)return[[x0,y0],[x1,y1]];const mx=(x0+x1)/2+rnd(-d,d),my=(y0+y1)/2+rnd(-d*.3,d*.3);
  const a=jag(x0,y0,mx,my,d/2);a.pop();return a.concat(jag(mx,my,x1,y1,d/2));}
function makeBolt(cx){
  const g=boltC.getContext('2d'),h=H*.35;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,h);
  const x0=cx+rnd(-20,20),len=h*rnd(.7,.95);
  const main=jag(x0,-4,x0+rnd(-60,60),len,len*.16);
  const segs=[[main,1.6,.95]];
  for(let i=0;i<3;i++){const p=main[Math.floor(main.length*rnd(.25,.65))],L=len*rnd(.2,.4),s=R()<.5?-1:1;
    const br=jag(p[0],p[1],p[0]+s*L*.7,p[1]+L*.7,L*.2);segs.push([br,.8,.55]);
    const q=br[Math.floor(br.length/2)];segs.push([jag(q[0],q[1],q[0]+s*L*.35,q[1]+L*.3,L*.1),.5,.35]);}
  g.lineJoin='round';g.lineCap='round';
  g.shadowColor='rgba(140,180,255,.9)';g.shadowBlur=8;
  for(const [pts,w,a] of segs){g.strokeStyle='rgba(220,232,255,'+a+')';g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();}
  g.shadowBlur=0;}
// exactly two flickers, ~0.4s fade each
function env(t){
  const one=(u,pk)=>u<0?0:u<.06?pk*(u/.06):pk*Math.pow(Math.max(0,1-(u-.06)/.42),1.6);
  return Math.max(one(t,.7),one(t-.36,1));}
function applyFlash(e){sky.style.visibility='visible';sky.style.opacity=e>0.002?(e*P.flash).toFixed(3):'0';}
function flash(opt){
  opt=opt||{};
  if(!active||reduced||!flashOn)return false;
  // keep the storm off-centre so the headline column stays calm
  const cx=opt.x!=null?W*opt.x:(mobile?(R()<.5?rnd(.12,.25):rnd(.75,.88)):rnd(.62,.88))*W;
  const pct=(cx/W*100).toFixed(1);
  const col='175,200,255';
  glow.style.background='radial-gradient('+(mobile?'60%':'26%')+' 95% at '+pct+'% 8%,rgba('+col+',.46) 0%,rgba('+col+',.2) 45%,rgba('+col+',0) 100%)';
  const m='radial-gradient('+(mobile?'70%':'34%')+' '+(H*.38)+'px at '+pct+'% 0,#000 0%,transparent 100%)';
  lit.style.webkitMaskImage=m;lit.style.maskImage=m;lit.style.opacity=mobile?'.45':'.6';
  const bolt=opt.bolt!=null?!!opt.bolt:R()<.5;
  if(bolt)makeBolt(cx);boltC.style.display=bolt?'block':'none';
  fl={t:0,hold:opt.hold||0,frozen:!!opt.hold};
  if(fl.frozen)applyFlash(1);
  return true;}
window.ylRainFlash=o=>flash(Object.assign({bolt:true},typeof o==='object'?o:{}));
function stopFlash(){fl=null;sky.style.opacity='0';sky.style.visibility='';}
function syncBtn(){const on=flashOn&&!reduced;$('ylrwFlashState').textContent=on?'开':'关';btn.classList.toggle('on',on);btn.setAttribute('aria-checked',on?'true':'false');
  btn.title=reduced?'系统已开启"减少动态效果"，闪电已关闭':'切换远处天际闪电';btn.disabled=reduced;}
btn.addEventListener('click',e=>{e.stopPropagation();flashOn=!flashOn;try{localStorage.setItem('yl_rain_flash',flashOn?'1':'0');}catch(x){}if(!flashOn)stopFlash();else{nextFlash=clock+rnd(20,40);flash({bolt:true});}syncBtn();});

/* ---------- simulation & draw ---------- */
function step(dt){
  clock+=dt;
  nextGust-=dt;
  if(nextGust<=0&&gustHold<=0){gustT=rnd(.6,1);gustHold=rnd(3,6);}
  if(gustHold>0){gustHold-=dt;if(gustHold<=0){gustT=0;nextGust=rnd(8,16);}}
  gust+=(gustT-gust)*Math.min(1,dt*.8);
  ang=-12-9*gust+Math.sin(clock*.4)*1.2;dens=.86+.14*gust;
  const rad=ang*Math.PI/180,dx=Math.tan(rad),sp=1+.25*gust;
  for(const arr of [far,near])for(const s of arr){const d=s.v*sp*dt;s.y+=d;s.x+=d*dx;
    if(s.y-s.l>H||s.x<-80){s.y=rnd(-140,-10);s.x=rnd(-20,W+H*.45);}}
  for(const o of orbs){o.x+=o.vx*dt;o.y+=o.vy*dt;o.ph+=o.sp*dt;if(o.x<-80||o.x>W+80)o.vx=-o.vx;if(o.y<H*.1||o.y>H*.95)o.vy=-o.vy;}
  stepMovers(dt);
  if(flashOn){
    if(clock>=nextFlash){nextFlash=clock+rnd(20,40);flash();}
    if(fl){if(fl.frozen){fl.hold-=dt;if(fl.hold<=0)stopFlash();}else{fl.t+=dt;if(fl.t>.9)stopFlash();else applyFlash(env(fl.t));}}}
}
function streaks(arr,widths,alphas,dx,dy,isNear){
  const n=Math.floor(arr.length*dens);
  for(let z=0;z<3;z++)for(let b=0;b<2;b++){
    rc.beginPath();
    for(let i=0;i<n;i++){const s=arr[i];if((s.b===2?1:0)!==b)continue;const e=edge(s.x);if((e<.4?0:e<.72?1:2)!==z)continue;rc.moveTo(s.x-dx*s.l,s.y-s.l);rc.lineTo(s.x,s.y);}
    rc.lineWidth=widths*(b?1.25:1);rc.strokeStyle='rgba('+P.tint+','+Math.min(1,alphas[b+1]*P.rain*[.74,.85,1][z]).toFixed(3)+')';rc.stroke();}
}
let gradCache={};
function gradFor(a){const k=a.toFixed(3)+P.tint+W;let g=gradCache[k];if(g)return g;
  g=rc.createLinearGradient(0,0,W,0);for(let i=0;i<=10;i++)g.addColorStop(i/10,'rgba('+P.tint+','+Math.min(1,a*rainK(W*i/10)).toFixed(3)+')');return gradCache[k]=g;}
function render(){
  rc.setTransform(dpr,0,0,dpr,0,0);rc.globalAlpha=1;rc.clearRect(0,0,W,H);
  for(const o of orbs){rc.globalAlpha=clamp(o.a*P.bok*(.7+.3*Math.sin(o.ph))*(.35+.65*edge(o.x)+(mobile?.2:0)),0,.6);rc.drawImage(orbSpr[o.k],o.x-o.r,o.y-o.r,o.r*2,o.r*2);}
  if(reduced){rc.globalAlpha=1;return;}
  rc.globalAlpha=1;
  const dx=Math.tan(ang*Math.PI/180);
  streaks(far,.9,[.16,.21,.32],dx,1,false);
  streaks(near,1.7,[.17,.23,.32],dx,1,true);
}
// trails & movers live on a glass-front canvas -> drawn into gc? Use overlay on same dynamic canvas above static beads.
function renderGlassDyn(){
  const g=rc;g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;
  if(reduced)return;
  g.lineCap='round';
  for(const t of trails){const p=t.pts;g.lineWidth=t.w;
    for(let i=1;i<p.length;i+=3){const j=Math.min(p.length-1,i+2),age=(clock-p[j].t)/t.life;if(age>=1)continue;
      const a=(1-age)*(.75*dropK(p[j].x)+.1);
      g.strokeStyle='rgba('+P.tint+','+(a*.22).toFixed(3)+')';g.beginPath();g.moveTo(p[i-1].x,p[i-1].y);for(let k=i;k<=j;k++)g.lineTo(p[k].x,p[k].y);g.stroke();}
    g.lineWidth=Math.max(.8,t.w*.3);
    g.strokeStyle='rgba(230,240,255,'+(.16*dropK(p[0].x)).toFixed(3)+')';g.beginPath();
    let st=false;for(let i=0;i<p.length;i++){if(clock-p[i].t>t.life*.5)continue;if(!st){g.moveTo(p[i].x-t.w*.25,p[i].y);st=true;}else g.lineTo(p[i].x-t.w*.25,p[i].y);}g.stroke();}
  g.globalAlpha=1;
  for(const m of movers){const a=Math.min(1,.55+.5*dropK(m.x));const s=1+Math.min(.35,m.v/600);drawDrop(g,m.s,m.x,m.y,m.r,a,s);}
  g.globalAlpha=1;
}
function refit(){const a=W,b=H;resize();if(a!==W||b!==H)renderGlassDyn();};
function downgrade(){quality=Math.max(.4,+(quality-.25).toFixed(2));buildRain();buildBeads();buildOrbs();}
function frame(ts){
  raf=0;if(!active||reduced||document.hidden)return;
  raf=requestAnimationFrame(frame);
  if(!last){last=ts;return;}
  const ms=ts-last;last=ts;if(ms<=0)return;
  if(mobile&&ms<250){warm+=ms;if(warm>1500){perfAcc+=ms;perfN++;
    if(perfAcc>2000){if(perfAcc/perfN>20.5&&quality>.4){if(++slowN>=(mobile?1:2)){downgrade();slowN=0;}}else slowN=0;perfAcc=0;perfN=0;}}}
  step(Math.min(ms,50)/1000);render();renderGlassDyn();}
function start(){if(active&&!reduced&&!document.hidden&&!raf){last=0;raf=requestAnimationFrame(frame);}}
function halt(){if(raf)cancelAnimationFrame(raf);raf=0;}
function sync(){
  const on=root.getAttribute('data-yl-skin')==='rainwindow';
  if(on&&!W){img.src=(location.pathname.indexOf('/archive/')>=0?'../':'')+'assets/'+'themes/rainwindow-night.webp';lit.style.backgroundImage='url("'+img.src+'")';makeSprites();refit();}
  if(on!==active){active=on;if(on){nextFlash=clock+rnd(20,40);start();}else{halt();stopFlash();}}
}
let rt=0;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(W){gradCache={};refit();}},150);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();stopFlash();}else start();});
const onMq=()=>{reduced=mq.matches;syncBtn();stopFlash();if(!W)return;movers=[];trails=[];if(reduced){halt();render();renderGlassDyn();}else start();};
mq.addEventListener?mq.addEventListener('change',onMq):mq.addListener(onMq);
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-yl-skin']});
window.ylRainInfo=()=>({active,running:!!raf,phase,reduced,flashOn,quality,dpr,rain:reduced?0:Math.floor(far.length*dens)+Math.floor(near.length*dens),beads:beads.filter(b=>!b.dead).length,movers:movers.length,angle:+ang.toFixed(1),nextFlashIn:+(nextFlash-clock).toFixed(1),centerRain:rainK(W/2),flash:!!fl});
syncBtn();sync();
})();
