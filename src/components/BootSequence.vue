<template>
    <div class="boot" :class="{ 'is-leaving': leaving }" @click="skip">
        <div class="boot-frame">
            <div class="boot-top">
                <span class="boot-brand">STR<span>/</span>SX <em>// neural interface</em></span>
                <span class="boot-meta">secure boot · v2.6</span>
            </div>

            <div class="boot-center">
                <svg class="boot-ring" viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="50" />
                    <circle class="boot-ring-dash" cx="60" cy="60" r="40" />
                </svg>
                <div class="boot-mark">STR<span>/</span>SX</div>
            </div>

            <div class="boot-log" aria-hidden="true">
                <div
                    v-for="(line, index) in lines"
                    :key="index"
                    class="boot-line"
                    :class="[line.tone, { 'is-shown': line.shown }]"
                >
                    <span class="boot-chev">›</span>
                    <span class="boot-line-text">{{ line.text }}</span>
                    <span class="boot-line-status">{{ line.status }}</span>
                </div>
            </div>

            <div class="boot-bar"><i :style="{ width: pct + '%' }"></i></div>

            <div class="boot-foot">
                <span class="boot-pct">{{ pct }}%</span>
                <span class="boot-skip">press any key / click to skip</span>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
import { bus, emit } from '@/services/bus';

defineOptions({
    name: 'BootSequence'
});

const emitFinished = defineEmits(['finished']);

const BOOT_KEY = 'strsx:neural-booted';
const leaving = ref(false);
const pct = ref(0);

const lines = reactive([
    { text: 'bringing neural interface online', status: '[ ok ]', tone: 'ok', shown: false },
    { text: 'mounting ascii ocean layer', status: '[ ok ]', tone: 'ok', shown: false },
    { text: 'initialising webgl2 latent field', status: '[ ok ]', tone: 'ok', shown: false },
    { text: 'calibrating attention vectors', status: '[ 24/24 ]', tone: 'ok', shown: false },
    { text: 'contacting agent seb', status: '[ link ]', tone: 'ok', shown: false },
    { text: 'neural core online', status: '[ live ]', tone: 'hot', shown: false }
]);

const thresholds = [5, 20, 36, 51, 66, 85];

let raf = 0;
let startedAt = 0;
let finished = false;
let timer = 0;

const DURATION = 1900;

const cleanup = () => {
    if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
    }
    window.removeEventListener('keydown', onKey, true);
    document.body.classList.remove('is-booting');
};

const finish = (immediate) => {
    if (finished) return;
    finished = true;
    if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
    }
    if (immediate) {
        pct.value = 100;
        for (let i = 0; i < lines.length; i++) lines[i].shown = true;
    }
    leaving.value = true;
    timer = window.setTimeout(() => {
        cleanup();
        try {
            window.sessionStorage.setItem(BOOT_KEY, '1');
        } catch (e) {
            // storage can be unavailable in private modes
        }
        bus.state.booted = true;
        emit('boot:done');
        emitFinished('finished');
    }, 500);
};

const skip = () => finish(true);

const onKey = () => finish(true);

const tick = (now) => {
    if (finished) return;
    const t = Math.min(1, (now - startedAt) / DURATION);
    pct.value = Math.min(100, Math.round((1 - Math.pow(1 - t, 1.5)) * 100));
    for (let i = 0; i < thresholds.length; i++) {
        if (pct.value >= thresholds[i]) lines[i].shown = true;
    }
    if (t >= 1) {
        for (let i = 0; i < lines.length; i++) lines[i].shown = true;
        pct.value = 100;
        timer = window.setTimeout(() => finish(false), 320);
        return;
    }
    raf = window.requestAnimationFrame(tick);
};

onMounted(() => {
    if (bus.state.webgl === false) {
        lines[2].status = '[ css ]';
        lines[2].tone = 'warn';
        lines[3].status = '[ 00/24 ]';
    }
    document.body.classList.add('is-booting');
    window.addEventListener('keydown', onKey, true);
    startedAt = performance.now();
    raf = window.requestAnimationFrame(tick);
});

onBeforeUnmount(() => {
    if (timer) window.clearTimeout(timer);
    cleanup();
    if (!finished) {
        finished = true;
        try {
            window.sessionStorage.setItem(BOOT_KEY, '1');
        } catch (e) {
            // ignore
        }
        bus.state.booted = true;
        emit('boot:done');
    }
});
</script>

