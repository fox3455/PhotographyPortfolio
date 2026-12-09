// Home page hero video: starts muted START_DELAY_MS after the page fully loads.
// Browsers only let a video start on its own while it's muted, so the sound
// button lets visitors turn the sound on themselves.
// Visitors who prefer reduced motion get normal controls instead.
const START_DELAY_MS = 5000; // 5 seconds; use 0 to start right away

export function initHeroVideo() {
  const video = document.querySelector('.hero-video');
  const toggle = document.querySelector('.hero-video-toggle:not(.hero-video-sound)');
  const sound = document.querySelector('.hero-video-sound');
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

  // Sound on/off. Turning the sound on also starts the video if it's paused.
  const showSound = () => {
    if (!sound) return;
    const on = !video.muted;
    sound.textContent = on ? '🔊' : '🔇';
    sound.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    sound.setAttribute('aria-pressed', String(on));
  };
  video.addEventListener('volumechange', showSound);
  sound?.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.paused) video.play().catch(() => {});
  });

  // With the sound on, pause while the tab is hidden and carry on when the
  // visitor comes back (only if it was playing before).
  let pausedByTab = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.paused && !video.muted) {
      pausedByTab = true;
      video.pause();
    } else if (!document.hidden && pausedByTab) {
      pausedByTab = false;
      video.play().catch(() => {});
    }
  });

  const showButtons = () => {
    toggle.hidden = false;
    if (sound) sound.hidden = false;
  };

  const start = () => setTimeout(() => {
    video.play()
      .then(showButtons)
      .catch((err) => { console.warn('Hero video could not start:', err); showButtons(); showState(false); });
  }, START_DELAY_MS);

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
