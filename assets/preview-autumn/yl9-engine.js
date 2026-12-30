(function(){
var root=document.documentElement,RECS=null,SKIP='.xkw,.tr-arrows,.tr-d-up,.tr-d-down,.tr-d-dn,.rc.up,.rc.dn,.yup,.ydn,.mono,#ylSkinSwitch,.yl-skin-fx,[data-semantic-color],#ylLabBg,#yl9Host,#ylLabOrigBg,#ylLabBeams';
var RE=/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,\/]\s*([\d.]+%?)\s*)?\)/g;
var ATTRS=['fill','stroke','stop-color','color','flood-color','style','bgcolor'];
function mapVal(v,skin){if(skin==='nebula'&&v.indexOf('--c:')>=0)return v.split('--c:').map(function(p,i){if(!i)return mapVal0(p,skin);var j=p.indexOf(';');return j<0?p:p.slice(0,j)+mapVal0(p.slice(j),skin);}).join('--c:');return mapVal0(v,skin);}function mapVal0(v,skin){return v.replace(RE,function(full,hx,r,g,b,a){
 if(hx){if(hx.length===3)hx=hx.replace(/./g,'$&$&');r=parseInt(hx.substr(0,2),16);g=parseInt(hx.substr(2,2),16);b=parseInt(hx.substr(4,2),16);a=hx.length===8?(parseInt(hx.substr(6,2),16)/255).toFixed(3):null;}
 else{r=Math.round(+r);g=Math.round(+g);b=Math.round(+b);}
 var o=MAP(r,g,b,skin);if(!o)return full;return a!=null?'rgba('+o+','+a+')':'rgb('+o+')';});}
var T={"12,28,18":"--rc57","22,128,72":"--rc110","52,211,153": "--rc27", "5,17,11": "--rc136", "7,26,17": "--rc164", "13,44,29": "--rc165", "236,253,245": "--rc166", "5,150,105": "--rc104", "6,78,59": "--rc121", "236,254,255": "--rc79", "45,212,191": "--rc8", "4,47,46": "--rc77", "15,118,110": "--rc98", "74,222,128": "--rc7", "16,52,33": "--rc167", "167,243,208": "--rc35", "12,42,27": "--rc168", "134,239,172": "--rc26", "18,46,28": "--rc169", "110,231,183": "--rc106", "18,54,34": "--rc170", "168,195,178": "--rc113", "94,234,212": "--rc69", "240,253,250": "--rc78", "63,125,78": "--rc0", "15,157,138": "--rc171", "47,133,90": "--rc172", "92,148,13": "--rc173", "16,163,127": "--rc174", "118,185,0": "--rc175", "7,193,96": "--rc176", "22,101,52": "--rc96", "240,253,244": "--rc177", "20,184,166": "--rc52", "34,197,94": "--rc140", "18,37,26": "--rc61", "44,70,56": "--rc91", "158,186,168": "--rc55", "5,46,36": "--rc178", "209,250,229": "--rc151", "26,51,38": "--rc88", "19,78,74": "--rc179", "17,94,89": "--rc180", "70,97,82": "--rc11", "236,252,203": "--rc68", "217,249,157": "--rc75", "22,163,74": "--rc53", "93,122,104": "--rc13", "213,230,216": "--rc70", "20,83,45": "--rc120", "15,61,58": "--rc181", "204,251,241": "--rc182", "153,246,228": "--rc76", "15,157,88": "--rc1", "204,245,102": "--rc183"},CS=null,CK=null;var COOL=function(r,g,b){var mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<8||b!==mn)return null;
var R=r/255,G=g/255,B=b/255,X=mx/255,N=mn/255,d=X-N,l=(X+N)/2,s=l>.5?d/(2-X-N):d/(X+N),h=(R===X?(G-B)/d:2+(B-R)/d)*60;if(h<20||h>68)return null;
function hsl(h,l,s){var a=s*Math.min(l,1-l);return [0,8,4].map(function(n){var k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));});}
function L(c){c=c.map(function(v){return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];}
var nh=262-(h-20)/48*62,ns=s<.5?s:Math.max(.75,Math.min(s,.95)),t=L([R,G,B]),lo=0,hi=1;
for(var i=0;i<16;i++){var m=(lo+hi)/2;if(L(hsl(nh,m,ns))<t)lo=m;else hi=m;}
return hsl(nh,l>.3?Math.max(l,lo):l,ns).map(function(v){return Math.round(v*255);}).join(',');},CC={};function MAP(r,g,b,s){var v=T[r+','+g+','+b];if(!v){if(s!=='nebula')return null;var q=r+','+g+','+b;return q in CC?CC[q]:(CC[q]=COOL(r,g,b));}if(CK!==s){CS=getComputedStyle(root);CK=s;}return CS.getPropertyValue(v).trim()||null;}
function grab(el){if(el.closest(SKIP))return;var rec=null;for(var i=0;i<ATTRS.length;i++){var v=el.getAttribute(ATTRS[i]);if(v&&(v.indexOf('#')>=0||v.indexOf('rgb')>=0)){if(!rec)rec={el:el,a:{},out:{}};rec.a[ATTRS[i]]=v;}}if(rec)RECS.push(rec);}
var Q='[style],[fill],[stroke],[stop-color],[color],[flood-color]';
function collect(){RECS=[];document.body.querySelectorAll(Q).forEach(grab);}
window.yl9Repaint=function(){if(cur&&RECS){paint(RECS,cur,false);}cur=null;CK=null;sync();};
var cur=null;
function paint(list,skin,on){for(var i=0;i<list.length;i++){var r=list[i];for(var k in r.a){var now=r.el.getAttribute(k);
 if(k in r.out&&now!==r.out[k]&&now!==null){r.a[k]=fixBack(r,k,now);}
 var nv=on?mapVal(r.a[k],skin):r.a[k];r.out[k]=nv;if(now!==nv)r.el.setAttribute(k,nv);}}}
