// ---------------------------------------------------------------------------
// Gallery page: renders the photo grid from data.mjs, wires up the event
// filters (synced with ?event= in the URL), and the lightbox viewer.
// ---------------------------------------------------------------------------

import { PHOTOS, CATEGORIES, GROUPS } from './data.mjs';
import { getExif } from './exif.mjs';
import { exifTemplate } from './exifTemplate.mjs';

export function initGallery() {
  const grid = document.querySelector('[data-gallery-grid]');
  if (!grid) return;
  renderGrid(grid);
  initFilters(grid);
  initLightbox(grid);
}

// Splits "HCS Charlotte, 2023 — SuperCC closeup" into
// { title: "SuperCC closeup", sub: "HCS Charlotte, 2023" } to match the carousel.
function splitCaption(caption) {
  const [sub, title] = caption.split(' — ');
  return title ? { title, sub } : { title: caption, sub: '' };
}

function renderGrid(grid) {
  grid.innerHTML = PHOTOS.map((p, i) => {
    const { title, sub } = splitCaption(p.caption);
    return `
    <figure class="gallery-item reveal" data-category="${p.category}" data-index="${i}">
      <button class="gallery-open" type="button">
        <img src="images/gallery/${p.file}" alt="${title}" loading="lazy">
      </button>
      <figcaption>
        <div class="cap-title">${title}</div>
        <div class="cap-sub">${sub}</div>
      </figcaption>
    </figure>`;
  }).join('');
  // Tiles stay clean (no EXIF overlay); EXIF is shown in the lightbox.

  // Safety net: if a listed file is missing (e.g. a filename typo), hide its
  // tile rather than showing a broken image.
  grid.querySelectorAll('.gallery-item img').forEach((img) => {
    img.addEventListener('error', () => img.closest('.gallery-item')?.remove());
  });
}

// Builds "All" plus one button per category that has at least one photo,
// so empty categories (e.g. DreamHack before any photos are added) are hidden.
// Returns the list of categories that got a button.
function renderFilters(filterBar) {
  const used = Object.keys(CATEGORIES).filter((cat) =>
    PHOTOS.some((p) => p.category === cat)
  );
  filterBar.innerHTML = [
    '<button class="filter-btn" type="button" data-filter="all">All</button>',
    ...used.map((cat) =>
      `<button class="filter-btn" type="button" data-filter="${cat}">${CATEGORIES[cat]}</button>`
    ),
  ].join('');
  return used;
}

function initFilters(grid) {
  const filterBar = document.querySelector('[data-filters]');
  if (!filterBar) return;
  const available = renderFilters(filterBar);

  // `cats` is 'all' or an array of category keys, e.g. ['comiccon', 'dreamhack'].
  const applyFilter = (cats) => {
    const list = cats === 'all' ? ['all'] : [].concat(cats); // a single string becomes an array too
    filterBar.querySelectorAll('.filter-btn').forEach((b) => {
      const isActive = list.includes(b.dataset.filter);
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-pressed', isActive);
    });
    grid.querySelectorAll('.gallery-item').forEach((item) => {
      const show = cats === 'all' || list.includes(item.dataset.category);
      item.style.display = show ? '' : 'none';
    });
  };

  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    const cat = btn.dataset.filter;
    applyFilter(cat);

    // Keep the URL in sync so the filtered view can be bookmarked/shared.
    const url = new URL(location.href);
    if (cat === 'all') url.searchParams.delete('event');
    else url.searchParams.set('event', cat);
    history.replaceState(null, '', url);
  });

  // Read ?event=... from the URL (e.g. links from the home page cards).
  // Unknown, empty, or missing values fall back to "all".
  const requested = new URLSearchParams(location.search).get('event');
  const cats = (GROUPS[requested] ?? [requested]).filter((c) => available.includes(c));
  applyFilter(cats.length ? cats : 'all');
}

function initLightbox(grid) {
  const lightbox = document.querySelector('[data-lightbox]');
  if (!lightbox) return;
  const lightboxImg = lightbox.querySelector('img');
  const lightboxTitle = lightbox.querySelector('.cap-title');
  const lightboxSub = lightbox.querySelector('.cap-sub');
  const lightboxExif = lightbox.querySelector('[data-lightbox-exif]');
  const closeBtn = lightbox.querySelector('.lightbox-close');
  const prevBtn = lightbox.querySelector('.lightbox-nav.prev');
  const nextBtn = lightbox.querySelector('.lightbox-nav.next');
  let current = null; // the .gallery-item whose photo is showing

  const isOpen = () => lightbox.classList.contains('open');

  // Tiles the arrows can move between: only those shown by the current
  // filter, in grid order, skipping any whose image failed to load.
  const visibleItems = () =>
    [...grid.querySelectorAll('.gallery-item')].filter(
      (item) => item.style.display !== 'none' && !item.classList.contains('img-missing')
    );

  // Fills the lightbox with one tile's photo, caption and EXIF.
  async function showPhoto(item) {
    current = item;
    const photo = PHOTOS[Number(item.dataset.index)];
    const { title, sub } = splitCaption(photo.caption);

    lightboxImg.src = `images/gallery/${photo.file}`;
    lightboxImg.alt = title;
    lightboxTitle.textContent = title;
    lightboxSub.textContent = sub;
    lightboxExif.innerHTML = '';

    // Load EXIF after showing so the photo appears immediately.
    const src = lightboxImg.src;
    const exif = await getExif(src);
    // Only render if the same photo is still showing (user may have moved on).
    if (exif && lightboxImg.src === src && isOpen()) {
      lightboxExif.innerHTML = exifTemplate(exif);
    }
  }

  // dir = -1 (previous) or 1 (next); wraps around at both ends.
  function step(dir) {
    const items = visibleItems();
    if (items.length < 2) return;
    const i = items.indexOf(current);
    showPhoto(items[(i + dir + items.length) % items.length]);
  }

  grid.addEventListener('click', (e) => {
    const item = e.target.closest('.gallery-item');
    if (!item || item.classList.contains('img-missing')) return;
    const single = visibleItems().length < 2;
    prevBtn.hidden = single;
    nextBtn.hidden = single;
    showPhoto(item);
    lightbox.classList.add('open');
    closeBtn.focus();
  });

  function close() {
    if (!isOpen()) return;
    lightbox.classList.remove('open');
    // Return focus to the tile of the photo the visitor ended on.
    current?.querySelector('.gallery-open')?.focus();
  }

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) close(); });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  // Touch swipe (same approach as the home carousel).
  let startX = 0;
  lightbox.addEventListener('touchstart', (e) => (startX = e.touches[0].clientX), { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    if (!isOpen()) return;
    const delta = e.changedTouches[0].clientX - startX;
    if (Math.abs(delta) > 40) step(delta < 0 ? 1 : -1);
  });
}
