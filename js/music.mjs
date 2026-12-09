// Background music for the Gallery and About pages.
// 1. Every page: clicking a link to a page with music leaves a one-time note in
//    sessionStorage, so that page knows the visitor just clicked through.
// 2. That page then tries to start its music right away. Browsers decide whether
//    that's allowed (Chrome usually is, Firefox and Safari usually aren't). If
//    it's blocked, the music starts on the visitor's first click, tap or key
//    press on the page. Each page also has its own way to start it:
//    - Gallery: the "Let's get started" button (also scrolls to the photos)
//    - About: the music pill under the page
// 3. Once music plays, the pill turns it off and on, and the credit appears.
const VOLUME = 0.15; // 15% of full volume
const NOTE_KEY = 'playMusicOn';
const MUSIC_PAGES = ['gallery.html', 'about.html'];
const FADE_MS = 500; // how long fade-ins and fade-outs take

function setNote(page) {
  try { sessionStorage.setItem(NOTE_KEY, page); } catch { /* storage blocked: skip */ }
}

function takeNote() {
  try {
    const page = sessionStorage.getItem(NOTE_KEY);
    sessionStorage.removeItem(NOTE_KEY);
    return page;
  } catch {
    return null;
  }
}

function currentPage() {
  return location.pathname.split('/').pop() || 'index.html';
}

// Smoothly change the volume to `target` over FADE_MS, then resolve.
// Starting a new fade stops one that is still running.
let fadeId = 0;
function fadeTo(audio, target) {
  const id = ++fadeId;
  const from = audio.volume;
  const began = performance.now();
  return new Promise((resolve) => {
    const step = (now) => {
      if (id !== fadeId) return; // a newer fade took over
      const t = Math.min((now - began) / FADE_MS, 1);
      audio.volume = from + (target - from) * t;
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export function initMusic() {
  // Remember clicks on any link to a page that has music ("gallery.html?event=hcs" counts too).
  document.querySelectorAll('a[href]').forEach((link) => {
    const page = link.getAttribute('href').split('?')[0];
    if (MUSIC_PAGES.includes(page)) link.addEventListener('click', () => setNote(page));
  });

  const audio = document.querySelector('.page-music');
  const toggle = document.querySelector('.music-toggle');
  const credit = document.querySelector('.music-credit');
  const start = document.querySelector('.music-start'); // gallery only
  if (!audio || !toggle) return; // this page has no music

  audio.volume = VOLUME;

  // Keep the pill's text and pressed state in step with the music.
  const showState = () => {
    const on = !audio.paused;
    toggle.textContent = on ? '♪ Music on' : '♪ Music off';
    toggle.setAttribute('aria-pressed', String(on));
  };
  audio.addEventListener('play', showState);
  audio.addEventListener('pause', showState);

  // Start the music (fading in from silence), then swap the start button for
  // the pill and show the credit.
  const playMusic = () => {
    audio.volume = 0;
    return audio.play().then(() => {
      fadeTo(audio, VOLUME);
      if (start) start.hidden = true;
      toggle.hidden = false;
      if (credit) credit.hidden = false;
    });
  };

  // If the browser blocks the automatic start (Safari and Firefox usually do),
  // start the music on the visitor's first click, tap or key press on this
  // page instead: browsers allow sound once the visitor has done something.
  // Clicks on links and on the music buttons are skipped, since those
  // handle the music themselves.
  const startOnFirstGesture = () => {
    const events = ['click', 'keydown', 'touchend'];
    const stop = () => events.forEach((type) => document.removeEventListener(type, onGesture, true));
    function onGesture(e) {
      if (!audio.paused) return stop();
      if (e.target.closest?.('a, .music-toggle, .music-start')) return;
      stop();
      playMusic().catch(() => { /* still blocked: the manual controls stay */ });
    }
    events.forEach((type) => document.addEventListener(type, onGesture, true));
  };

  if (takeNote() === currentPage()) {
    playMusic().catch(startOnFirstGesture);
  }

  start?.addEventListener('click', () => {
    playMusic().catch((err) => console.warn('Music could not start:', err));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('[data-filters]')
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  toggle.addEventListener('click', () => {
    if (audio.paused) playMusic().catch((err) => console.warn('Music could not start:', err));
    else fadeTo(audio, 0).then(() => audio.pause());
  });

  // Only play while this tab is the one being looked at. Switching to another
  // tab (or minimising the window) pauses the music; coming back fades it in
  // again, but only if it was playing before. If the visitor turned it off
  // themselves, it stays off.
  let pausedByTab = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.paused) {
      pausedByTab = true;
      audio.pause(); // straight away: fades don't run in hidden tabs
    } else if (!document.hidden && pausedByTab) {
      pausedByTab = false;
      playMusic().catch(() => { /* the pill is still there to restart it */ });
    }
  });

  // Fade the music out before going to another page on this site, instead of
  // cutting it off. New-tab links, Ctrl/Cmd/Shift clicks, email links and
  // same-page links are left alone.
  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (audio.paused || e.defaultPrevented) return;
      if (link.target === '_blank' || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (link.origin !== location.origin || link.getAttribute('href').startsWith('#')) return;
      e.preventDefault();
      fadeTo(audio, 0).then(() => { location.href = link.href; });
    });
  });
}