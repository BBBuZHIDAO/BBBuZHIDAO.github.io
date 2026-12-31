// Province artwork, projection and sources are documented in travel-geography.txt.
// WGS84 city and landmark references © OpenStreetMap contributors (ODbL).
(() => {
  'use strict';
  const root=document.querySelector('.travel-map');
  const atlas=window.ChinaProvinces;
  if(!root||!atlas)return;
  const film=root.classList.contains('map-film');
  const zh=()=>document.documentElement.lang.startsWith('zh');
  const text=(en,cn)=>zh()?cn:en;
  const locations=[
    ["harbin","Harbin","哈尔滨","Heilongjiang","黑龙江",126.6276177,45.7593633,23],
    ["jinzhou","Jinzhou","锦州","Liaoning","辽宁",121.1186159,41.1087113,21],
    ["beijing","Beijing","北京","Beijing","北京",116.3912972,39.9057136,11],
    ["jinan","Jinan","济南","Shandong","山东",117.1138479,36.6519754,37],
    ["tai","Mount Tai","泰山","Shandong","山东",117.1032653,36.2570035,37],
    ["lanzhou","Lanzhou","兰州","Gansu","甘肃",103.8394984,36.0526223,62],
    ["luoyang","Luoyang","洛阳","Henan","河南",112.4477046,34.6196539,41],
    ["song","Mount Song","嵩山","Henan","河南",113.040673,34.5110599,41],
    ["hua","Mount Hua","华山","Shaanxi","陕西",110.0781083,34.4777908,61],
    ["sawu","Mount Sawu","萨武神山","Sichuan","四川",102.2939128,31.3918243,51],
    ["shanghai","Shanghai","上海","Shanghai","上海",121.4691024,31.2323437,31],
    ["chengdu","Chengdu","成都","Sichuan","四川",104.063315,30.659867,51],
    ["wuhan","Wuhan","武汉","Hubei","湖北",114.2921197,30.578891,42],
    ["jiujiang","Jiujiang","九江","Jiangxi","江西",115.9474861,29.6653828,36],
    ["lu","Mount Lu","庐山","Jiangxi","江西",115.9553713,29.5009084,36],
    ["changsha","Changsha","长沙","Hunan","湖南",112.9717183,28.2001495,43],
    ["longhu","Mount Longhu","龙虎山","Jiangxi","江西",117.034325,28.046119,36],
    ["zunyi","Zunyi","遵义","Guizhou","贵州",106.9153158,27.6898179,52],
    ["wugong","Mount Wugong","武功山","Jiangxi","江西",114.173305,27.4552029,36],
    ["pingtan","Pingtan","平潭","Fujian","福建",119.7863991,25.5016433,35],
    ["liuzhou","Liuzhou","柳州","Guangxi","广西",109.4239676,24.3284746,45],
    ["shenzhen","Shenzhen","深圳","Guangdong","广东",114.0545429,22.5445741,44]
  ].map(([id,en,cn,region,local,lon,lat,code])=>{
    const [x,y]=atlas.project(lon,lat);
    return {id,en,cn,region,local,code:String(code)+'0000',lon,lat,x,y};
  });
  const visited=new Set(locations.map(p=>p.code));
  const pictures=Array.from(document.querySelectorAll('.trip-grid [data-place]'));
  const photoIds=new Set(film?["wuhan","shanghai","hua","song","lu","jiujiang","liuzhou","longhu","lanzhou","chengdu","sawu","luoyang","beijing","jinan","tai","wugong","jinzhou","harbin"]:pictures.map(p=>p.dataset.place));
  const get=id=>locations.find(p=>p.id===id);
  const name=p=>text(p.en,p.cn);
  const region=p=>text(p.region,p.local);
  const box=(parent,cls,tag='div')=>{
    const node=document.createElement(tag);
    node.className=cls;
    parent.append(node);
    return node;
  };
  const map=box(root,'tm-viewport');
  const earth=box(map,'tm-earth');
  const ns='http://www.w3.org/2000/svg';
  const svg=(parent,tag,attrs)=>{
    const el=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parent.append(el);
    return el;
  };
  const plane=svg(earth,'svg',{viewBox:'0 0 '+atlas.width+' '+atlas.height,class:'tm-country','aria-hidden':'true'});
  const areas=new Map();
  for(const part of atlas.provinces){
    const code=String(part.code);
    const el=svg(plane,'path',{class:'tm-area'+(visited.has(code)?' tm-visited':''),'data-code':code,'fill-rule':'evenodd',d:part.d});
    areas.set(code,el);
  }
  plane.insertAdjacentHTML('beforeend',atlas.sea+atlas.inset);
  // The projection is shared by the province geometry and every point.
  // Only the captions move. The pin centres always stay at the projected locations.
  const group=svg(plane,'g',{class:'places-group'});
  const labelPosition={
    harbin:[-24,0],beijing:[-24,-5],lanzhou:[-24,0],chengdu:[-33,30],
    jinan:[42,-38],tai:[42,10],luoyang:[-36,-75],song:[33,14],
    jiujiang:[65,-8],lu:[74,38]
  };
  if(!film)Object.assign(labelPosition,{
    jinzhou:[22,-6],shanghai:[24,-5],wuhan:[-32,-20],shenzhen:[-33,42],
    hua:[-26,10],sawu:[-23,-6],pingtan:[-36,25],liuzhou:[-35,24],
    longhu:[86,44],wugong:[-42,39],zunyi:[-25,1],changsha:[-34,-24]
  });
  for(const p of locations){
    p.hasPhoto=photoIds.has(p.id);
    p.pin=svg(group,'g',{class:'tm-pin'+(p.hasPhoto?' tm-photo':''),'data-id':p.id,transform:'translate('+p.x+' '+p.y+')'});
    const [lx,ly]=labelPosition[p.id]||[];
    if(lx){
      if(Math.abs(lx)>30)p.leader=svg(p.pin,'path',{class:'tm-leader',d:'M0 0L'+(lx-7*Math.sign(lx))+' '+ly});
      p.label=svg(p.pin,'text',{class:'tm-label',x:lx,y:ly,dy:'.34em','text-anchor':lx<0?'end':'start'});
    }
    svg(p.pin,'circle',{r:18,class:'tm-hit'});
    svg(p.pin,'circle',{r:13,class:'tm-aura'});
    svg(p.pin,'circle',{r:7,class:'tm-core'});
  }

  const hint=box(earth,'tm-tip','span');
  hint.hidden=true;
  hint.setAttribute('aria-hidden','true');
  const menu=box(map,'tm-choices');
  menu.hidden=true;
  const dismiss=()=>{menu.hidden=true;menu.replaceChildren()};
  const credit=box(film?map:root,'tm-sources');
  const citation=box(credit,'tm-credit','a');
  citation.href='assets/travel-geography.txt?v=9';
  citation.target='_blank';
  citation.rel='noopener';
  const osm=box(credit,'tm-credit','a');
  osm.href='https://www.openstreetmap.org/copyright';
  osm.target='_blank';
  osm.rel='noopener';
  let active=null,preview=null;
  const view={x:0,y:0,k:1};
  const pointOnScreen=p=>[(p.x-view.x)*view.k/atlas.width,(p.y-view.y)*view.k/atlas.height];
  // Reserve space for every geographic point before placing names. Dense
  // pairs get priority, with more captions fitting as the reader zooms.
  const captions=Object.keys(labelPosition).map(get);
  const overlaps=(a,b)=>a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;
  function placeLabels(){
    const px=p=>(p.x-view.x)*view.k,py=p=>(p.y-view.y)*view.k;
    const used=locations.map(p=>({
      left:px(p)-14,right:px(p)+14,top:py(p)-14,bottom:py(p)+14
    }));
    for(const p of captions){
      const b=p.bounds;
      const rect={left:px(p)+b.x-3,right:px(p)+b.x+b.width+3,
        top:py(p)+b.y-3,bottom:py(p)+b.y+b.height+3};
      const show=px(p)>=0&&px(p)<=atlas.width&&py(p)>=0&&py(p)<=atlas.height
        &&rect.left>0&&rect.right<atlas.width&&rect.top>0&&rect.bottom<atlas.height
        &&!used.some(r=>overlaps(rect,r));
      if(show)used.push(rect);
      if(p.labelShown===show)continue;
      p.labelShown=show;
      p.label.style.display=show?'':'none';
      if(p.leader)p.leader.style.display=p.label.style.display;
    }
  }
  function measureLabels(){
    for(const p of captions){p.label.style.display='';p.labelShown=null}
    for(const p of captions)p.bounds=p.label.getBBox();
    placeLabels();
  }

  function marks(){
    const current=preview||active;
    for(const [code,el] of areas)el.classList.toggle('tm-emphasis',current?.code===code);
    for(const p of locations){
      p.pin.classList.toggle('tm-lit',current===p);
      if(p.button){
        p.button.classList.toggle('tm-peek',preview===p);
        p.button.setAttribute('aria-pressed',String(p===active));
      }
    }
    hint.hidden=true;
    if(!current||current.labelShown||!menu.hidden)return;
    const [u,v]=pointOnScreen(current);
    if(u<0||v<0||u>1||v>1)return;
    hint.hidden=false;
    hint.textContent=name(current);
    hint.style.left=100*u+'%';
    hint.style.top=100*v+'%';
    hint.classList.toggle('edge',u>.8);
    hint.classList.toggle('below',v<.15);
  }
  const peek=p=>{preview=p;marks()};
  function openStop(p){
    dismiss();
    if(film)location.assign('travel.html'+(zh()?'?lang=zh':'')+'#'+p.id);
    else select(p.id,'pin');
  }

  // Two stops can occupy the same screen pixel at national scale. Let the
  // reader choose the intended stop, including on a small touchscreen.
  function nearby(p,ev){
    const pixels=earth.getBoundingClientRect().width*view.k/atlas.width;
    const reach=ev.pointerType==='touch'?16:10;
    return locations.filter(q=>Math.hypot(p.x-q.x,p.y-q.y)*pixels<reach);
  }
  function showChoices(p,options){
    dismiss();
    menu.hidden=false;
    peek(null);
    for(const place of options){
      const b=box(menu,'tm-pick'+(place.hasPhoto?' tm-photo':''),'button');
      b.type='button';
      b.dataset.id=place.id;
      b.textContent=name(place);
      b.onclick=()=>openStop(place);
    }
    const [u,v]=pointOnScreen(p);
    const rect=earth.getBoundingClientRect(),outer=map.getBoundingClientRect();
    const x=rect.left-outer.left+rect.width*u;
    const y=rect.top-outer.top+rect.height*v;
    menu.style.left=Math.max(4,Math.min(x-menu.offsetWidth/2,map.clientWidth-menu.offsetWidth-4))+'px';
    menu.style.top=Math.max(4,y>menu.offsetHeight+12?y-menu.offsetHeight-10:Math.min(map.clientHeight-menu.offsetHeight-4,y+12))+'px';
  }
  function closest(p,ev){
    if(ev.target===p.label)return p;
    const cursor=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(plane.getScreenCTM().inverse());
    const distance=q=>Math.hypot(cursor.x-q.x,cursor.y-q.y);
    return locations.reduce((a,b)=>distance(b)<distance(a)?b:a,p);
  }
  for(const p of locations){
    const hover=e=>{
      if(e.pointerType==='touch'||!menu.hidden)return;
      const place=closest(p,e);
      if(place!==preview)peek(place);
    };
    p.pin.addEventListener('pointerenter',hover);
    p.pin.addEventListener('pointermove',hover);
    p.pin.addEventListener('pointerleave',()=>peek(null));
    p.pin.addEventListener('click',e=>{
      e.stopPropagation();e.preventDefault();
      if(e.target===p.label){openStop(p);return}
      const stop=closest(p,e);
      const picks=nearby(stop,e);
      if(picks.length>1)showChoices(stop,picks);
      else openStop(stop);
    });
  }
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))dismiss()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
  window.addEventListener('resize',dismiss);

  function labelMap(){
    dismiss();
    for(const p of locations)if(p.label)p.label.textContent=name(p);
    measureLabels();
    citation.textContent=film?text('Tianditu · Map credits','天地图 · 地图来源'):text('Map adapted from Tianditu · Arid Land Ecology and Resources Science Data Center','底图引自天地图 www.tianditu.gov.cn · 干旱区生态与资源科学数据中心');
    osm.textContent=text('© OpenStreetMap contributors','© OpenStreetMap 贡献者');
    marks();
  }
  labelMap();
  if(window.ResizeObserver)new ResizeObserver(measureLabels).observe(earth);
  else window.addEventListener('resize',measureLabels);
  document.fonts?.ready.then(measureLabels);
  new MutationObserver(labelMap).observe(document.documentElement,{attributeFilter:['lang']});
  if(film)return;

  // Detail view. Zoom and pan the geographic viewBox, keeping the marker
  // symbols and labels readable and at their original map coordinates.
  const controls=box(map,'tm-controls');
  const zoomIn=box(controls,'','button'),zoomOut=box(controls,'','button'),home=box(controls,'','button');
  zoomIn.textContent='+';
  zoomOut.textContent='−';
  function labelControls(){
    zoomIn.title=text('Zoom in','放大');
    zoomOut.title=text('Zoom out','缩小');
    for(const el of [zoomIn,zoomOut])el.setAttribute('aria-label',el.title);
    home.textContent=text('Reset','全图');
  }
  function centre(k,focus){
    const w=atlas.width/k,h=atlas.height/k;
    view.x=Math.max(0,Math.min(focus.x-w/2,atlas.width-w));
    view.y=Math.max(0,Math.min(focus.y-h/2,atlas.height-h));
    view.k=k;
    plane.setAttribute('viewBox',[view.x,view.y,w,h].join(' '));
    plane.classList.toggle('zoomed',k>1);
    plane.style.setProperty('--map-scale',k);
    for(const p of locations)p.pin.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+(1/k)+')');
    placeLabels();
    zoomOut.disabled=k<=1;
    home.hidden=k<=1;
    zoomIn.disabled=k>=16;
    dismiss();
    marks();
  }
  const midpoint=()=>({x:view.x+atlas.width/(2*view.k),y:view.y+atlas.height/(2*view.k)});
  const resetView=()=>centre(1,midpoint());
  zoomIn.onclick=()=>centre(Math.min(16,2*view.k),view.k===1?(active||get('hua')):midpoint());
  zoomOut.onclick=()=>centre(Math.max(1,view.k/2),midpoint());
  home.onclick=resetView;
  let drag;
  plane.addEventListener('pointerdown',ev=>{
    if(view.k===1||ev.button!==0||!ev.isPrimary)return;
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,from:midpoint()};
  });
  plane.addEventListener('pointermove',ev=>{
    if(drag?.id!==ev.pointerId)return;
    const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    if(!drag.moved){
      plane.setPointerCapture(ev.pointerId);
      drag.moved=true;
    }
    const units=atlas.width/plane.getBoundingClientRect().width/view.k;
    centre(view.k,{x:drag.from.x-dx*units,y:drag.from.y-dy*units});
  });
  function endDrag(ev){if(drag?.id===ev.pointerId)drag=null}
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  resetView();

  // The city directory offers a large keyboard and touch target for every marker.
  const directory=box(root,'tm-directory');
  const top=box(directory,'tm-summary');
  const title=box(top,'tm-summary-title','strong');
  const reset=box(top,'tm-reset','button');
  const status=box(directory,'tm-status');
  status.setAttribute('role','status');
  const grid=box(directory,'tm-grid');
  for(const p of locations){
    const b=p.button=box(grid,'tm-pick'+(p.hasPhoto?' tm-photo':''),'button');
    b.dataset.id=p.id;
    b.type='button';
    b.setAttribute('aria-controls','travel-photos');
    b.addEventListener('click',()=>select(p.id,'pick'));
    b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')peek(p)});
    b.addEventListener('pointerleave',()=>peek(null));
    b.addEventListener('focus',()=>peek(p));
    b.addEventListener('blur',()=>peek(null));
  }
  const key=box(root,'tm-key');
  const legend=box(key,'tm-legend');
  root.append(credit);
  const panel=document.getElementById('travel-photos');
  const heading=document.getElementById('album-heading');
  const all=panel.querySelector('[data-all]');
  const gallery=panel.querySelector('.trip-grid');
  const back=panel.querySelector('.back-map');
  let album='';
  // Plan each row from the original aspect ratios. Use the same source frame
  // in the index and the lightbox, including for full-height portraits.
  const ratio=f=>{
    const img=f.querySelector('img');
    return Number(img.getAttribute('width'))/Number(img.getAttribute('height'));
  };
  let lastWidth=0;
  function layoutAlbum(){
    const width=gallery.clientWidth;
    lastWidth=width;
    const frames=pictures.filter(f=>!f.hidden);
    const n=frames.length;
    gallery.classList.toggle('rows',n>=3);
    if(n<3||!width)return;
    const style=getComputedStyle(gallery);
    const gap=parseFloat(style.columnGap);
    const target=width<540 ? width*.72 : width<810 ? width*.43 : width*.30;
    const limit=width<540 ? 2 : width<810 ? 3 : 4;
    const stack=album&&width<=640;
    const score=new Array(n+1).fill(Infinity),next=[];
    score[n]=0;
    for(let i=n-1;i>=0;i--){
      let total=0;
      for(let j=i;j<Math.min(n,i+(stack?1:limit));j++){
        total+=ratio(frames[j]);
        const height=(width-gap*(j-i))/total;
        // A narrow portrait needs enough room for its two-line caption.
        const minWidth=frames.slice(i,j+1).reduce((s,f)=>Math.min(s,height*ratio(f)),Infinity);
        const cost=Math.pow(Math.log(height/target),2)+(minWidth<Math.min(142,width*.42)?1:0)+score[j+1];
        if(cost<score[i]){score[i]=cost;next[i]=j+1}
      }
    }
    for(let i=0;i<n;i=next[i]){
      const row=frames.slice(i,next[i]);
      const total=row.reduce((s,f)=>s+ratio(f),0);
      const space=width-gap*(row.length-1);
      for(const frame of row){
        const w=space*ratio(frame)/total;
        frame.style.setProperty('--frame',Math.max(1,w-.25)+'px');
      }
    }
  }
  if(window.ResizeObserver){
    new ResizeObserver(()=>{if(lastWidth!==gallery.clientWidth)layoutAlbum()}).observe(gallery);
  }else window.addEventListener('resize',layoutAlbum);

  function render(){
    labelControls();
    marks();
    title.textContent=active?name(active):text(locations.length+' places',locations.length+' 个地方');
    status.textContent=active
      ? (region(active)===name(active)?'':region(active)+' · ')+(active.hasPhoto?text('Photos below','照片见下方'):text('Visited · No photo yet','去过，暂未收录照片'))
      : text('Across '+visited.size+' provinces and regions','走过 '+visited.size+' 个省、自治区和直辖市');
    reset.hidden=!active&&!album;
    reset.textContent=text('Show all','查看全部');
    for(const p of locations){
      p.button.textContent=name(p);
      const count=pictures.filter(f=>f.dataset.place===p.id).length;
      if(count>1){
        const number=box(p.button,'tm-count','span');
        number.textContent=String(count);
        number.setAttribute('aria-hidden','true');
      }
      p.button.title=name(p)===region(p)?name(p):name(p)+' · '+region(p);
      p.button.setAttribute('aria-label',name(p)+(p.hasPhoto?text(', '+count+(count===1?' photo':' photos'),'，'+count+' 张照片'):text(', no photos yet','，暂无照片')));
    }
    root.setAttribute('aria-label',text('Places I have visited in China','我的中国旅行足迹'));
    legend.innerHTML='<i></i>'+text('Visited area','去过的省区市')+'<i></i>'+text('With photos','有照片')+'<i></i>'+text('No photo yet','暂无照片');
    for(const f of pictures){
      f.hidden=!!album && f.dataset.place!==album;
      const img=f.querySelector('img');
      if(album&&!f.hidden){
        f.style.setProperty('--format',Number(img.getAttribute('width'))/Number(img.getAttribute('height')));
        img.loading='eager';
        img.srcset=f.querySelector('a').href;
      }else img.removeAttribute('srcset');
    }
    const count=pictures.filter(p=>!p.hidden).length;
    if(count===2){
      const ratios=pictures.filter(f=>!f.hidden).map(f=>Number(f.style.getPropertyValue('--format')));
      gallery.style.setProperty('--combined',ratios[0]+ratios[1]);
    }
    gallery.classList.toggle('single',count===1);
    gallery.classList.toggle('pair',count===2);
    gallery.classList.toggle('filtered',!!album);
    layoutAlbum();
    heading.textContent=album?name(active):text('Travel photographs','旅途相册');
    all.hidden=!album;
  }
  function updateAddress(id){
    const url=new URL(location.href);
    url.hash=id;
    try{history.replaceState(null,'',url)}catch{}
  }
  function select(id,origin){
    preview=null;
    active=get(id)||null;
    album=active?.hasPhoto?id:'';
    if(origin==='pick'&&view.k>1&&active)centre(view.k,active);
    if(!active)resetView();
    render();
    if(origin!=='url')updateAddress(id||'places');
    if(album||origin==='clear'){
      panel.focus({preventScroll:true});
      const align=()=>panel.scrollIntoView({block:'start'});
      // On narrow screens the introduction can wrap once the font loads.
      if(origin==='url'&&gallery.classList.contains('pair')&&document.fonts?.status==='loading'){
        const startY=scrollY;
        document.fonts.ready.then(()=>{
          if(album===id&&scrollY===startY&&document.activeElement===panel)align();
        });
      }else align();
    }else if(active){
      // Leave the full album available when the selected stop has no pictures.
      if(root.getBoundingClientRect().top < 0 || origin==='url')root.scrollIntoView({block:'start'});
    }
  }
  reset.onclick=()=>select('','reset');
  all.onclick=()=>select('','clear');
  back.addEventListener('click',e=>{
    e.preventDefault();
    root.scrollIntoView({block:'start'});
    updateAddress('places');
    (active?.button||locations[0].button).focus({preventScroll:true});
  });
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.hidden)select('','reset')});
  new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']});
  const fromUrl=()=>{
    const id=location.hash.slice(1);
    if(id==='others'){select('lanzhou','url');updateAddress('lanzhou')}
    else if(get(id))select(id,'url');
    else render();
  };
  fromUrl();
  window.addEventListener('hashchange',fromUrl);
})();