const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const field = document.querySelector('[data-sky]');
const canvas = field?.querySelector('[data-sky-canvas]');
const context = canvas?.getContext('2d');

if (context) mountSky(field, canvas, context);
if (document.body.classList.contains('sky-reading-page')) {
  connectPoemTransition(document.querySelector('.poem-transition-title'));
}

function connectPoemTransition(title, matchesPoem = () => true) {
  const reducedMotion = window.matchMedia(REDUCED_MOTION);
  const reading = document.body.classList.contains('sky-reading-page');

  function prepare(event, otherUrl, entering) {
    if (!event.viewTransition || !otherUrl || reducedMotion.matches) return;
    const pathname = new URL(otherUrl, location.href).pathname;
    const otherIsCollection = /\/collections\/[^/]+\/$/.test(pathname);
    if (reading ? !otherIsCollection : !matchesPoem(pathname)) return;

    const toPoem = reading === entering;
    event.viewTransition.types?.add(toPoem ? 'sky-to-poem' : 'poem-to-sky');
    title.setAttribute('data-transition-title', '');
    const clearTitle = () => title.removeAttribute('data-transition-title');
    event.viewTransition.finished.then(clearTitle, clearTitle);
  }

  window.addEventListener('pageswap', (event) => prepare(event, event.activation?.entry?.url, false));
  window.addEventListener('pagereveal', (event) => {
    const previous = window.navigation?.activation?.from?.url || document.referrer;
    prepare(event, previous, true);
  });
}

