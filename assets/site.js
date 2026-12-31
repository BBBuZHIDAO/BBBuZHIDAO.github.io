'use strict';

// Keep bookmarks from the single-page academic homepage working.
if (document.body.classList.contains('landing')) {
  const destinations = new Map([
    ['#research', 'research.html'], ['#work', '#featured'],
    ['#development', 'software.html'], ['#publications', 'research.html#publications'],
    ['#experience', 'cv.html'], ['#cv', 'cv.html']
  ]);
  const previous = destinations.get(location.hash);
  if (previous) {
    const next = new URL(previous, location.href);
    if (new URLSearchParams(location.search).get('lang') === 'zh') next.searchParams.set('lang','zh');
    location.replace(next.href);
  }
}

const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const lang = $('#lang');
const translations = new Map(all('[data-zh]').map(el => [el, Array.from(el.childNodes)]));
const attributes = [
  ['data-label', 'aria-label'],
  ['data-alt', 'alt']
].flatMap(([key, attr]) => all('[' + key + ']').map(el =>
  ({ el, attr, en: el.getAttribute(attr), zh: el.getAttribute(key) })
));
let chinese = false;
const enTitle = document.title;
function language(zh) {
  chinese = zh;
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  lang.lang = zh ? 'en' : 'zh-CN';
  lang.textContent = zh ? 'EN' : '中文';
  document.title = zh ? document.body.dataset.title : enTitle;
  for (const [el, original] of translations) {
    if (zh) el.textContent = el.dataset.zh;
    else el.replaceChildren(...original);
  }
  for (const item of attributes)
    item.el.setAttribute(item.attr, zh ? item.zh : item.en);
  all('a[href]').forEach(a => {
    const path = a.getAttribute('href');
    if (!/^[a-z]+\.html(?:\?|#|$)/.test(path)) return;
    const [file,fragment] = path.split('#');
    a.setAttribute('href', file.split('?')[0] + (zh ? '?lang=zh' : '') + (fragment ? '#' + fragment : ''));
  });
}
lang.hidden = false;
language(new URLSearchParams(location.search).get('lang') === 'zh');
lang.onclick = () => {
  const target = activeSection();
  const offset = target?.getBoundingClientRect().top;
  language(!chinese);
  if (target && scrollY > 100)
    window.scrollBy({top:target.getBoundingClientRect().top - offset, behavior:'instant'});
  const url = new URL(location.href);
  if (chinese) url.searchParams.set('lang', 'zh');
  else url.searchParams.delete('lang');
  try { history.replaceState(null, '', url); } catch { /* Local file URLs may restrict history. */ }
};

function activeSection() {
  return all('main > section').reverse().find(s => s.getBoundingClientRect().top <= innerHeight * .33);
}
const menu = $('.menu');
if (menu) {
  const nav = $('nav');
  menu.hidden = false;
  function showMenu(show) {
    menu.setAttribute('aria-expanded', String(show));
    nav.classList.toggle('open', show);
  }
  menu.onclick = () => {
    const opening = !nav.classList.contains('open');
    showMenu(opening);
    if (opening) $('a',nav).focus({preventScroll:true});
  };
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('header')) showMenu(false);
  });
  function track() {
    $('.top').classList.toggle('scrolled', scrollY > 8);
  }
  window.addEventListener('scroll',track,{passive:true});
  track();
}

const two = n => String(n).padStart(2,'0');
function bindArrows(area, move) {
  $('.prev', area).onclick = () => move(-1);
  $('.next', area).onclick = () => move(1);
  area.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let start = null;
  area.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  area.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.65)
      move(dx < 0 ? 1 : -1);
    start = null;
  }, {passive:true});
}

const projects = all('.projects details');
for (const item of projects) {
  $('summary',item).onclick = e => {
    e.preventDefault();
    const expand = !item.open;
    projects.forEach(p => p.open = expand && p === item);
    if (expand && matchMedia('(max-width:780px)').matches) {
      const y = item.getBoundingClientRect().top;
      if (y < $('.top').offsetHeight || y > innerHeight / 2)
        item.scrollIntoView({block:'start'});
    }
  };
}

const gallery = $('#gallery');
if (gallery && gallery.showModal) {
  let photos, index;
  function view(delta) {
    index = (index + delta + photos.length) % photos.length;
    const shot = photos[index];
    const title = chinese ? shot.dataset.cn : shot.dataset.en;
    $('.viewer img').src = shot.href;
    $('.viewer img').alt = title;
    $('.legend span').textContent = title;
    $('.legend small').textContent = two(index+1) + ' / ' + two(photos.length);
  }
  all('[data-gallery]').forEach(group => {
    const items = all('.shot',group);
    all('.shot,[data-open]',group).forEach(trigger => trigger.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      photos = items;
      index = Math.max(0, items.indexOf(trigger));
      view(0);
      gallery.showModal();
    });
  });
  bindArrows(gallery,view);
  $('.dismiss').onclick = () => gallery.close();
  gallery.onclick = e => { if (e.target === gallery) gallery.close(); };
}
if ($('#print')) {
  $('#print').hidden = false;
  $('#print').onclick = () => print();
}