<style lang="scss" scoped>
.boot {
    position: fixed;
    inset: 0;
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    background:
        radial-gradient(circle at 50% 42%, rgba(104, 42, 233, 0.22) 0%, rgba(8, 6, 16, 0.97) 46%, #050409 100%),
        #050409;
    color: #d9d3ec;
    cursor: pointer;
    overflow: hidden;
    opacity: 1;
    transition: opacity 0.5s ease, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1.4px);
        background-size: 26px 26px;
        opacity: 0.35;
        mask-image: radial-gradient(circle at 50% 45%, #000 15%, transparent 72%);
        pointer-events: none;
    }

    &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        top: -40%;
        height: 40%;
        background: linear-gradient(to bottom, transparent, rgba(104, 42, 233, 0.16), transparent);
        animation: bootScan 2.4s linear infinite;
        pointer-events: none;
    }

    &.is-leaving {
        opacity: 0;
        transform: scale(1.035);
    }
}

.boot-frame {
    position: relative;
    width: min(660px, 88vw);
    font-family: 'Roboto Mono', 'Consolas', monospace;
}

.boot-top,
.boot-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.64rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #7d7796;
}

.boot-brand span {
    color: var(--purple);
}

.boot-brand em {
    font-style: normal;
    color: #5a5473;
}

.boot-meta {
    color: #453f5c;
}

.boot-center {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 34vh;
    min-height: 190px;
    margin: 1.4rem 0 0.5rem;
}

.boot-ring {
    position: absolute;
    width: min(210px, 58vw);
    height: min(210px, 58vw);
    animation: bootSpin 9s linear infinite;
    opacity: 0.75;

    circle {
        fill: none;
        stroke: rgba(104, 42, 233, 0.45);
        stroke-width: 1;
        stroke-dasharray: 4 9;
    }

    .boot-ring-dash {
        stroke: rgba(230, 0, 0, 0.5);
        stroke-dasharray: 30 46;
        stroke-width: 1.4;
        transform-origin: 60px 60px;
        animation: bootSpinReverse 6s linear infinite;
    }
}

.boot-mark {
    position: relative;
    font-family: 'Maven Pro', sans-serif;
    font-weight: 800;
    font-size: clamp(3rem, 8.6vw, 5.4rem);
    letter-spacing: -0.05em;
    color: #f4efff;
    text-shadow: 0 0 32px rgba(104, 42, 233, 0.65);
    animation: bootGlitch 4.4s infinite steps(1);

    span {
        color: var(--purple);
    }
}

.boot-log {
    margin: 0.5rem auto 1.1rem;
    max-width: 480px;
    min-height: 8.5rem;
    font-size: 0.76rem;
    line-height: 1.75;
}

.boot-line {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    color: #9891b5;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 0.28s ease, transform 0.28s ease;

    &.is-shown {
        opacity: 1;
        transform: none;
    }

    &.hot {
        color: #f4efff;
    }

    &.warn .boot-line-status {
        color: var(--yellow);
    }
}

.boot-chev {
    color: var(--purple);
    font-weight: 700;
}

.boot-line-text {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.boot-line-status {
    color: #3cb878;
    letter-spacing: 0.08em;
    font-size: 0.68rem;
}

.boot-bar {
    height: 2px;
    width: 100%;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;

    i {
        display: block;
        height: 100%;
        width: 0;
        background: linear-gradient(90deg, #682AE9, #e60000);
        box-shadow: 0 0 18px rgba(104, 42, 233, 0.8);
        transition: width 0.12s linear;
    }
}

.boot-foot {
    margin-top: 0.65rem;
}

.boot-pct {
    color: #bab3d4;
    font-variant-numeric: tabular-nums;
}

.boot-skip {
    color: #5a5473;
    animation: bootBlink 1.6s infinite;
}

@keyframes bootSpin {
    to { transform: rotate(360deg); }
}

@keyframes bootSpinReverse {
    to { transform: rotate(-360deg); }
}

@keyframes bootScan {
    to { top: 110%; }
}

@keyframes bootBlink {
    0%, 55% { opacity: 0.9; }
    56%, 100% { opacity: 0.35; }
}

@keyframes bootGlitch {
    0%, 92%, 100% { transform: none; text-shadow: 0 0 32px rgba(104, 42, 233, 0.65); }
    93% { transform: translate(1px, -1px); text-shadow: 3px 0 rgba(230, 0, 0, 0.7), -3px 0 rgba(104, 42, 233, 0.9); }
    94% { transform: translate(-1px, 1px); text-shadow: -3px 0 rgba(230, 0, 0, 0.7), 3px 0 rgba(104, 42, 233, 0.9); }
    95% { transform: none; }
}

@media (prefers-reduced-motion: reduce) {
    .boot::after,
    .boot-ring,
    .boot-ring-dash,
    .boot-mark,
    .boot-skip {
        animation: none;
    }
}
</style>