function fixBack(r,k,now){if(k!=='style')return now;var keep={};r.a[k].split(';').forEach(function(d){var i=d.indexOf(':');if(i>0)keep[d.slice(0,i).trim()]=d.slice(i+1);});
 return now.split(';').map(function(d){var i=d.indexOf(':');if(i<0)return d;var n=d.slice(0,i).trim();return (n in keep&&/--|color|fill|stroke|background|border/.test(n)&&norm(mapVal(keep[n],cur||root.getAttribute('data-yl-skin')))===norm(d.slice(i+1)))?n+':'+keep[n]:d;}).join(';');}
function norm(s){return s.replace(/\s+/g,'');}
function sync(){var skin=root.getAttribute('data-yl-skin'),on=!!(skin&&root.hasAttribute('data-yl8')&&["goldenpeak", "saturn", "aurora", "nebula", "desert", "firefly", "cloudsea", "greenwindow", "maple", "forestreal"].indexOf(skin)>=0);if(!on){if(cur&&RECS){paint(RECS,cur,false);RECS=null;}cur=null;return;}
 if(skin===cur)return;if(!RECS)collect();if(cur){paint(RECS,cur,false);}cur=skin;paint(RECS,skin,true);}
window.yl8Unpaint=function(){if(cur&&RECS){paint(RECS,cur,false);RECS=null;}cur=null;CK=null;};
new MutationObserver(function(ms){if(!cur)return;var st=RECS.length;ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType!==1||n.hasAttribute('data-rc'))return;if(n.matches(Q))grab(n);n.querySelectorAll(Q).forEach(grab);});});if(RECS.length>st)paint(RECS.slice(st),cur,true);}).observe(document.body,{childList:true,subtree:true});
document.querySelectorAll(Q).forEach(function(n){});
sync();})();

