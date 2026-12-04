// Home page hero video: starts muted START_DELAY_MS after the page fully loads.
// Visitors who prefer reduced motion get normal controls instead.
const START_DELAY_MS = 5000; // 5 seconds; use 0 to start right away

export function initHeroVideo() {
  const video = document.querySelector('.hero-video');
  const toggle = document.querySelector('.hero-video-toggle');
  if (!video || !toggle) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.controls = true;
    return;
  }

  const showState = (playing) => {
    toggle.textContent = playing ? '❚❚' : '▶';
    toggle.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  };
  video.addEventListener('play', () => showState(true));
  video.addEventListener('pause', () => showState(false));
  toggle.addEventListener('click', () => (video.paused ? video.play() : video.pause()));

  const start = () => setTimeout(() => {
    video.play()
      .then(() => { toggle.hidden = false; })
      .catch((err) => { console.warn('Hero video could not start:', err); toggle.hidden = false; showState(false); });
  }, START_DELAY_MS);

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}