// Gallery music.
// 1. On every page: clicking any link to the gallery leaves a one-time note in
//    sessionStorage, so the gallery knows the visitor just clicked through.
// 2. On the gallery page: if that note is there, try to start the music right
//    away. Browsers decide whether that's allowed (Chrome usually is, Firefox and
//    Safari usually aren't), so if it's blocked the "Let's get started" button
//    is still there. Clicking it starts the music and scrolls to the photos.
const VOLUME = 0.15; // 15% of full volume
const NOTE_KEY = 'playGalleryMusic';

function setNote() {
  try { sessionStorage.setItem(NOTE_KEY, '1'); } catch { /* storage blocked: skip */ }
}

function takeNote() {
  try {
    const found = sessionStorage.getItem(NOTE_KEY) === '1';
    sessionStorage.removeItem(NOTE_KEY);
    return found;
  } catch {
    return false;
  }
}

export function initGalleryMusic() {
  document.querySelectorAll('a[href^="gallery.html"]').forEach((link) =>
    link.addEventListener('click', setNote)
  );

  const start = document.querySelector('.music-start');
  const toggle = document.querySelector('.music-toggle');
  const credit = document.querySelector('.music-credit');
  const audio = document.querySelector('.gallery-music');
  if (!start || !toggle || !audio) return; // not the gallery page

  audio.volume = VOLUME;

  // Keep the pill's text and pressed state in step with the music.
  const showState = () => {
    const on = !audio.paused;
    toggle.textContent = on ? '♪ Music on' : '♪ Music off';
    toggle.setAttribute('aria-pressed', String(on));
  };
  audio.addEventListener('play', showState);
  audio.addEventListener('pause', showState);

  // Once the music is playing: swap the button for the pill and show the credit.
  const playMusic = () =>
    audio.play().then(() => {
      start.hidden = true;
      toggle.hidden = false;
      if (credit) credit.hidden = false;
    });

  if (takeNote()) {
    playMusic().catch(() => { /* blocked by the browser: the button stays */ });
  }

  start.addEventListener('click', () => {
    playMusic().catch((err) => console.warn('Gallery music could not start:', err));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('[data-filters]')
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  toggle.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
}