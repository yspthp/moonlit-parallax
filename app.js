const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const params = new URLSearchParams(window.location.search);
const isScreenshotMode = params.get('screenshot') === '1';
const queryP = params.has('p') ? clamp(parseFloat(params.get('p')) || 0, 0, 1) : null;
const prefersReducedQuery = params.get('reducedMotion') === '1';
const prefersReducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const reducedMotion = prefersReducedQuery || prefersReducedMedia;
const isFinePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion && !isScreenshotMode;

const loaderEl = document.getElementById('stage-loader');
const skyEl = document.getElementById('layer-sky');
const lakeEl = document.getElementById('layer-lake');
const coverTitleLayerEl = document.getElementById('cover-title-layer');
const subjectEl = document.getElementById('layer-subject');
const nearEl = document.getElementById('layer-near');
const coverSubtitleBlockEl = document.getElementById('cover-subtitle-block');
const closingCopyBlockEl = document.getElementById('closing-copy-block');
const cornerHeaderEl = document.getElementById('corner-header');
const wordmarkBtn = document.getElementById('wordmark-btn');
const backToTopBtn = document.getElementById('back-to-top-btn');
const aboutBtn = document.getElementById('about-btn');
const aboutDialog = document.getElementById('about-dialog');
const closeDialogBtn = document.getElementById('close-dialog-btn');

const layerImages = [skyEl, lakeEl, subjectEl, nearEl];

function getScrollProgress() {
  if (queryP !== null) return queryP;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return clamp(window.scrollY / maxScroll, 0, 1);
}

let targetP = getScrollProgress();
let currentP = targetP;
let targetPx = 0;
let targetPy = 0;
let currentPx = 0;
let currentPy = 0;
let rafId = 0;

function applyLayerTransform(el, scale, txPct, tyPct, pxPx, pyPx) {
  el.style.transform = `translate3d(calc(${txPct.toFixed(3)}% + ${pxPx.toFixed(2)}px), calc(${tyPct.toFixed(3)}% + ${pyPx.toFixed(2)}px), 0) scale(${scale.toFixed(4)})`;
}

function render(p, px, py) {
  const m = reducedMotion ? 0.25 : 1;
  const pMotion = p * m;

  // 1. z-sky (furthest / slowest)
  const skyScale = lerp(1.05, 1.10, pMotion);
  const skyTx = lerp(0, 0.7, pMotion);
  const skyTy = lerp(0, 0.5, pMotion);
  applyLayerTransform(skyEl, skyScale, skyTx, skyTy, px * 6, py * 3.5);

  // 2. z-lake (mid-far mountain & water)
  const lakeScale = lerp(1.07, 1.16, pMotion);
  const lakeTx = lerp(0, -1.0, pMotion);
  const lakeTy = lerp(0.9, 2.3, pMotion);
  applyLayerTransform(lakeEl, lakeScale, lakeTx, lakeTy, px * 13, py * 6.5);

  // 3. Z-sandwiched cover title (between z-lake and z-subject)
  const titleScale = lerp(1.0, 1.07, pMotion);
  const titleTx = lerp(0, -2.1, pMotion);
  const titleTy = lerp(0, -1.6, pMotion);
  const titleOpacity = 1 - smoothstep(0.28, 0.42, p);
  coverTitleLayerEl.style.transform = `translate3d(calc(${titleTx.toFixed(3)}% + ${(px * 18).toFixed(2)}px), calc(${titleTy.toFixed(3)}% + ${(py * 8).toFixed(2)}px), 0) scale(${titleScale.toFixed(4)})`;
  coverTitleLayerEl.style.opacity = titleOpacity.toFixed(3);
  coverTitleLayerEl.style.visibility = titleOpacity <= 0.01 ? 'hidden' : 'visible';

  // 4. z-subject (dancer & rock slab; clamped downward so rock never lifts off bottom edge)
  const subjScale = lerp(1.07, 1.22, pMotion);
  const subjTx = lerp(0, -2.4, pMotion);
  const subjTy = lerp(1.8, 4.7, pMotion);
  const subjPy = Math.max(-4, py * 9);
  applyLayerTransform(subjectEl, subjScale, subjTx, subjTy, px * 23, subjPy);

  // 5. z-near (foreground reeds: fastest opposing parallax + subtle foreground bokeh)
  // Keep downward shift >= 5.8% so the angled reed bottom edge never floats into view.
  const nearScale = lerp(1.15, 1.32, pMotion);
  const nearTx = lerp(0, -3.4, pMotion);
  const nearTy = lerp(6.0, 11.4, pMotion);
  const nearPy = Math.max(-3, py * -6);
  applyLayerTransform(nearEl, nearScale, nearTx, nearTy, px * -32, nearPy);
  if (reducedMotion) {
    nearEl.style.filter = 'none';
  } else {
    const blurPx = lerp(1.4, 3.8, p);
    nearEl.style.filter = blurPx < 0.08 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
  }

  // Cover subtitle fade-out
  const subOpacity = 1 - smoothstep(0.28, 0.42, p);
  coverSubtitleBlockEl.style.opacity = subOpacity.toFixed(3);
  coverSubtitleBlockEl.style.visibility = subOpacity <= 0.01 ? 'hidden' : 'visible';
  coverSubtitleBlockEl.style.transform = `translate3d(0, ${(-p * 18 * m).toFixed(2)}px, 0)`;

  // Closing left-pocket beat fade-in
  const closeOpacity = smoothstep(0.48, 0.66, p);
  closingCopyBlockEl.style.opacity = closeOpacity.toFixed(3);
  closingCopyBlockEl.style.visibility = closeOpacity <= 0.01 ? 'hidden' : 'visible';
  closingCopyBlockEl.setAttribute('aria-hidden', closeOpacity <= 0.01 ? 'true' : 'false');
  closingCopyBlockEl.style.transform = `translate3d(0, ${((1 - closeOpacity) * 16 * m).toFixed(2)}px, 0)`;

  // Corner header strictly hidden at p = 0, revealed cleanly on scroll
  const headerOpacity = smoothstep(0.08, 0.16, p);
  cornerHeaderEl.style.opacity = headerOpacity.toFixed(3);
  if (headerOpacity <= 0.02) {
    cornerHeaderEl.style.visibility = 'hidden';
    cornerHeaderEl.classList.remove('is-visible');
    cornerHeaderEl.setAttribute('inert', '');
  } else {
    cornerHeaderEl.style.visibility = 'visible';
    cornerHeaderEl.classList.add('is-visible');
    cornerHeaderEl.removeAttribute('inert');
  }
}

