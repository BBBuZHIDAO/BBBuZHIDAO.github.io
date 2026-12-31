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
// On photo pages translated captions can change the height of many rows.
// Keep the photograph nearest the middle of the mobile viewport in place.
function visiblePhoto() {
  if (!matchMedia('(max-width: 780px), (pointer: coarse)').matches) return;
  const top = $('.top')?.getBoundingClientRect().bottom || 0;
  const middle = (top + innerHeight) / 2;
  let best, distance = Infinity;
  for (const shot of all('[data-gallery] .shot')) {
    const box = shot.getBoundingClientRect();
    if (!box.width || box.bottom <= top || box.top >= innerHeight) continue;
    const delta = Math.abs((box.top + box.bottom) / 2 - middle);
    if (delta < distance) {
      best = shot;
      distance = delta;
    }
  }
  return best;
}

lang.onclick = () => {
  const photo = scrollY > 0 && visiblePhoto();
  const target = photo || activeSection();
  const offset = target?.getBoundingClientRect().top;
  language(!chinese);
  if (target && (photo || scrollY > 100)) {
    const restore = () => window.scrollBy({top:target.getBoundingClientRect().top - offset, behavior:'instant'});
    // The travel album also updates its layout in a language observer.
    if (photo) requestAnimationFrame(restore);
    else restore();
  }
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

const gallery = $('#gallery');
if (gallery && gallery.showModal) {
  const viewer = $('.viewer', gallery);
  const originals = new Map();
  let photos, index, preloadTimer;

  function original(shot, priority) {
    let image = originals.get(shot);
    if (!image) {
      image = new Image();
      image.fetchPriority = priority;
      image.src = shot.href;
      originals.set(shot, image);
    } else if (priority === 'high') image.fetchPriority = priority;
    return image;
  }

  function retain(keep) {
    clearTimeout(preloadTimer);
    for (const [shot, image] of originals) {
      if (keep.includes(shot)) continue;
      if (!image.complete) image.removeAttribute('src');
      originals.delete(shot);
    }
  }

  function view(delta) {
    const count = photos.length;
    index = (index + delta + count) % count;
    const shot = photos[index];
    const neighbors = count > 1 ? [photos[(index + count - 1) % count], photos[(index + 1) % count]] : [];
    retain([shot, ...neighbors]);
    viewer.classList.toggle('single', count === 1);
    const title = chinese ? shot.dataset.cn : shot.dataset.en;

    // A fresh element never paints the previous photo with the next title.
    // The thumbnail is the sole srcset candidate. The full URL in src keeps
    // the same orientation rules for both resolutions of a dish.
    const thumb = $('img', shot);
    const preview = new Image();
    preview.alt = title;
    preview.srcset = thumb.currentSrc || thumb.src;
    preview.src = shot.href;
    $('img', viewer).replaceWith(preview);
    $('.legend span', gallery).textContent = title;
    $('.legend small', gallery).textContent = two(index + 1) + ' / ' + two(count);

    const full = original(shot, 'high');
    full.decode().then(() => {
      // A later navigation replaces this preview, even on A → B → A.
      if (!gallery.open || !preview.isConnected) return;
      full.alt = title;
      preview.replaceWith(full);
      const link = navigator.connection;
      if (!neighbors.length || link?.saveData || /2g$/.test(link?.effectiveType)) return;
      preloadTimer = setTimeout(() => {
        if (gallery.open) for (const neighbor of neighbors) original(neighbor, 'low');
      }, 250);
    }).catch(() => {
      // Keep the thumbnail if the full-size file is missing or unreadable.
      if (originals.get(shot) === full) originals.delete(shot);
    });
  }
  all('[data-gallery]').forEach(group => {
    const shots = all('.shot',group);
    all('.shot,[data-open]',group).forEach(trigger => trigger.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      photos = shots.filter(a => !a.closest('[hidden]'));
      index = Math.max(0, photos.indexOf(trigger));
      view(0);
      gallery.showModal();
    });
  });
  bindArrows(gallery,view);
  $('.dismiss').onclick = () => gallery.close();
  gallery.addEventListener('close', () => {
    if (!gallery.open) retain([]);
  });

  // object-fit: contain leaves clickable margins inside the img element.
  // Its bounding box is already rotated, so use the displayed aspect ratio.
  let down;
  gallery.addEventListener('pointerdown', e => { down = e.isPrimary ? e : null; });
  function closeOnMargin(e, point) {
    if (e.target.closest('button, .legend')) return;
    if (down && Math.hypot(point.clientX - down.clientX, point.clientY - down.clientY) > 10) return;
    const image = $('img', viewer);
    const box = image.getBoundingClientRect();
    let w = image.naturalWidth, h = image.naturalHeight;
    if (Math.abs(parseFloat(getComputedStyle(image).rotate)) === 90) [w, h] = [h, w];
    const scale = Math.min(box.width / w, box.height / h);
    const x = Math.abs(point.clientX - (box.left + box.right) / 2);
    const y = Math.abs(point.clientY - (box.top + box.bottom) / 2);
    if (x > scale * w / 2 || y > scale * h / 2) {
      e.preventDefault();
      gallery.close();
    }
  }
  gallery.onclick = e => closeOnMargin(e, e);
  // Browsers can suppress the next synthetic click after a quick swipe.
  gallery.addEventListener('touchend', e => {
    if (down && e.cancelable && !e.touches.length) closeOnMargin(e, e.changedTouches[0]);
  }, {passive:false});
}
if ($('#print')) {
  $('#print').hidden = false;
  $('#print').onclick = () => print();
}
