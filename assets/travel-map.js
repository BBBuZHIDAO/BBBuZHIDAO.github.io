// Province artwork, projection and sources are documented in travel-geography.txt.
// Coordinates are city/landmark references. dx/dy separate nearby pins on this small map.
(() => {
  'use strict';
  const root=document.querySelector('.travel-map');
  const atlas=window.ChinaProvinces;
  if(!root||!atlas)return;
  const film=root.classList.contains('map-film');
  const zh=()=>document.documentElement.lang.startsWith('zh');
  const text=(en,cn)=>zh()?cn:en;
  const locations=[
    ["harbin","Harbin","哈尔滨","Heilongjiang","黑龙江",126.6409,45.7576,23],
    ["jinzhou","Jinzhou","锦州","Liaoning","辽宁",121.127,41.096,21],
    ["beijing","Beijing","北京","Beijing","北京",116.4074,39.9042,11],
    ["tai","Mount Tai","泰山","Shandong","山东",117.1075,36.2558,37],
    ["lanzhou","Lanzhou","兰州","Gansu","甘肃",103.8268,36.0606,62],
    ["luoyang","Luoyang","洛阳","Henan","河南",112.454,34.62,41,-13,-17],
    ["hua","Mount Hua","华山","Shaanxi","陕西",110.083,34.483,61],
    ["song","Mount Song","嵩山","Henan","河南",112.93465,34.4724,41,12,14],
    ["sawu","Mount Sawu","萨武神山","Sichuan","四川",102.4,31.2,51,-7,-8],
    ["wuhan","Wuhan","武汉","Hubei","湖北",114.2975,30.595,42],
    ["chengdu","Chengdu","成都","Sichuan","四川",104.0665,30.5728,51,6,7],
    ["jiujiang","Jiujiang","九江","Jiangxi","江西",115.954,29.661,36,19,-27],
    ["lu","Mount Lu","庐山","Jiangxi","江西",115.9934,29.5594,36,25,6],
    ["changsha","Changsha","长沙","Hunan","湖南",112.939,28.228,43,-12,5],
    ["longhu","Mount Longhu","龙虎山","Jiangxi","江西",116.99,28.08,36,13,10],
    ["zunyi","Zunyi","遵义","Guizhou","贵州",107.031,27.722,52],
    ["wugong","Mount Wugong","武功山","Jiangxi","江西",114.17333,27.45528,36,0,12],
    ["pingtan","Pingtan","平潭","Fujian","福建",119.7903,25.4986,35],
    ["liuzhou","Liuzhou","柳州","Guangxi","广西",109.4278,24.3278,45],
    ["shenzhen","Shenzhen","深圳","Guangdong","广东",114.0579,22.5431,44]
  ].map(([id,en,cn,region,local,lon,lat,code,dx=0,dy=0])=>{
    const [x,y]=atlas.project(lon,lat);
    return {id,en,cn,region,local,code:String(code)+'0000',x,y,dx,dy};
  });
  const visited=new Set(locations.map(p=>p.code));
  const pictures=Array.from(document.querySelectorAll('.trip-grid [data-place]'));
  const photoIds=new Set(film?["lu","jiujiang","hua","beijing","lanzhou","luoyang","tai","longhu","harbin","wugong"]:pictures.map(p=>p.dataset.place));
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
  const group=svg(plane,'g',{class:'places-group'});
  // Give a few landmarks permanent labels and a larger touch target.
  const labelSide={harbin:-1,beijing:-1,lanzhou:-1,chengdu:-1,jiujiang:1,lu:1};
  for(const p of locations){
    if(p.dx||p.dy)svg(group,'path',{class:'tm-leader',d:'M'+p.x+','+p.y+'l'+p.dx+','+p.dy});
    p.hasPhoto=photoIds.has(p.id);
    p.pin=svg(group,'g',{class:'tm-pin'+(p.hasPhoto?' tm-photo':''),'data-id':p.id,transform:'translate('+(p.x+p.dx)+' '+(p.y+p.dy)+')'});
    svg(p.pin,'circle',{r:17,class:'tm-hit'});
    svg(p.pin,'circle',{r:13,class:'tm-aura'});
    svg(p.pin,'circle',{r:7.3,class:'tm-core'});
    const side=labelSide[p.id];
    if(side)p.label=svg(p.pin,'text',{class:'tm-label',x:side*21,dy:'.34em','text-anchor':side<0?'end':'start'});
  }
  const labelMap=()=>{
    for(const p of locations)if(p.label)p.label.textContent=name(p);
  };
  labelMap();
  new MutationObserver(labelMap).observe(document.documentElement,{attributeFilter:['lang']});
  const hint=box(earth,'tm-tip','span');
  hint.hidden=true;
  hint.setAttribute('aria-hidden','true');
  const tip=p=>{
    if(!p||p.label){hint.hidden=true;return}
    hint.hidden=false;
    hint.textContent=name(p);
    hint.style.left=((p.x+p.dx)/atlas.width*100)+'%';
    hint.style.top=((p.y+p.dy)/atlas.height*100)+'%';
    hint.classList.toggle('edge',p.x>790);
  };
  let active=null,preview=null;
  const marks=()=>{
    const point=preview||active;
    for(const [code,el] of areas)el.classList.toggle('tm-emphasis',point?.code===code);
    for(const p of locations){
      p.pin.classList.toggle('tm-lit',point===p);
      if(p.button){
        p.button.classList.toggle('tm-peek',preview===p);
        p.button.setAttribute('aria-pressed',String(p===active));
      }
    }
    tip(point);
  };
  const peek=p=>{preview=p;marks()};
  for(const p of locations){
    p.pin.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')peek(p)});
    p.pin.addEventListener('pointerleave',()=>peek(null));
    p.pin.addEventListener('click',e=>{
      e.stopPropagation();e.preventDefault();
      if(film) {
        location.assign('travel.html'+(zh()?'?lang=zh':'')+'#'+p.id);
      } else select(p.id,'pin');
    });
  }
  if(film)return;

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
  const attribution=box(key,'tm-credit','a');
  attribution.href='assets/travel-geography.txt';
  attribution.target='_blank';
  attribution.rel='noopener';
  const panel=document.getElementById('travel-photos');
  const heading=document.getElementById('album-heading');
  const others=panel.querySelector('[data-others]');
  const all=panel.querySelector('[data-all]');
  const gallery=panel.querySelector('.trip-grid');
  const back=panel.querySelector('.back-map');
  let album='';
  function render(){
    marks();
    title.textContent=active?name(active):text(locations.length+' places',locations.length+' 个地方');
    status.textContent=active
      ? (region(active)===name(active)?'':region(active)+' · ')+(active.hasPhoto?text('View the photograph below','照片见下方'):text('Visited · No photo yet','去过，暂未收录照片'))
      : text('Across '+visited.size+' provinces and regions','走过 '+visited.size+' 个省、自治区和直辖市');
    reset.hidden=!active&&!album;
    reset.textContent=text('Show all','查看全部');
    for(const p of locations){
      p.button.textContent=name(p);
      p.button.title=name(p)===region(p)?name(p):name(p)+' · '+region(p);
      p.button.setAttribute('aria-label',name(p)+(p.hasPhoto?text(', with photos','，有照片'):text(', no photos yet','，暂无照片')));
    }
    root.setAttribute('aria-label',text('Places I have visited in China','我的中国旅行足迹'));
    legend.innerHTML='<i></i>'+text('Visited area','去过的省区市')+'<i></i>'+text('With photos','有照片')+'<i></i>'+text('No photo yet','暂无照片');
    attribution.textContent=text('Map credits ↗','地图来源 ↗');
    for(const f of pictures){
      f.hidden=!!album && f.dataset.place!==album;
      const img=f.querySelector('img');
      if(album&&!f.hidden){
        img.style.setProperty('--format',Number(img.getAttribute('width'))/Number(img.getAttribute('height')));
        img.loading='eager';
        img.srcset=f.querySelector('a').href;
      }else img.removeAttribute('srcset');
    }
    gallery.classList.toggle('single',pictures.filter(p=>!p.hidden).length===1);
    heading.textContent=album==='others'?text('Others','未归类'):album?name(active):text('Travel photographs','旅途相册');
    all.hidden=!album;
    others.hidden=album==='others'||!photoIds.has('others');
  }
  function updateAddress(id){
    const url=new URL(location.href);
    url.hash=id;
    try{history.replaceState(null,'',url)}catch{}
  }
  function select(id,origin){
    preview=null;
    active=get(id)||null;
    album=(id==='others'||active?.hasPhoto)?id:'';
    render();
    if(origin!=='url')updateAddress(id||'places');
    if(album||origin==='clear'){
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    }else if(active){
      // Leave the full album available when the selected stop has no pictures.
      if(root.getBoundingClientRect().top < 0 || origin==='url')root.scrollIntoView({block:'start'});
    }
  }
  reset.onclick=()=>select('','reset');
  all.onclick=()=>select('','clear');
  others.onclick=()=>select('others','filter');
  back.addEventListener('click',e=>{
    e.preventDefault();
    root.scrollIntoView({block:'start'});
    updateAddress('places');
    (active?.button||locations[0].button).focus({preventScroll:true});
  });
  root.addEventListener('keydown',e=>{if(e.key==='Escape')select('','reset')});
  new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']});
  const fromUrl=()=>{
    const id=location.hash.slice(1);
    if(id==='others'||get(id))select(id,'url');
    else render();
  };
  fromUrl();
  window.addEventListener('hashchange',fromUrl);
})();