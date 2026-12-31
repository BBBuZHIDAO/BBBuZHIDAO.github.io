'use strict';

(() => {
const section = document.querySelector('#scales');
const lens = section.querySelector('.lens');
const canvas = lens.querySelector('canvas');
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
  if (!ctx) return null;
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
  let w=0,h=0;
  const resize=()=>{
    const dpr=Math.min(2,devicePixelRatio,2200/canvas.clientWidth);
    w=canvas.width=Math.round(canvas.clientWidth*dpr);
    h=canvas.height=Math.round(canvas.clientHeight*dpr);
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
  // Cross-plane heat current, schematic only. Anchor both endpoints to
  // the same projected plane heights used to render the atoms.
  function heat(p, pitch, separation, focal, distance) {
    const alpha=smooth(.57,.88,p)*(1-smooth(1.21,1.49,p));
    if(alpha<=0)return;
    const top=separation*Math.sin(pitch)*focal/(distance-separation*Math.cos(pitch));
    const bottom=separation*Math.sin(pitch)*focal/(distance+separation*Math.cos(pitch));
    const y1=h/2-top*.78, y2=h/2+bottom*.77;
    const k=Math.min((y2-y1)/34,1.35*w/canvas.clientWidth);
    const gradient=ctx.createLinearGradient(0,y1,0,y2);
    gradient.addColorStop(0,'#ffc08e');
    gradient.addColorStop(.46,'#fff3d9');
    gradient.addColorStop(1,'#91ddff');
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.lineJoin=ctx.lineCap='round';
    for(const offset of [-3.7,0,3.7]){
      const x=w/2+offset*focal/distance;
      ctx.beginPath();
      ctx.moveTo(x,y1);ctx.lineTo(x,y2);
      ctx.moveTo(x-6*k,y2-8*k);ctx.lineTo(x,y2);ctx.lineTo(x+6*k,y2-8*k);
      ctx.lineWidth=5.8*k;ctx.strokeStyle='#0f161cdb';ctx.stroke();
      ctx.lineWidth=2.9*k;ctx.strokeStyle=gradient;ctx.stroke();
    }
    ctx.restore();
  }
  function draw(p) {
    const far=smooth(.02,1.04,p);
    const overhead=smooth(1.06,1.60,p);
    const midX=w*.50,midY=h*.50;
    const extent=Math.min(w*.96,h*1.34);
    const heatView=smooth(.36,.96,p);
    const pitch=.74+.43*far+.173*heatView-.38*overhead;
    const separation=1.24+.85*heatView;
    const sp=Math.sin(pitch), cp=Math.cos(pitch);
    const distance=4.34*Math.pow(11.7,far)*Math.pow(1.48,overhead);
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
    heat(p,pitch,separation,focal,distance);
  }
  return {resize,draw};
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
const labels=visuals[4].querySelectorAll('.places-group');
let crystal, ready=false, stride=1, start=0, finish=0, active=-1;
let target=0, rendered=NaN, raf=0, previousTime=0;
const zoom=(el,scale)=>{if(el)el.style.transform='scale('+scale.toFixed(4)+')'};

// Two frames slide apart about their centres. The gap is zero at each
// waypoint. This avoids a double exposure when scrolling very slowly.
function frame(el,arrival,departure){
  const t=arrival-departure, edge=Math.abs(t);
  el.style.translate=(50*t)+'% 0';
  el.style.clipPath=edge>0?'inset(0 calc('+(50*edge)+'% + '+(edge*(1-edge)*14)+'px))':'none';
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
  const change=smooth(.36,.5,Math.abs(local));
  copies[current].style.opacity=1-.18*change;
  const out=smooth(1.30,1.70,p);
  canvas.style.visibility=out===1?'hidden':'visible';
  if(out<1){
    crystal.draw(p);
    frame(canvas,0,out);
  }

  // The latter three scenes share the rhythm of zooming out, without
  // making the subject of one picture a physical part of the next.
  for(let i=2;i<=4;i++){
    const delta=p-i, incoming=smooth(-.70,-.30,delta), outgoing=smooth(.30,.70,delta);
    const v=visuals[i];
    if(!incoming || outgoing===1){v.style.visibility='hidden';continue}
    v.style.visibility='visible';
    frame(v,1-incoming,outgoing);
    if(i===2){
      zoom(dishes,1+.61*(1-smooth(-.70,.05,delta))-.12*outgoing);
    }else if(i===3){
      zoom(portrait,1+.63*(1-smooth(-.69,.04,delta))-.13*outgoing);
    }else{
      const progress=smooth(-.68,0,delta);
      zoom(earth,Math.pow(3.05,1-progress));
      for(const label of labels)label.style.opacity=smooth(-.44,-.09,delta);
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
    [...copies,...visuals,dishes,portrait,canvas,...labels,section.querySelector('.guide')].forEach(el=>el.removeAttribute('style'));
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