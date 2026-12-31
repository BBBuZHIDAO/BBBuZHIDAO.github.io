'use strict';

(() => {
const section = document.querySelector('#scales');
const lens = section.querySelector('.lens');
const canvas = lens.querySelector('canvas');
const stack = canvas.parentElement;
const chapters = Array.from(section.querySelectorAll('.stop'));
const dial = section.querySelector('.journey-scale');
const ticks = Array.from(dial.querySelectorAll('a'));
const header = document.querySelector('.top');
const motion = matchMedia('(prefers-reduced-motion: reduce), (max-height: 540px)');

const clamp = x => Math.max(0, Math.min(1,x));
const smooth = (from,to,x) => {
  const a = clamp((x-from)/(to-from));
  return a*a*(3-2*a);
};

// A geometric illustration of two honeycomb sheets, not trajectory data.
// Project both sheets with one continuous camera, from a bond to the interface.
function makeCrystal(canvas) {
  const ctx = canvas.getContext('2d');
  const overlay=stack.querySelector('.flux');
  const flux=overlay.getContext('2d');
  if (!ctx || !flux) return null;
  const edge = new Set(), sites = [], bonds = [], ids = new Map();
  const ring = 5;
  for (let row=-ring;row<=ring;row++) {
    for (let col=-ring;col<=ring;col++) {
      if (Math.abs(row + col) > ring) continue;
      const hex = [];
      for (let j=0;j<6;j++) {
        const a = j * Math.PI / 3;
        const x = 1.5 * col + Math.cos(a);
        const y = Math.sqrt(3) * (row + col / 2) + Math.sin(a);
        const key = Math.round(x*100) + ',' + Math.round(y*100);
        if (!ids.has(key)) {
          ids.set(key,sites.length);
          sites.push({x,y,kind:j%2});
        }
        hex.push(ids.get(key));
      }
      hex.forEach((i,k) => {
        const j = hex[(k+1)%6];
        const key = Math.min(i,j) * 1000 + Math.max(i,j);
        if (!edge.has(key)) { bonds.push([i,j]); edge.add(key); }
      });
    }
  }

  // Bake diffuse, rim and softbox reflections once. Mip levels keep
  // the distant atoms smooth without a WebGL dependency.
  function sphere(base) {
    const n=384, sprite=document.createElement('canvas');
    sprite.width=sprite.height=n;
    const c=sprite.getContext('2d'), image=c.createImageData(n,n);
    for(let k=0;k<n*n;k++){
      const x=2*(k%n+.5)/n-1, y=2*(Math.floor(k/n)+.5)/n-1;
      const d=x*x+y*y;
      if(d>1) continue;
      const z=Math.sqrt(1-d);
      const light=Math.max(0,.61*z-.43*x-.665*y);
      const rim=Math.pow(1-z,2.2);
      const softbox=Math.exp(-14*(x+.37)**2-66*(y+.48)**2);
      const spot=Math.exp(-120*(x+.39)**2-160*(y+.52)**2);
      const side=Math.exp(-180*(x-.86)**2-5*(y+.18)**2);
      const bounce=Math.exp(-60*(y-.78)**2-4*(x+.2)**2);
      for(let ch=0;ch<3;ch++) {
        image.data[4*k+ch]=base[ch]*(.15+.9*light+.2*bounce+.3*rim)
          + rim*100 + softbox*78 + spot*75 + side*(ch===2?70:55);
      }
      image.data[4*k+3]=Math.min(255,(1-d)*n*88);
    }
    c.putImageData(image,0,0);
    const levels=[sprite];
    for (const side of [96,32]) {
      const small=document.createElement('canvas');
      small.width=small.height=side;
      small.getContext('2d').drawImage(levels.at(-1),0,0,side,side);
      levels.push(small);
    }
    return levels;
  }
  const balls=[[242,102,48],[238,221,202],[105,122,145]].map(sphere);
  const rod=document.createElement('canvas');
  rod.width=8; rod.height=64;
  const brush=rod.getContext('2d'), gradient=brush.createLinearGradient(0,0,0,64);
  ['#453a32','#ddc3aa','#ac9280','#564743','#332827','#473b38'].forEach((v,i)=>gradient.addColorStop(i/5,v));
  brush.fillStyle=gradient; brush.fillRect(0,0,8,64);

  const coords=sites.map(()=>({}));
  let w=0,h=0,density=1;
  const resize=()=>{
    const dpr=Math.min(2,devicePixelRatio,2200/canvas.clientWidth);
    density=dpr;
    w=overlay.width=canvas.width=Math.round(canvas.clientWidth*dpr);
    h=overlay.height=canvas.height=Math.round(canvas.clientHeight*dpr);
  };
  const left=sites.findIndex(a=>Math.hypot(a.x-1,a.y)<.001);
  const right=sites.findIndex(a=>Math.hypot(a.x-2,a.y)<.001);

  // Attractive pair, drawn as equal and opposite vectors along one bond.
  // Both arrow tails stay on the projected centres as the sheet rotates.
  function forces(p) {
    const contrast=1-smooth(.09,.47,p);
    if (!contrast || left===-1 || right===-1) return;
    const a=coords[left], b=coords[right];
    const dx=b.x-a.x, dy=b.y-a.y, dist=Math.hypot(dx,dy);
    const dpr=w/canvas.clientWidth;
    const u=Math.min(dpr*1.22,dist/126), angle=Math.atan2(dy,dx);
    const length=dist*.398;
    ctx.save();
    ctx.globalAlpha=contrast;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    for(const [point,sign] of [[a,1],[b,-1]]) {
      ctx.save();
      ctx.translate(point.x,point.y);
      ctx.rotate(angle+(sign<0?Math.PI:0));
      ctx.scale(u,u);
      const end=length/u;
      ctx.beginPath();
      ctx.moveTo(0,0);ctx.lineTo(end,0);
      ctx.moveTo(end-9,-5);ctx.lineTo(end,0);ctx.lineTo(end-9,5);
      ctx.strokeStyle='#212021bb';ctx.lineWidth=4.6;ctx.stroke();
      ctx.strokeStyle='#fff8e6';ctx.lineWidth=2.4;ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);
      ctx.fillStyle='#fff8e6';ctx.fill();
      ctx.restore();
    }
    ctx.font='italic 600 '+Math.round(20*u)+'px Georgia,serif';
    ctx.textAlign='center';
    ctx.lineWidth=3*u;ctx.strokeStyle='#231d19c4';ctx.fillStyle='#fff8e6';
    for (const [t,label] of [[.30,'F₁'],[.70,'F₂']]) {
      const x=a.x+t*dx,y=a.y+t*dy-14*u;
      ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
    }
    ctx.restore();
  }
  // Bound the flow by the facing silhouettes. Even the arrowheads, with
  // their full stroke width, must stay in the gap as the layers rotate.
  const lanes=[-3.6,0,3.6].map(offset=>({offset}));
  function measureGap(layer,unit){
    for(const lane of lanes){
      lane.x=w*.5+lane.offset*unit;
      // Include the neighbouring bond endpoints as well as the whole wave.
      // Taper the envelope outside that strip to keep it continuous on scroll.
      let edge=-Infinity;
      const sign=layer?-1:1;
      for(const point of coords){
        if(point.clip)continue;
        const beyond=Math.max(0,Math.abs(point.x-lane.x)-point.r-1.85*unit);
        edge=Math.max(edge,sign*point.y+point.r-beyond*.56);
      }
      if(layer)lane.bottom=-edge;
      else lane.top=edge;
    }
  }

  // Only the transparent overlay repaints when the camera is at rest.
  let pulse=0, last=0, intensity=0;
  function waves(now){
    pulse=0;
    if(!intensity || !ready || document.hidden || scrollY<start-stride || scrollY>finish)return;
    pulse=requestAnimationFrame(waves);
    if(now-last<32)return;
    last=now;
    const g=flux;
    g.clearRect(0,0,w,h);
    g.lineCap=g.lineJoin='round';
    lanes.forEach(({x,top,bottom},i)=>{
      const gap=bottom-top;
      const margin=Math.max(3.5*density,gap*.105);
      const length=gap-2*margin;
      if(length<17*density)return;
      const u=Math.min(length/34,1.28*density);
      const head=5.9*u;
      const span=length-head;
      const amp=Math.min(6.2*u,span*.115);
      g.save();
      g.globalAlpha=intensity*smooth(17,29,length/density);
      g.translate(x,top+margin);
      const fill=g.createLinearGradient(0,0,0,length);
      fill.addColorStop(0,'#ffae6d');
      fill.addColorStop(.43,'#ffe1af');
      fill.addColorStop(.65,'#f0f5df');
      fill.addColorStop(1,'#86d5ff');
      g.beginPath();
      g.moveTo(0,0);
      for(let n=1;n<=64;n++){
        const t=n/64, envelope=smooth(0,.19,t)*(1-smooth(.81,1,t));
        const offset=amp*envelope*Math.sin(t*3.8*Math.PI-now*.00255+i*.52);
        g.lineTo(offset,t*span);
      }
      g.lineTo(0,length);
      g.moveTo(-4.4*u,span);g.lineTo(0,length);g.lineTo(4.4*u,span);
      g.lineWidth=Math.min(2.24*u,Math.max(1.6*density,length*.047));
      g.strokeStyle=fill;
      g.stroke();
      g.restore();
    });
  }
  function transport(p){
    intensity=smooth(.63,.91,p)*(1-smooth(1.14,1.47,p));
    if(pulse)cancelAnimationFrame(pulse);
    pulse=0;
    if(!intensity||!lanes.some(l=>l.bottom-l.top>=24*density)){
      flux.clearRect(0,0,w,h);
      return;
    }
    last=-Infinity;
    waves(performance.now());
  }
  function draw(p) {
    const far=smooth(.02,1.04,p);
    const overhead=smooth(1.04,1.86,p);
    const midX=w*.50,midY=h*.50;
    const extent=Math.min(w*.96,h*1.34);
    const heatView=smooth(.36,.96,p);
    const pitch=.74+.43*far+.219*heatView-.67*overhead;
    const separation=1.24+1.88*heatView;
    const sp=Math.sin(pitch), cp=Math.cos(pitch);
    const distance=4.34*Math.pow(11.7,far)*Math.pow(2.33,overhead);
    const focal=extent*2.37;
    const focusX=1.5*(1-far);
    ctx.clearRect(0,0,w,h);
    for(let layer=1;layer>=0;layer--){
      const spin=.255-.55*far+.23*p+layer*(.06+.14*far+.06*overhead);
      const c=Math.cos(spin),s=Math.sin(spin);
      const z=separation*(far-2*layer);
      for(let i=0;i<sites.length;i++){
        const x=sites[i].x-focusX,y=sites[i].y;
        const xx=x*c-y*s,yy=x*s+y*c;
        const depth=yy*sp+z*cp;
        const f=focal/Math.max(.2,distance-depth);
        const pt=coords[i];
        pt.x=midX+xx*f;pt.y=midY+(yy*cp-z*sp)*f;
        pt.depth=depth;pt.f=f;
        pt.r=f*(layer ? 0.206:sites[i].kind ? 0.223:.276);
        pt.clip=distance-depth<.5;
      }
      if(p>.60&&p<1.48)measureGap(layer,focal/distance);
      // Only project bonds that actually intersect the viewport.
      ctx.globalAlpha=layer ? 0.48:.94;
      for(const [i,j] of bonds) {
        const a=coords[i],b=coords[j];
        if (a.clip || b.clip || Math.min(a.x,b.x)>w+30 || Math.max(a.x,b.x)<-30 ||
            Math.min(a.y,b.y)>h+30 || Math.max(a.y,b.y)<-30) continue;
        const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
        const thickness=.069*(a.f+b.f);
        ctx.setTransform(dx,dy,-dy*thickness/len,dx*thickness/len,a.x,a.y);
        ctx.drawImage(rod,0,-.5,1,1);
      }
      ctx.resetTransform();
      const visible=[];
      coords.forEach(({x,y,r,clip},i)=>{
        if(!clip && x+r>0 && y+r>0 && x-r<w && y-r<h)visible.push(i);
      });
      visible.sort((i,j)=>coords[i].depth-coords[j].depth);
      for (const i of visible) {
        const {x,y,r,depth}=coords[i];
        const sprites=balls[layer?2:sites[i].kind];
        ctx.globalAlpha=1;
        ctx.drawImage(sprites[r>62?0:r>17?1:2],x-r,y-r,r*2,r*2);
      }
      ctx.globalAlpha=1;
    }
    forces(p);
    transport(p);
  }
  return {resize,draw,stop:()=>{if(intensity)transport(0)}};
}

const pin = document.createElement('i');
pin.className='needle';
pin.setAttribute('aria-hidden','true');
pin.hidden=true;
dial.append(pin);
const waypoints = chapters.map((chapter,i)=>{
  const marker = document.createElement('div');
  marker.className='waypoint';
  marker.style.setProperty('--at',i+.12);
  marker.dataset.name=chapter.id;
  return marker;
});
const visuals=chapters.map(el=>el.querySelector('.visual'));
const copies=chapters.map(el=>el.querySelector('.scene-copy'));
const dishes=section.querySelector('.dishes');
const portrait=visuals[3].querySelector('img');
const earth=visuals[4].querySelector('.tm-earth');
const labels=visuals[4].querySelectorAll('.places-group,.tm-sources');
let crystal, ready=false, stride=1, start=0, finish=0, active=-1;
let target=0, rendered=NaN, raf=0, previousTime=0;
const zoom=(el,scale)=>{if(el)el.style.transform='scale('+scale.toFixed(4)+')'};

// The view recedes around a shared optical centre. Let the next layer
// come into focus from the periphery, with no horizontal cuts or slides.
function depth(el,t){
  const changing=t>0&&t<1;
  const shape=changing
    ? 'radial-gradient(ellipse farthest-corner at 50% 49%,#000 '+(104-143*t)+'%,transparent '+(176-155*t)+'%)'
    : 'none';
  el.style.maskImage=shape;
  el.style.webkitMaskImage=shape;
  el.style.opacity=1-smooth(.22,.94,t);
  const blur=el===visuals[2]?Math.pow(smooth(.09,.77,t),1.55)*15:t*t*6;
  el.style.filter=changing?'blur('+blur.toFixed(2)+'px)':'none';
}
function paint(raw){
  const p=Math.max(0,Math.min(4,raw));
  const current=Math.floor(p+.5);
  if(current!==active){
    chapters.forEach((el,i)=>{
      el.classList.toggle('current',current===i);
      if(i===current) ticks[i].setAttribute('aria-current','step');
      else ticks[i].removeAttribute('aria-current');
    });
    active=current;
    section.querySelector('.guide').style.visibility=active===4?'hidden':'visible';
  }
  dial.style.setProperty('--position', p*25+'%');
  const local=p-current;
  const fade=smooth(.34,.52,Math.abs(local));
  copies[current].style.opacity=1-.9*fade;
  copies[current].style.translate=fade?'0 '+(-10*Math.sign(local)*fade)+'px':'none';

  const stages=[stack,visuals[2],visuals[3],visuals[4]];
  const handoffs=[smooth(1.20,1.79,p),smooth(2.20,2.80,p),smooth(3.20,3.82,p)];
  for(let i=0;i<4;i++){
    const el=stages[i], arriving=i===0?1:handoffs[i-1], leaving=handoffs[i]||0;
    const visible=arriving>0&&leaving<1;
    el.style.visibility=visible?'visible':'hidden';
    if(!visible){
      if(i===0)crystal.stop();
      continue;
    }
    depth(el,leaving);
    if(i===0){
      crystal.draw(p);
    }else if(i===1){
      // Begin with the hot wok filling the view, then reveal the table.
      const pull=1-smooth(1.26,2.08,p);
      const scale=Math.pow(3.55,pull)*(1-.085*smooth(.26,.93,leaving));
      dishes.style.transform='translateX('+(21.5*pull+1.9*smooth(.26,.93,leaving))+'%) scale('+scale+')';
      dishes.style.filter=pull>.08?'blur('+(pull*1.7).toFixed(2)+'px)':leaving?'brightness('+(1-.64*leaving)+')':'none';
    }else if(i===2){
      const pull=1-smooth(2.26,3.04,p);
      const radius=120-117*smooth(.04,.95,leaving);
      const crop=smooth(.035,.56,leaving);
      const mask=crop?'radial-gradient(circle closest-side at 50% 42%,#000 '+((1-crop)*215+crop*Math.max(0,radius-35))+'%, transparent '+((1-crop)*240+crop*(radius+26))+'%)':'none';
      portrait.style.maskImage=mask;
      portrait.style.webkitMaskImage=mask;
      portrait.style.transform='translateY('+(15*leaving)+'%) scale('+(Math.pow(4.65,pull)*(1-.68*leaving)).toFixed(4)+')';
      portrait.style.filter=pull>.1?'blur('+(pull*1.5).toFixed(2)+'px)':'none';
    }else{
      const landscape=smooth(3.26,4,p);
      zoom(earth,Math.pow(5.4,1-landscape));
      for(const label of labels)label.style.opacity=smooth(.74,1,landscape);
    }
  }
}

function update(now){
  raf=0;
  const top=scrollY;
  if(top < start - innerHeight || top>finish + innerHeight) return;
  target=(top-start)/stride-.12;
  target=Math.max(-.12,Math.min(4.32,target));
  if(rendered===target)return;
  if(scrub?.moved || !Number.isFinite(rendered) || Math.abs(rendered-target)>.85)rendered=target;
  const dt=Math.min(45,Math.max(5,now-previousTime));
  rendered+=(target-rendered)*(1-Math.exp(-dt/46));
  if(Math.abs(rendered-target)<.001)rendered=target;
  previousTime=now;
  paint(rendered);
  if(rendered!==target)schedule();
}

function schedule(){
  if(ready && !raf)raf=requestAnimationFrame(update);
}
function measure(){
  if(!ready)return;
  stride=(section.offsetHeight-lens.offsetHeight)/4.44;
  start=scrollY+section.getBoundingClientRect().top-header.offsetHeight;
  finish=start+stride*4.44;

  crystal.resize();
  rendered=NaN;
  schedule();
}
function configure(){
  const enabled=!motion.matches;
  if(enabled===ready)return;
  if(enabled){
    crystal ||= makeCrystal(canvas);
    if(!crystal)return;
  }
  ready=enabled;

  cancelAnimationFrame(raf); raf=0;
  section.classList.toggle('pinned',ready);
  pin.hidden=!ready;
  chapters.forEach((article,i)=>{
    const marker=waypoints[i];
    if(ready){
      article.removeAttribute('id');
      marker.id=marker.dataset.name;
      section.append(marker);
    }else{
      marker.remove();
      article.id=marker.dataset.name;
      article.classList.remove('current');
    }
  });
  if(ready){
    active=-1;
    measure();
    paint(0);
  }else{
    crystal.stop();
    [...copies,...visuals,dishes,portrait,stack,canvas,...labels,section.querySelector('.guide')].forEach(el=>el.removeAttribute('style'));
    if(earth)earth.style.removeProperty('transform');
    ticks.forEach(tick=>tick.removeAttribute('aria-current'));
  }
}
// Scrub the scale with a mouse or finger. A tap is still an ordinary link,
// and vertical movement stays with the browser's native scrolling.
let scrub=null, blockClick=false;
const scaleAt=x=>{
  const rect=dial.getBoundingClientRect();
  return clamp(((x-rect.left)/rect.width-.08)/.84)*4;
};
dial.addEventListener('dragstart',event=>event.preventDefault());
dial.addEventListener('pointerdown',event=>{
  if(!ready || !event.isPrimary || event.button!==0) return;
  blockClick=false;
  scrub={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
});
dial.addEventListener('pointermove',event=>{
  if(!scrub || event.pointerId!==scrub.id || !ready)return;
  if(!scrub.moved){
    const dx=Math.abs(event.clientX-scrub.x),dy=Math.abs(event.clientY-scrub.y);
    if(dy>7 && dy>dx){scrub=null;return}
    if(dx<5)return;
    dial.setPointerCapture(scrub.id);
    dial.classList.add('dragging');
    scrub.moved=true;
  }
  const position=scaleAt(event.clientX);
  window.scrollTo({top:start+stride*(position+.12),behavior:'instant'});
});
function endScrub(event){
  if(!scrub || scrub.id!==event.pointerId)return;
  const moved=scrub.moved;
  scrub=null;
  dial.classList.remove('dragging');
  if(!ready || !moved || event.type!=='pointerup')return;
  blockClick=true;
  const index=Math.round(scaleAt(event.clientX));
  const fragment=ticks[index].hash;
  try{history.replaceState(null,'',fragment)}catch{}
  window.scrollTo({top:start+stride*(index+.12),behavior:'smooth'});
}
window.addEventListener('pointerup',endScrub);
window.addEventListener('pointercancel',endScrub);
dial.addEventListener('click',event=>{
  if(blockClick && event.detail){event.preventDefault();blockClick=false}
},true);
configure();
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',measure);
window.addEventListener('pageshow',measure);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)measure()});
motion.addEventListener('change',configure);
document.fonts.ready.then(measure);
if(window.ResizeObserver){
  const observer = new ResizeObserver(measure);
  observer.observe(document.querySelector('.hero'));
  observer.observe(lens);
  observer.observe(canvas);
}
dial.addEventListener('keydown',e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  const to=Math.max(0,Math.min(4,ticks.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)));
  ticks[to].focus({preventScroll:true});
  ticks[to].click();
});
})();