function mountSky(field, canvas, context) {
  const stars = JSON.parse(field.querySelector('[data-sky-data]').textContent);
  const select = (name) => field.querySelector('[data-sky-' + name + ']');
  const pin = select('pin');
  const preview = select('preview');
  const title = select('title');
  const read = select('read');
  const reducedMotion = window.matchMedia(REDUCED_MOTION);
  const storageKey = 'poetry-sky:' + location.pathname;
  const random = makeRandom(field.dataset.collectionId);
  const pointers = new Map();
  const home = { yaw: -.44, pitch: .31, zoom: 1, x: 0, y: 0 };
  const target = { ...home };
  const camera = { ...home };
  const palette = ['222,234,255', '172,204,255', '198,185,255', '255,220,165'];
  const dust = Array.from({ length: 330 }, () => ({
    x: random(), y: random(), radius: .25 + random() * .85,
    alpha: .14 + random() * .46, phase: random() * Math.PI * 2,
  }));
  const points = stars.map((star, index) => {
    const density = Math.sqrt((index + .4) / stars.length);
    const angle = index * 2.399963 + (random() - .5) * .7;
    const radius = 0.23 + density * .77;
    return {
      ...star,
      x: star.lead ? 0 : Math.cos(angle) * radius,
      y: star.lead ? 0 : (random() - .5) * (.23 + density * .4),
      z: star.lead ? 0 : Math.sin(angle) * radius * .88,
      size: star.lead ? 4.8 : 1.4 + random() ** 2 * 1.75,
      phase: random() * Math.PI * 2,
      color: star.lead ? palette[3] : palette[Math.floor(random() * palette.length)],
    };
  });
  const lead = points.find((point) => point.lead);

  let width = 0;
  let height = 0;
  let frame = 0;
  let visible = true;
  let gesture = null;
  let hovered = null;
  let selected = null;
  let pinnedToSelection = false;
  let projection = [];
  let priorTime = 0;
  let priorPaint = -Infinity;

  function requestDraw() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    requestDraw();
  }

  function project(point, view = camera) {
    const yawSin = Math.sin(view.yaw);
    const yawCos = Math.cos(view.yaw);
    const pitchSin = Math.sin(view.pitch);
    const pitchCos = Math.cos(view.pitch);
    const x = point.x * yawCos - point.z * yawSin;
    const z = point.x * yawSin + point.z * yawCos;
    const y = point.y * pitchCos - z * pitchSin;
    const depth = point.y * pitchSin + z * pitchCos;
    const perspective = 2.9 / (2.9 - depth);
    const scale = Math.min(width * .39, height * .56) * view.zoom * perspective;
    return {
      point, depth, perspective,
      x: width * .5 + x * scale + view.x,
      y: height * .51 + y * scale + view.y,
    };
  }

  function draw(time) {
    frame = 0;
    if (!width || !height) return;
    if (time - priorPaint < 30 && !pointers.size) {
      requestDraw();
      return;
    }
    priorPaint = time;

    const elapsed = priorTime ? Math.min(64, time - priorTime) : 16;
    priorTime = time;
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 78);
    let moving = false;
    for (const key of Object.keys(target)) {
      const delta = target[key] - camera[key];
      camera[key] += Math.abs(delta) < .003 ? delta : delta * ease;
      moving ||= Math.abs(delta) >= .003;
    }

    context.clearRect(0, 0, width, height);
    const tick = reducedMotion.matches ? 0 : time / 800;
    for (const mote of dust) {
      const shiftX = camera.yaw * 13;
      const shiftY = camera.pitch * 36;
      const x = ((mote.x * width + shiftX) % width + width) % width;
      const y = ((mote.y * height + shiftY) % height + height) % height;
      dot(x, y, mote.radius, '197,214,255', mote.alpha * (.82 + Math.sin(tick + mote.phase) * .18));
    }

    projection = points.map((point) => project(point)).sort((one, two) => one.depth - two.depth);
    for (const position of projection) {
      const { x, y, point, depth, perspective } = position;
      if (x < -25 || y < -25 || x > width + 25 || y > height + 25) continue;
      const active = point === selected || point === hovered;
      const twinkle = .86 + Math.sin(tick * 1.65 + point.phase) * .14;
      const radius = point.size * Math.sqrt(perspective) * (active ? 1.46 : 1);
      const glowSize = radius * (active || point.lead ? 6.2 : 3.8);
      const opacity = Math.min(1, (.83 + depth * .16) * twinkle);
      const glow = context.createRadialGradient(x, y, .1, x, y, glowSize);
      glow.addColorStop(0, 'rgba(' + point.color + ',.72)');
      glow.addColorStop(.24, 'rgba(' + point.color + ',.28)');
      glow.addColorStop(1, 'rgba(' + point.color + ',0)');
      context.fillStyle = glow;
      context.fillRect(x - glowSize, y - glowSize, glowSize * 2, glowSize * 2);
      dot(x, y, radius, point.color, opacity);
      dot(x, y, Math.max(.65, radius * .42), '255,249,234', .9);
      if (active || point.lead) drawRays(x, y, radius * 4, point.color);
    }

    placePin();
    if (moving || (!reducedMotion.matches && visible)) requestDraw();
  }

  function dot(x, y, radius, rgb, alpha) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = 'rgba(' + rgb + ',' + alpha + ')';
    context.fill();
  }

  function drawRays(x, y, radius, rgb) {
    context.beginPath();
    context.moveTo(x, y - radius);
    context.lineTo(x, y + radius);
    context.moveTo(x - radius, y);
    context.lineTo(x + radius, y);
    context.strokeStyle = 'rgba(' + rgb + ',.63)';
    context.lineWidth = .8;
    context.stroke();
  }

  function placePin() {
    const item = selected || lead;
    const position = projection.find((p) => p.point === item);
    const inView = position && position.x > 60 && position.x < width - 60
      && position.y > 65 && position.y < height - 38;
    pin.hidden = !inView;
    if (!inView) return;
    pin.style.left = position.x + 'px';
    pin.style.top = position.y + 'px';
    if (pin.textContent !== item.title) pin.textContent = item.title;
  }

  function choose(point, moveCamera) {
    const changed = selected && selected !== point;
    selected = point;
    preview.hidden = !point;
    if (point) {
      title.textContent = point.title;
      if (changed && moveCamera && !reducedMotion.matches) {
        title.getAnimations().forEach((animation) => animation.cancel());
        title.animate(
          [{ opacity: 0, transform: 'translateX(1rem)' }, { opacity: 1, transform: 'none' }],
          { duration: 210, easing: 'ease-out' },
        );
      }
      select('excerpt').textContent = point.preview;
      select('label').textContent = [point.lead ? '统领诗' : '', point.summary ? '导读' : '摘句']
        .filter(Boolean).join(' · ');
      read.href = point.url;
      select('status').textContent = '已选中 ' + point.title;
    } else {
      read.removeAttribute('href');
      select('status').textContent = '';
    }
    if (moveCamera && point) {
      pinnedToSelection = true;
      alignWithSelection(true);
    }
    requestDraw();
  }

  function alignWithSelection(turn = false) {
    if (!selected || !width) return;
    if (turn) {
      const position = project(selected);
      target.yaw = camera.yaw + clamp((position.x - width / 2) / width, -.5, .5) * .25;
      target.pitch = clamp(camera.pitch + (position.y - height * .51) / height * .18, -1.48, 1.48);
    }
    const position = project(selected, target);
    target.x = clamp((width / 2 - (position.x - target.x)) * .27, -width * .12, width * .12);
    target.y = clamp((height * .51 - (position.y - target.y)) * .25, -height * .12, height * .12);
  }

  function hitTest(event) {
    const rect = canvas.getBoundingClientRect();
    const reach = event.pointerType === 'touch' ? 24 : 17;
    let distance = reach;
    let match = null;
    for (const position of projection) {
      const current = Math.hypot(position.x - (event.clientX - rect.left), position.y - (event.clientY - rect.top));
      if (current > distance) continue;
      match = position.point;
      distance = current;
    }
    return match;
  }

  function pointerMeasure() {
    const [first, second] = pointers.values();
    if (!second) return { x: first.x, y: first.y, distance: 0 };
    return {
      x: (first.x + second.x) / 2, y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture = { ...pointerMeasure(), moved: Boolean(gesture || pointers.size > 1) };
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) {
      if (pointers.size || event.pointerType === 'touch') return;
      hovered = hitTest(event);
      canvas.style.cursor = hovered ? 'pointer' : '';
      requestDraw();
      return;
    }

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = pointerMeasure();
    const dx = next.x - gesture.x;
    const dy = next.y - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
    hovered = null;
    pinnedToSelection = false;
    if (pointers.size === 2 && gesture.distance > 0 && next.distance > 0) {
      target.zoom = clamp(target.zoom * next.distance / gesture.distance, .62, 3.2);
    } else {
      target.yaw += dx * .008;
      target.pitch = clamp(target.pitch + dy * .008, -1.48, 1.48);
    }
    gesture = { ...next, moved: true };
    requestDraw();
  });

  function finishGesture(event) {
    if (!pointers.has(event.pointerId)) return;
    const activate = event.type === 'pointerup' && pointers.size === 1 && !gesture.moved;
    pointers.delete(event.pointerId);
    gesture = pointers.size ? { ...pointerMeasure(), moved: true } : null;
    if (activate) {
      const point = hitTest(event);
      if (point) choose(point, true);
    }
  }

  canvas.addEventListener('pointerup', finishGesture);
  canvas.addEventListener('pointercancel', finishGesture);
  canvas.addEventListener('lostpointercapture', finishGesture);
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    requestDraw();
  });
  canvas.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    target.zoom = clamp(target.zoom * Math.exp(-delta * .0011), .62, 3.2);
    requestDraw();
  }, { passive: false });

  pin.addEventListener('click', () => {
    const item = selected || lead;
    if (item) {
      choose(item, true);
      read.focus({ preventScroll: true });
    }
  });
  function closePreview() {
    pinnedToSelection = false;
    choose(null, false);
    (lead ? pin : select('reset')).focus({ preventScroll: true });
    saveView();
  }

  select('close').addEventListener('click', closePreview);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selected) closePreview();
  });

  select('reset').addEventListener('click', () => {
    pinnedToSelection = false;
    Object.assign(target, home);
    choose(null, false);
    saveView();
  });

  function saveView() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ camera: target, id: selected?.id }));
    } catch {
      // The browser may disable session storage.
    }
  }

  function restoreView() {
    title.removeAttribute('data-transition-title');
    try {
      const state = JSON.parse(sessionStorage.getItem(storageKey));
      if (!state) return;
      for (const key of Object.keys(home)) {
        if (Number.isFinite(state.camera?.[key])) camera[key] = target[key] = state.camera[key];
      }
      choose(points.find((point) => point.id === state.id) || null, false);
    } catch {
      // An unavailable or older saved view can be ignored.
    }
  }

  window.addEventListener('pagehide', saveView);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restoreView();
      requestDraw();
    }
  });
  connectPoemTransition(title, (pathname) =>
    selected && new URL(selected.url, location.href).pathname === pathname);

  read.addEventListener('click', (event) => {
    saveView();
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
      || event.defaultPrevented || reducedMotion.matches || 'onpageswap' in window) return;
    event.preventDefault();
    if (document.querySelector('.sky-reading-curtain')) return;
    const curtain = document.createElement('div');
    curtain.className = 'sky-reading-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    const heading = document.createElement('span');
    heading.textContent = title.textContent;
    curtain.append(heading);
    document.body.setAttribute('data-reading-leaving', '');
    document.body.append(curtain);
    window.setTimeout(() => location.assign(read.href), 340);
  });
  field.closest('section').querySelectorAll('[data-sky-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        || event.defaultPrevented || reducedMotion.matches) return;
      event.preventDefault();
      saveView();
      document.body.setAttribute('data-sky-leaving', '');
      window.setTimeout(() => { location.assign(link.href); }, 180);
    });
  });
  window.addEventListener('pageshow', () => {
    document.body.removeAttribute('data-sky-leaving');
    document.body.removeAttribute('data-reading-leaving');
    document.querySelector('.sky-reading-curtain')?.remove();
  });
  reducedMotion.addEventListener('change', requestDraw);

  document.body.classList.add('sky-enhanced');
  field.hidden = false;
  field.parentElement.querySelector('.sky-directory').open = false;
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (pinnedToSelection) alignWithSelection();
  });
  resizeObserver.observe(canvas);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestDraw();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      priorTime = 0;
    }
  });
  visibilityObserver.observe(canvas);
  restoreView();
  resize();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeRandom(seedText) {
  let seed = 2166136261;
  for (const character of seedText) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
