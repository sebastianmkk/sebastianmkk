<template>
    <div class="neural-layer" aria-hidden="true">
        <canvas ref="canvasEl" class="neural-canvas"></canvas>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { NeuralEngine } from '@/services/neural-engine';
import { bus, on, emit } from '@/services/bus';

defineOptions({
    name: 'NeuralField'
});

const props = defineProps({
    routeName: { type: String, default: '' },
    viewport: { type: Object, default: null }
});

const canvasEl = ref(null);

let engine = null;
let booted = false;
let nameReady = false;
let bootedUnsub = null;
let pointerX = 0;
let pointerY = 0;
let rafSync = 0;
let resizeTimer = 0;
let sampleSeq = 0;

const ACCENT_HOME = [0.41, 0.16, 0.91];
const ACCENT_CONSOLE = [0.24, 0.72, 0.47];
const ACCENT_404 = [0.92, 0.02, 0.06];

function routeAccent() {
    if (props.routeName === 'strsx-console') return ACCENT_CONSOLE;
    if (props.routeName === '404') return ACCENT_404;
    return ACCENT_HOME;
}

function syncTargets() {
    if (!engine) return;
    const isHome = props.routeName === 'strsx';
    let absorb = 1;
    if (isHome) {
        const h = window.innerHeight || 1;
        const y = window.pageYOffset || window.scrollY || 0;
        absorb = Math.max(0, Math.min(1, (y - 60) / (h * 0.5)));
        if (!nameReady || !booted) absorb = 1;
    }
    engine.setPreset({ accent: routeAccent(), absorb: absorb });
    engine.setPointer(pointerX, pointerY);
}

function scheduleSync() {
    if (rafSync) return;
    rafSync = window.requestAnimationFrame(() => {
        rafSync = 0;
        syncTargets();
    });
}

function activateName() {
    if (!nameReady || !booted || props.routeName !== 'strsx') return;
    if (bus.state.nameActive) return;
    bus.state.nameActive = true;
    emit('name:active');
}

function handleBootDone() {
    booted = true;
    activateName();
    scheduleSync();
}

function handlePointer(e) {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    pointerX = (e.clientX / w) * 2 - 1;
    pointerY = 1 - (e.clientY / h) * 2;
}

function handleScroll() {
    scheduleSync();
}

function handleVisibility() {
    if (!engine) return;
    if (document.hidden) {
        engine.stop();
    } else {
        engine.start();
    }
}

function handleResize() {
    if (!engine) return;
    engine.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    scheduleSync();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
        if (props.routeName === 'strsx') refreshTitle();
    }, 200);
}

function failTitle() {
    nameReady = false;
    bus.state.nameActive = false;
    emit('name:inactive');
    if (engine) engine.setTitlePoints(null);
    scheduleSync();
}

// Rasterises the title text once, returning normalised ink coordinates.
function rasteriseText(text) {
    const fontStack = '"Maven Pro", "Arial", sans-serif';
    const fontPx = 140;
    const probe = document.createElement('canvas').getContext('2d');
    if (!probe) return null;
    probe.font = '700 ' + fontPx + 'px ' + fontStack;
    const metrics = probe.measureText(text);
    const ascent = metrics.actualBoundingBoxAscent || fontPx * 0.72;
    const descent = metrics.actualBoundingBoxDescent || fontPx * 0.2;
    const w = Math.ceil(Math.max(metrics.width, 10)) + 48;
    const h = Math.ceil(ascent + descent) + 48;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return null;
    ctx.font = '700 ' + fontPx + 'px ' + fontStack;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, 24, 24 + ascent);

    const img = ctx.getImageData(0, 0, w, h).data;
    let minX = w;
    let maxX = -1;
    let minY = h;
    let maxY = -1;
    const xs = [];

    for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
            if (img[(y * w + x) * 4 + 3] > 120) {
                xs.push(x, y);
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    if (xs.length < 40 || maxX <= minX || maxY <= minY) return null;

    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const total = Math.floor(xs.length / 2);
    let stride = Math.max(1, Math.ceil(total / 6200));
    // Pick a random offset so the same glyphs do not bias toward top-left pixels.
    const offset = Math.floor(Math.random() * stride);
    const points = [];
    for (let i = offset; i < total; i += stride) {
        const px = xs[i * 2];
        const py = xs[i * 2 + 1];
        points.push((px - minX) / spanX, (py - minY) / spanY);
        stride = Math.max(1, Math.ceil(total / 6200));
    }

    return {
        points: points,
        aspect: spanY / spanX,
    };
}