(function(){
const T={"goldenpeak":{"id":"goldenpeak","bg0":"#0b1326","bg1":"#192a4d","bg2":"#101a30","acRgb":"251,191,36","gRgb":"253,224,71","beamColor":"rgba(251,191,36, 0.24)","beamColor2":"rgba(253,224,71, 0.18)","beamAngle":"-60deg","beams":10,"particle":"goldDust","v":"823ab811","fixed":"morning","hasLab":true,"labOnly":false},"saturn":{"id":"saturn","bg0":"#05070f","bg1":"#141c32","bg2":"#0a0e1c","acRgb":"246,207,142","gRgb":"207,227,255","beamColor":"rgba(243,217,164, 0.24)","beamColor2":"rgba(253,241,214, 0.18)","beamAngle":"0deg","beams":0,"particle":"stars","v":"892b6233","fixed":"night","hasLab":false,"labOnly":false},"aurora":{"id":"aurora","bg0":"#050a1a","bg1":"#0d1f3d","bg2":"#071126","acRgb":"94,234,212","gRgb":"165,180,252","beamColor":"rgba(94,234,212, 0.24)","beamColor2":"rgba(165,180,252, 0.18)","beamAngle":"0deg","beams":0,"particle":"stars","v":"b7f55923","fixed":"night","hasLab":false,"labOnly":false},"nebula":{"id":"nebula","bg0":"#070616","bg1":"#1b1442","bg2":"#0c0a24","acRgb":"192,132,252","gRgb":"249,168,212","beamColor":"rgba(192,132,252, 0.24)","beamColor2":"rgba(249,168,212, 0.18)","beamAngle":"-22deg","beams":5,"particle":"stars","v":"621ee1fc","fixed":"night","hasLab":false,"labOnly":true},"desert":{"id":"desert","bg0":"#1b1208","bg1":"#3f280e","bg2":"#241709","acRgb":"252,211,77","gRgb":"254,240,138","beamColor":"rgba(252,211,77, 0.24)","beamColor2":"rgba(254,240,138, 0.18)","beamAngle":"-32deg","beams":6,"particle":"goldDust","v":"ac1f635e","fixed":"noon","hasLab":true,"labOnly":false},"firefly":{"id":"firefly","bg0":"#120e1f","bg1":"#2a2040","bg2":"#1a1429","acRgb":"204,245,102","gRgb":"246,185,138","beamColor":"rgba(204,245,102, 0.24)","beamColor2":"rgba(246,185,138, 0.18)","beamAngle":"-14deg","beams":4,"particle":"fireflies","v":"fc4bd31e","fixed":"dusk","hasLab":true,"labOnly":false},"cloudsea":{"id":"cloudsea","bg0":"#0e172a","bg1":"#263154","bg2":"#1c1f3b","acRgb":"253,164,175","gRgb":"254,215,170","beamColor":"rgba(253,164,175, 0.24)","beamColor2":"rgba(254,215,170, 0.18)","beamAngle":"-20deg","beams":6,"particle":"mist","v":"9c6b6208","fixed":"morning","hasLab":true,"labOnly":false},"greenwindow":{"id":"greenwindow","bg0":"#0a1a12","bg1":"#1c3a26","bg2":"#11261a","acRgb":"163,230,160","gRgb":"253,231,168","beamColor":"rgba(163,230,160, 0.24)","beamColor2":"rgba(253,231,168, 0.18)","beamAngle":"-32deg","beams":5,"particle":"goldDust","v":"402ab048","fixed":null,"hasLab":false,"labOnly":false},"maple":{"id":"maple","bg0":"#140b0a","bg1":"#2e1713","bg2":"#1c0e0c","acRgb":"255,126,107","gRgb":"245,193,86","beamColor":"rgba(255,214,132, 0.20)","beamColor2":"rgba(245,193,86, 0.14)","beamAngle":"-34deg","beams":5,"particle":"petals","v":"082c768d","fixed":"dusk","hasLab":false,"labOnly":false},"forestreal":{"id":"forestreal","bg0":"#071a11","bg1":"#103020","bg2":"#0c2418","acRgb":"52,211,153","gRgb":"253,230,138","beamColor":"rgba(253,230,138, 0.22)","beamColor2":"rgba(52,211,153, 0.14)","beamAngle":"-36deg","beams":6,"particle":"goldDust","v":"e660cf6e","fixed":"morning","hasLab":false,"labOnly":false}},root=document.documentElement,Y=window.yl8,B=Y.B;
let cur=null,parts=[],usingMod=false,active=null,activePhase=null,token=0,stage=null;
const cache={};
const L=[];const mk=(tag,id)=>{const e=document.createElement(tag);e.id=id;e.setAttribute('aria-hidden','true');L.push(e);return e;};
const bgEl=mk('div','ylLabBg'),host=mk('div','yl9Host'),origBgEl=mk('div','ylLabOrigBg'),fx=mk('div','ylLabNebulaFx');
mk('div','ylLabVignette');mk('canvas','ylNebLite');
const beamsEl=mk('div','ylLabBeams'),canvas=mk('canvas','ylLabCanvas'),ctx=canvas.getContext('2d');
function resize(){if(!cur)return;canvas.width=innerWidth;canvas.height=innerHeight;if(!usingMod&&labRM.matches)drawStatic();}
addEventListener('resize',resize);
function buildBeams(t) {
    beamsEl.innerHTML = '';
    const n = t.beams || 5;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'yl-lb';
      const left = (6 + (86 / n) * i + (i % 2 ? 3 : -2)).toFixed(1);
      const w = (7 + (i % 3) * 3.5).toFixed(1);
      const dur = (8.5 + (i % 4) * 1.9).toFixed(1);
      const del = (-i * 1.7).toFixed(1);
      const c = i % 2 === 0 ? t.beamColor : t.beamColor2;
      d.style.cssText = `left:${left}vw;width:${w}vw;background:linear-gradient(180deg, ${c} 0%, rgba(255,255,255,0.02) 78%, transparent 100%);--ang:${t.beamAngle};--dur:${dur}s;--del:${del}s;`;
      beamsEl.appendChild(d);
    }
  }

  function initParticles(mode) {
    parts = [];
    const W = canvas.width, H = canvas.height;
    const count = mode === 'rain' ? 68 : mode === 'stars' ? 54 : mode === 'petals' ? 36 : 44;
    for (let i = 0; i < count; i++) {
      parts.push({
        x: Math.random() * W, y: Math.random() * H,
        r: mode === 'petals' ? (3.5 + Math.random() * 4.5) : mode === 'fireflies' ? (1.8 + Math.random() * 2.6) : (1.0 + Math.random() * 2.2),
        vx: mode === 'rain' ? -1.4 : mode === 'vortexDust' ? (0.45 + Math.random() * 0.65) : ((Math.random() - 0.5) * 0.45),
        vy: mode === 'embers' ? -(0.45 + Math.random() * 0.9) : mode === 'rain' ? (6.5 + Math.random() * 4.5) : mode === 'petals' ? (0.55 + Math.random() * 0.85) : ((Math.random() - 0.5) * 0.35),
        ph: Math.random() * Math.PI * 2, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.03
      });
    }
  }

  let labRaf = 0;
  const labActive = () => cur && !usingMod && !document.hidden;
  const labRM = matchMedia('(prefers-reduced-motion: reduce)');
  function drawStatic(){ const W = canvas.width, H = canvas.height; ctx.clearRect(0, 0, W, H); if (!cur) return; const mode = cur.particle, rgb = cur.acRgb, grgb = cur.gRgb;
    for (const p of parts) { const cx = Math.abs(p.x - W * 0.5) / (W * 0.5), za = 0.28 + 0.72 * Math.min(1, cx * 1.25), a = (mode === 'mist' ? 0.16 : 0.64) * 0.72 * za;
      ctx.fillStyle = `rgba(${p.ph > 3.14 ? rgb : grgb}, ${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, mode === 'mist' ? p.r * 3 : p.r, 0, Math.PI * 2); ctx.fill(); } }
  function kickLab() { if (labActive() && labRM.matches) { if (labRaf) cancelAnimationFrame(labRaf); labRaf = 0; drawStatic(); } else if (labActive()) { if (!labRaf) labRaf = requestAnimationFrame(tick); } else { if (labRaf) cancelAnimationFrame(labRaf); labRaf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); } }
  labRM.addEventListener('change', kickLab);
  document.addEventListener('visibilitychange', kickLab);
  function tick() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (cur) {
      const mode = cur.particle;
      const rgb = cur.acRgb, grgb = cur.gRgb;
      for (const p of parts) {
        p.ph += 0.025;
        p.x += p.vx + (mode === 'petals' || mode === 'fireflies' ? Math.sin(p.ph) * 0.45 : 0);
        p.y += p.vy; p.rot += p.vr;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        const cx = Math.abs(p.x - W * 0.5) / (W * 0.5);
        const za = 0.28 + 0.72 * Math.min(1, cx * 1.25);
        const pulse = 0.45 + 0.55 * Math.sin(p.ph);
        if (mode === 'rain') {
          ctx.strokeStyle = `rgba(${rgb}, ${(0.22 * za).toFixed(3)})`;
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 16); ctx.stroke();
        } else if (mode === 'petals') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(${rgb}, ${(0.66 * za).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        } else if (mode === 'fireflies') {
          const a = 0.80 * pulse * za;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
          g.addColorStop(0.45, `rgba(${grgb}, ${(a * 0.42).toFixed(3)})`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
        } else {
          const a = (mode === 'mist' ? 0.16 : 0.64) * pulse * za;
          ctx.fillStyle = `rgba(${p.ph > 3.14 ? rgb : grgb}, ${a.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, mode === 'mist' ? p.r * 3 : p.r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    labRaf = labRM.matches ? 0 : requestAnimationFrame(tick);
  }

  
const views=(()=>{try{const o=JSON.parse(localStorage.getItem('yl8_views')||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}})();
const grad=t=>'radial-gradient(62% 52% at 24% 16%, rgba('+t.acRgb+', 0.34), transparent 62%), radial-gradient(56% 52% at 78% 22%, rgba('+t.gRgb+', 0.24), transparent 66%), linear-gradient(155deg, '+t.bg0+' 0%, '+t.bg1+' 52%, '+t.bg2+' 100%)';
const phaseOf=t=>t.fixed||root.getAttribute('data-sun-phase')||'noon';
const viewOf=t=>t.labOnly?'orig':(t.hasLab&&views[t.id]==='orig'?'orig':'real');
const vb=document.getElementById('yl8ViewBar');
function loadJs(src){return cache[src]||(cache[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete cache[src];s.remove();no(new Error(src));};document.head.appendChild(s);}));}
function clearHost(){host.textContent='';for(const a of [...host.attributes])if(a.name!=='id'&&a.name!=='aria-hidden')host.removeAttribute(a.name);}
function unmount(){token++;if(active){const m=window.YL9[active];active=null;activePhase=null;try{m&&m.unmount&&m.unmount();}catch(e){console.warn('YL9 unmount',e);}}
 clearHost();root.removeAttribute('data-yl9');root.removeAttribute('data-yl9-phase');usingMod=false;}
function lab(){canvas.width=innerWidth;canvas.height=innerHeight;buildBeams(cur);initParticles(cur.particle);kickLab();}
function render(){
 const t=cur,id=t.id,view=viewOf(t);unmount();
 root.setAttribute('data-lab-view',view);root.setAttribute('data-lab-tod',phaseOf(t));root.setAttribute('data-yl9-pal','');
 root.toggleAttribute('data-yl9-labonly',!!t.labOnly);root.toggleAttribute('data-yl9-phased',!t.fixed);
 if(vb)vb.querySelectorAll('[data-yl8-view]').forEach(b=>b.setAttribute('aria-pressed',b.getAttribute('data-yl8-view')===view?'true':'false'));
 beamsEl.innerHTML='';parts=[];
 if(view==='real'){usingMod=true;kickLab();const my=++token,base=Y.u('yl9/'+id+'/','').split('?')[0];
  loadJs(Y.u('yl9/'+id+'/scene.js',t.v)).then(()=>{if(my!==token)return;activePhase=phaseOf(t);root.setAttribute('data-yl9',id);root.setAttribute('data-yl9-phase',activePhase);active=id;
   window.YL9[id].mount(host,{mobile:matchMedia('(max-width:767px)').matches,reduced:labRM.matches,base:base,v:t.v,phase:activePhase});
  }).catch(e=>{if(my!==token)return;console.warn('YL9 fallback',e);unmount();root.setAttribute('data-lab-view','orig');origBgEl.style.background=grad(t);lab();});
 }else{origBgEl.style.background=grad(t);lab();
  if(id==='nebula'){if(!fx.children.length)for(let i=1;i<=3;i++){const im=new Image();im.className='cloud n'+i;im.alt='';im.src=Y.u('yl9/nebula/neb-n'+i+'.webp',t.v);fx.appendChild(im);}
   const my=token;loadJs(Y.u('yl9/nebula/scene.js',t.v)).then(()=>{if(my===token&&window.yl8Neb)window.yl8Neb();},()=>{});}}
}
if(vb)vb.addEventListener('click',e=>{const b=e.target.closest('[data-yl8-view]');if(!b||!cur||!cur.hasLab)return;e.stopPropagation();const v=b.getAttribute('data-yl8-view');if(v===viewOf(cur))return;views[cur.id]=v;try{localStorage.setItem('yl8_views',JSON.stringify(views));}catch(x){}render();});
function phase(){if(!cur||cur.fixed)return;const ph=phaseOf(cur);root.setAttribute('data-lab-tod',ph);
 if(active&&ph!==activePhase){activePhase=ph;root.setAttribute('data-yl9-phase',ph);const m=window.YL9[active];try{m&&m.setPhase&&m.setPhase(ph);}catch(e){console.warn(e);}}}
new MutationObserver(phase).observe(root,{attributes:true,attributeFilter:['data-sun-phase']});
window.yl8E={show(id){if(cur&&cur.id===id)return;cur=T[id];if(!L[0].isConnected)document.body.prepend(...L);root.setAttribute('data-yl8','');render();if(window.yl9Repaint)window.yl9Repaint();},
 stop(){if(!cur)return;unmount();cur=null;kickLab();beamsEl.innerHTML='';parts=[];canvas.width=canvas.height=0;L.forEach(e=>e.remove());
  for(const a of ['data-yl8','data-lab-view','data-lab-tod','data-yl9-pal','data-yl9-labonly','data-yl9-phased'])root.removeAttribute(a);
  if(window.yl8Unpaint)window.yl8Unpaint();if(window.yl8Neb)window.yl8Neb();}};
})();