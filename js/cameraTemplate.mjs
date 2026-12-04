// ---------------------------------------------------------------------------
// Shared behavior: camera spec functions
// Camera spec specific logic live in their own init functions below
// ---------------------------------------------------------------------------

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return response.json();
}

async function getCameraSpecs(cameraNames) {
  const cameraData = await getJSON('data/my_cameras.json');
  return cameraNames
    .map(name => {
      const match = cameraData.find(c => c.Model === name);
      if (!match) console.warn(`No camera found with Model "${name}"`);
      return match;
    })
    .filter(Boolean);
}

async function getLenses() {
  return getJSON('data/lens_data.json');
}

function bodyTemplate(info) {
  const name = `${info.Brand} ${info.Model}`;
  const spec = (label, value) => `<dt>${label}</dt><dd>${value ?? '—'}</dd>`;
  return `
    <li class="camera" tabindex="0">
      <div class="camera-head">
        <span>${name}</span>
        <span>${info.Year ?? '—'}</span>
      </div>
      <div class="camera-details">
        <div class="camera-details-inner">
          <img src="${info.image_file}" alt="${name} camera" loading="lazy" width="600" height="400">
          <dl class="camera-specs">
            ${spec('Sensor', info['Sensor type'])}
            ${spec('Megapixels', info['Total megapixels'])}
            ${spec('ISO', info.ISO)}
            ${spec('Max shutter', info['Max. shutter speed'])}
            ${spec('Video', info['Max. video resolution'])}
            ${spec('Weight', info.Weight)}
          </dl>
        </div>
      </div>
    </li>`;
}

function cameraInfoTemplate(bodies, lenses, lighting) {
    const bodyInfo = bodies.map(bodyTemplate).join('');
  return `<ul class="about-list">
        ${bodyInfo}
        <li><span>Lenses: </span><span>${lenses.map((lens) => lens.Model).join(', ')}</span></li>
        <li><span>Lighting: </span><span>${lighting}</span></li>
      </ul>`;
}

export async function renderCameraInfo(cameraNames, lighting) {
  const container = document.querySelector('#camera-info');
  if (!container) return;

  try {
    const [bodies, lenses] = await Promise.all([getCameraSpecs(cameraNames), getLenses()]);
    if (!bodies.length) {
      container.textContent = `No specs found for "${cameraNames.join('", "')}".`;
      return;
    }
    container.innerHTML = cameraInfoTemplate(bodies, lenses, lighting);
    // Hide a camera photo that fails to load instead of showing a broken image.
    container.querySelectorAll('.camera img').forEach((img) => img.addEventListener('error', () => img.remove()));
    // Touchscreens: tap a camera to open it, tap again to close (one open at a time).
    container.querySelectorAll('.camera').forEach((cam) => cam.addEventListener('click', () => {
      if (!window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
      const wasOpen = cam.classList.contains('open');
      container.querySelectorAll('.camera.open').forEach((c) => c.classList.remove('open'));
      cam.classList.toggle('open', !wasOpen);
    }));
  } catch (err) {
    console.error(err);
    container.textContent = 'Gear list is unavailable right now.';
  }
}