function tick() {
  rafId = 0;
  const pDiff = targetP - currentP;
  const xDiff = targetPx - currentPx;
  const yDiff = targetPy - currentPy;

  if (reducedMotion || isScreenshotMode) {
    currentP = targetP;
    currentPx = 0;
    currentPy = 0;
  } else {
    currentP += pDiff * 0.14;
    currentPx += xDiff * 0.10;
    currentPy += yDiff * 0.10;
  }

  render(currentP, currentPx, currentPy);

  if (
    !reducedMotion &&
    !isScreenshotMode &&
    (Math.abs(targetP - currentP) > 0.0004 ||
      Math.abs(targetPx - currentPx) > 0.001 ||
      Math.abs(targetPy - currentPy) > 0.001)
  ) {
    rafId = requestAnimationFrame(tick);
  }
}

function scheduleRender() {
  if (!rafId) {
    rafId = requestAnimationFrame(tick);
  }
}

if (queryP === null && !isScreenshotMode) {
  window.addEventListener(
    'scroll',
    () => {
      targetP = getScrollProgress();
      scheduleRender();
    },
    { passive: true }
  );
}

if (isFinePointer) {
  window.addEventListener(
    'pointermove',
    (e) => {
      targetPx = clamp((e.clientX / window.innerWidth - 0.5) * 2, -1, 1);
      targetPy = clamp((e.clientY / window.innerHeight - 0.5) * 2, -1, 1);
      scheduleRender();
    },
    { passive: true }
  );
  window.addEventListener('pointerleave', () => {
    targetPx = 0;
    targetPy = 0;
    scheduleRender();
  });
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}

wordmarkBtn.addEventListener('click', scrollToTop);
backToTopBtn.addEventListener('click', scrollToTop);

aboutBtn.addEventListener('click', () => {
  if (!aboutDialog.open) aboutDialog.showModal();
});
closeDialogBtn.addEventListener('click', () => aboutDialog.close());
aboutDialog.addEventListener('click', (e) => {
  if (e.target === aboutDialog) aboutDialog.close();
});

function waitForImage(img, timeoutMs = 12000) {
  if (img.complete && img.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(cleanup, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      img.removeEventListener('load', cleanup);
      img.removeEventListener('error', cleanup);
      resolve();
    }
    img.addEventListener('load', cleanup, { once: true });
    img.addEventListener('error', cleanup, { once: true });
  });
}

async function boot() {
  if (isScreenshotMode && loaderEl) {
    loaderEl.style.display = 'none';
  }

  render(targetP, 0, 0);

  await Promise.all([
    ...layerImages.map((img) => waitForImage(img)),
    document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
  ]);

  if (!isScreenshotMode && loaderEl) {
    loaderEl.classList.add('is-ready');
  }

  render(targetP, 0, 0);

  if (isScreenshotMode) {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.body.id = 'screenshot-ready';
  }
}

boot();