function buildClipPoints(spanEl) {
    const text = (spanEl.textContent || '').trim();
    if (!text) return null;
    const ink = rasteriseText(text);
    if (!ink || !ink.points.length) return null;

    const range = document.createRange();
    range.selectNodeContents(spanEl);
    const rects = range.getClientRects();
    const rect = rects.length ? rects[0] : spanEl.getBoundingClientRect();
    if (!rect || rect.width < 140 || rect.height < 16) return null;

    const boxW = rect.width;
    const boxH = boxW * ink.aspect;

    // The hero title animates in with translateY(30px); measure the layout box,
    // not the transitioned one, or the particle name lands 30px too low.
    let tx = 0;
    let ty = 0;
    const titleEl = spanEl.closest ? spanEl.closest('.title') : null;
    if (titleEl) {
        const cs = window.getComputedStyle(titleEl);
        if (cs.transform && cs.transform !== 'none') {
            const m2 = cs.transform.match(/matrix\(([^)]+)\)/);
            if (m2) {
                const parts = m2[1].split(',');
                if (parts.length === 6) {
                    tx = parseFloat(parts[4]) || 0;
                    ty = parseFloat(parts[5]) || 0;
                }
            } else {
                const m3 = cs.transform.match(/matrix3d\(([^)]+)\)/);
                if (m3) {
                    const parts3 = m3[1].split(',');
                    if (parts3.length === 16) {
                        tx = parseFloat(parts3[12]) || 0;
                        ty = parseFloat(parts3[13]) || 0;
                    }
                }
            }
        }
    }

    const boxLeft = rect.left - tx;
    const boxTop = rect.top - ty + (rect.height - boxH) / 2;
    const W = window.innerWidth || 1;
    const H = window.innerHeight || 1;

    const out = new Float32Array(ink.points.length);
    for (let i = 0; i < ink.points.length; i += 2) {
        const px = boxLeft + ink.points[i] * boxW;
        const py = boxTop + ink.points[i + 1] * boxH;
        out[i] = (px / W) * 2 - 1;
        out[i + 1] = 1 - (py / H) * 2;
    }
    return out;
}

async function refreshTitle() {
    if (!engine || props.routeName !== 'strsx') return;
    const seq = ++sampleSeq;
    await nextTick();
    if (document.fonts && document.fonts.load) {
        try {
            await document.fonts.load('700 64px "Maven Pro"');
        } catch (e) {
            // fall through with whatever face is available
        }
    }
    if (document.fonts && document.fonts.ready) {
        try {
            await document.fonts.ready;
        } catch (e) {
            // ignore
        }
    }
    if (seq !== sampleSeq || props.routeName !== 'strsx' || !engine) return;

    const span = document.querySelector('#intro .iuri');
    if (!span) {
        failTitle();
        return;
    }
    let points = null;
    try {
        points = buildClipPoints(span);
    } catch (e) {
        points = null;
    }
    if (seq !== sampleSeq) return;

    if (!points || points.length < 200) {
        failTitle();
        return;
    }

    nameReady = true;
    engine.setTitlePoints(points);
    activateName();
    scheduleSync();
}

watch(() => props.routeName, () => {
    if (!engine) return;
    if (props.routeName === 'strsx') {
        window.setTimeout(() => {
            scheduleSync();
            refreshTitle();
        }, 80);
    } else {
        nameReady = false;
        bus.state.nameActive = false;
        emit('name:inactive');
        scheduleSync();
    }
});

onMounted(() => {
    const canvas = canvasEl.value;
    if (!canvas) return;

    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    try {
        engine = new NeuralEngine(canvas, { reduced });
    } catch (e) {
        engine = null;
        bus.state.webgl = false;
        return;
    }
    bus.state.webgl = true;
    booted = !!bus.state.booted;

    engine.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    syncTargets();
    engine.start();
    window.__neural = engine;

    window.addEventListener('pointermove', handlePointer, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    bootedUnsub = on('boot:done', handleBootDone);

    if (bus.state.booted) handleBootDone();
    if (props.routeName === 'strsx') refreshTitle();
});

onBeforeUnmount(() => {
    if (rafSync) window.cancelAnimationFrame(rafSync);
    window.clearTimeout(resizeTimer);
    window.removeEventListener('pointermove', handlePointer);
    window.removeEventListener('scroll', handleScroll);
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibility);
    if (bootedUnsub) bootedUnsub();
    if (window.__neural === engine) window.__neural = null;
    if (engine) {
        engine.destroy();
        engine = null;
    }
    bus.state.nameActive = false;
});
</script>

<style scoped>
.neural-layer {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    overflow: hidden;
}

.neural-canvas {
    display: block;
    width: 100%;
    height: 100%;
}

@media print {
    .neural-layer {
        display: none !important;
    }
}
</style>
