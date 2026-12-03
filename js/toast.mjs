// ---------------------------------------------------------------------------
// Toast Notification Module
// Small pop-up messages in the corner of the screen that remove themselves.
// ---------------------------------------------------------------------------

// One shared container for every toast, so several stack instead of
// overlapping. It is a polite live region: screen readers read each new
// toast aloud once they finish what they are saying.
function getRegion() {
  let region = document.querySelector('.toast-region');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'false'); // read only the new toast, not the whole stack
    document.body.append(region);
  }
  return region;
}

// Call once when the page loads. Screen readers only reliably announce
// changes to a live region that already existed, so the empty region is
// created up front instead of at the moment the first message appears.
export function initToasts() {
  getRegion();
}

export function showToast(message, { type = 'success', duration = 5000 } = {}) {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;

  // Errors are urgent: role="alert" is announced right away, interrupting
  // the screen reader. It goes on this toast only, not the shared region.
  if (type === 'error') toast.setAttribute('role', 'alert');

  getRegion().append(toast);

  // Trigger reflow so the starting styles render before .show is added,
  // which lets the CSS transition play.
  void toast.offsetWidth;
  toast.classList.add('show');

  // After `duration`, fade out, then remove the element.
  setTimeout(() => {
    toast.classList.remove('show');
    const remove = () => toast.remove();
    toast.addEventListener('transitionend', remove, { once: true });
    setTimeout(remove, 500); // backup in case no transition runs
  }, duration);
}
