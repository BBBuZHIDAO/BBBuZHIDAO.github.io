// Location references and public-domain terrain information: travel-geography.txt
// Coordinates refer to landmarks or city centres, never a GPS track.
(() => {
  'use strict';
  const locations = [
    // slug, name, Chinese name, region, Chinese region, longitude, latitude, label x, y, alignment
    ["wuhan","Wuhan","武汉","Hubei","湖北",114.2975,30.595,40,59,-1],
    ["tai","Mount Tai","泰山","Shandong","山东",117.1075,36.2558,57,42,1],
    ["song","Mount Song","嵩山","Henan","河南",112.93465,34.4724,41,41,-1],
    ["hua","Mount Hua","华山","Shaanxi","陕西",110.083,34.483,33,52.5,-1],
    ["pingtan","Pingtan","平潭","Fujian","福建",119.7903,25.4986,61,82,1],
    ["lanzhou","Lanzhou","兰州","Gansu","甘肃",103.8268,36.0606,22,44,-1],
    ["lu","Mount Lu","庐山","Jiangxi","江西",115.9934,29.5594,56,71,1],
    ["jiujiang","Jiujiang","九江","Jiangxi","江西",115.954,29.661,56,60,1],
    ["harbin","Harbin","哈尔滨","Heilongjiang","黑龙江",126.6409,45.7576,75,15,1],
    ["liuzhou","Liuzhou","柳州","Guangxi","广西",109.4278,24.3278,35,87,-1],
    ["zunyi","Zunyi","遵义","Guizhou","贵州",107.031,27.722,29,68,-1],
    ["changsha","Changsha","长沙","Hunan","湖南",112.939,28.228,48,78,-1]
  ].map(([id, en, zh, region, local, lon, lat, lx, ly, side]) => ({
    id, en, zh, region, local, lon, lat, lx, ly, side,
    x: (lon - 90) / 52 * 100,
    y: (52 - lat) / 34 * 100
  }));

  const sheets = document.querySelectorAll('.travel-map');
  if (!sheets.length) return;
  const svgNS = 'http://www.w3.org/2000/svg';
  const renderers = [];
  const chinese = () => document.documentElement.lang.startsWith('zh');
  const txt = (en,zh) => chinese() ? zh : en;
  const box = (parent,cls,tag='div') => {
    const el = document.createElement(tag);
    el.className = cls;
    parent.append(el);
    return el;
  };
  const svg = (parent,tag,attrs) => {
    const child = document.createElementNS(svgNS,tag);
    Object.entries(attrs).forEach(([key,val])=>child.setAttribute(key,val));
    parent.append(child);
    return child;
  };
  const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
  const index = n => String(n+1).padStart(2,'0');
  const point = (x,y) => x.toFixed(3)+','+y.toFixed(3);

  for (const root of sheets) {
    const film = root.classList.contains('map-film');
    let selected = -1;
    let timer;
    const map = box(root,'tm-viewport');
    const plane = box(map,'tm-earth');
    const marks = svg(plane, 'svg', {viewBox:'0 0 100 100', preserveAspectRatio:'none', 'aria-hidden':'true',class:'tm-geometry'});
    if (film) {
      root.setAttribute('aria-hidden','true');
    } else {
      const compass = box(map,'tm-north');
      compass.setAttribute('aria-hidden','true');
      compass.textContent = 'N';
    }

    const entries = locations.map((p,i) => {
      const knee = p.lx - p.side * 1.6;
      svg(marks,'polyline',{
        points: point(p.x,p.y)+' '+point(knee,p.ly)+' '+point(p.lx,p.ly),
        class:'tm-line', 'vector-effect':'non-scaling-stroke'
      });
      const label = box(plane,'tm-name '+(p.side>0?'tm-east':'tm-west'),film?'span':'button');
      label.style.left = p.lx+'%';
      label.style.top = p.ly+'%';
      const dot = box(plane,'tm-pin tm-'+p.id,'span');
      dot.style.left = p.x+'%';
      dot.style.top = p.y+'%';
      dot.setAttribute('aria-hidden','true');
      if (!film) {
        label.type='button';
        label.tabIndex=-1;
        label.onclick = dot.onclick = () => select(i);
      }
      return {label,dot};
    });

    const renderLabels = () => entries.forEach(({label},i) => {
      const p=locations[i];
      label.textContent=txt(p.en.replace('Mount ','Mt. '), p.zh);
      if(!film) label.title=txt(p.en,p.zh);
    });
    renderers.push(renderLabels);
    renderLabels();
    if (film) continue;

    const focusLabel=box(map,'tm-focus','span');
    focusLabel.setAttribute('aria-hidden','true');
    const rail=box(root,'tm-rail');
    const meta=box(rail,'tm-meta');
    const eyebrow=box(meta,'tm-region','span');
    const place=box(meta,'tm-place','strong');
    const data=box(meta,'tm-data','span');
    meta.setAttribute('aria-live','polite');
    meta.setAttribute('aria-atomic','true');
    const reset=box(rail,'tm-back','button');
    reset.type='button';
    const grid=box(rail,'tm-grid');
    const buttons=locations.map((p,i)=>{
      const control=box(grid,'tm-pick','button');
      control.type='button';
      control.onclick=()=>select(i);
      box(control,'tm-count','span').textContent=index(i);
      const name=box(control,'tm-destination','span');
      return {control,name};
    });

    function update(){
      const p = locations[selected];
      if (p) focusLabel.textContent=txt(p.en,p.zh);
      root.setAttribute('aria-label',txt('Travel map','旅行足迹'));
      eyebrow.textContent=p ? txt(p.region,p.local) : txt('Places visited','旅行足迹');
      place.textContent=p ? txt(p.en,p.zh) : txt(locations.length+' places',locations.length+' 个地方');
      data.textContent=p ? p.lat.toFixed(2)+'° N  ·  '+p.lon.toFixed(2)+'° E' : txt('Choose a place to zoom in','选择地点，查看周边地形');
      reset.textContent=txt('Show all','查看全图');
      reset.hidden=!p;
      buttons.forEach(({control,name},i)=>{
        name.textContent=txt(locations[i].en,locations[i].zh);
        control.setAttribute('aria-pressed',String(i===selected));
      });
    }
    function select(i){
      selected=i===selected?-1:i;
      const p=locations[selected];
      const z=p ? 3 : 1;
      const x=p ? clamp(50-z*p.x,100*(1-z),0) : 0;
      const y=p ? clamp(50-z*p.y,100*(1-z),0) : 0;
      plane.style.transform='translate('+x+'%,'+y+'%) scale('+z+')';
      root.classList.toggle('tm-detail',!!p);
      if (p) {
        focusLabel.style.left=(x+p.x*z)+'%';
        focusLabel.style.top=(y+p.y*z)+'%';
        if (map.getBoundingClientRect().top < 0 && innerWidth <= 920) {
          map.scrollIntoView({block:'start'});
        }
      }
      entries.forEach(({dot},j)=>dot.classList.toggle('tm-current',selected===j));
      clearTimeout(timer);
      map.classList.add('tm-moving');
      timer=setTimeout(()=>map.classList.remove('tm-moving'),matchMedia('(prefers-reduced-motion:reduce)').matches?0:550);
      update();
    }
    reset.onclick=()=>{
      const old=selected;
      select(-1);
      if(old>=0)buttons[old].control.focus({preventScroll:true});
    };
    root.addEventListener('keydown',e=>{
      if (e.key==='Escape' && selected>=0) reset.click();
    });
    const credit=box(root,'tm-credit','a');
    credit.href='https://www.naturalearthdata.com/downloads/10m-raster-data/10m-gray-earth/';
    credit.target='_blank';
    credit.rel='noopener';
    const creditLine=()=>credit.textContent=txt('Relief · Natural Earth ↗','地形数据 · Natural Earth ↗');
    creditLine();
    renderers.push(creditLine,update);
    update();
  }
  new MutationObserver(()=>renderers.forEach(render=>render()))
    .observe(document.documentElement,{attributeFilter:['lang']});
})();
