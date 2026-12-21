<template>
    <div class="hud-root">
        <div class="hud-beam" aria-hidden="true"><i :style="{ transform: 'scaleX(' + progress / 100 + ')' }"></i></div>

        <aside class="hud-panel" aria-label="Neural field status">
        <div class="hud-status">
            <span class="hud-dot" :class="{ off: !webglOk }"></span>
            <span class="hud-name">NEURAL LINK</span>
            <span class="hud-dim">//</span>
            <span class="hud-state" :class="{ off: !webglOk }">{{ stateText }}</span>
        </div>
        <div class="hud-meta">
            <span class="hud-section">{{ sectionLabel }}</span>
            <span class="hud-sep">·</span>
            <span class="hud-pct">{{ progress }}%</span>
        </div>
        <div class="hud-actions">
            <button
                type="button"
                class="hud-btn"
                :class="{ on: soundOn }"
                :aria-pressed="soundOn"
                @click="toggleSound"
            >
                {{ soundOn ? '♪ snd on' : '♪ snd off' }}
            </button>
        </div>
        </aside>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { bus } from '@/services/bus';
import { audio } from '@/services/audio';

defineOptions({
    name: 'SystemHud'
});

const props = defineProps({
    routeName: { type: String, default: '' }
});

const webglOk = ref(bus.state.webgl !== false);
const soundOn = ref(audio.enabled);
const stateText = computed(() => {
    if (!webglOk.value) return 'FALLBACK';
    return props.routeName === '404' ? 'RECONNECTING' : 'ONLINE';
});
const progress = ref(0);
const sectionLabel = ref('INTRO');

const SECTION_LABELS = {
    intro: 'INTRO',
    skills: 'SKILLS',
    experience: 'EXPERIENCE',
    certifications: 'AWARDS',
    thanks: 'OUTRO'
};

let raf = 0;
let poll = 0;

const refresh = () => {
    raf = 0;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, (doc.scrollHeight || 0) - (window.innerHeight || 0));
    const y = window.pageYOffset || doc.scrollTop || 0;
    progress.value = Math.max(0, Math.min(100, Math.round((y / maxScroll) * 100)));

    if (props.routeName !== 'strsx') {
        if (props.routeName === 'strsx-console') sectionLabel.value = 'CONSOLE';
        else if (props.routeName === '404') sectionLabel.value = 'SIGNAL LOST';
        else sectionLabel.value = 'NEURAL';
        return;
    }

    const ids = ['intro', 'skills', 'experience', 'certifications', 'thanks'];
    const mid = (window.innerHeight || 0) * 0.42;
    let label = 'INTRO';
    for (let i = 0; i < ids.length; i++) {
        const el = document.getElementById(ids[i]);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom > mid) {
            label = SECTION_LABELS[ids[i]] || ids[i].toUpperCase();
            break;
        }
    }
    sectionLabel.value = label;
};

const scheduleRefresh = () => {
    if (raf) return;
    raf = window.requestAnimationFrame(refresh);
};

const toggleSound = () => {
    soundOn.value = audio.toggle();
    bus.state.sound = soundOn.value;
    if (soundOn.value) audio.blip(760, 0.09);
};

watch(() => props.routeName, () => {
    scheduleRefresh();
});

onMounted(() => {
    refresh();
    window.addEventListener('scroll', scheduleRefresh, { passive: true });
    window.addEventListener('resize', scheduleRefresh);
    poll = window.setInterval(refresh, 700);
});

onBeforeUnmount(() => {
    if (raf) window.cancelAnimationFrame(raf);
    window.clearInterval(poll);
    window.removeEventListener('scroll', scheduleRefresh);
    window.removeEventListener('resize', scheduleRefresh);
});
</script>

<style lang="scss" scoped>
.hud-beam {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 2px;
    z-index: 320;
    background: rgba(255, 255, 255, 0.035);
    pointer-events: none;

    i {
        display: block;
        width: 100%;
        height: 100%;
        transform-origin: left center;
        transform: scaleX(0);
        background: linear-gradient(90deg, #682AE9, #e60000);
        box-shadow: 0 0 16px rgba(104, 42, 233, 0.85);
        transition: transform 0.12s linear;
    }
}

.hud-panel {
    position: fixed;
    left: 1.4rem;
    bottom: 1.25rem;
    z-index: 150;
    padding: 9px 12px 9px 13px;
    border-radius: 10px;
    border: 1px solid rgba(104, 42, 233, 0.22);
    border-left-color: rgba(104, 42, 233, 0.6);
    background: rgba(8, 6, 16, 0.5);
    backdrop-filter: blur(10px) saturate(120%);
    font-family: 'Roboto Mono', 'Consolas', monospace;
    font-size: 0.64rem;
    letter-spacing: 0.16em;
    line-height: 1.7;
    color: #aca4c9;
    user-select: none;
    opacity: 0.96;
}

.hud-status {
    display: flex;
    align-items: center;
    gap: 6px;
}

.hud-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #3cb878;
    box-shadow: 0 0 8px rgba(60, 184, 120, 0.9);
    animation: hudPulse 2.4s ease-in-out infinite;

    &.off {
        background: #e6e600;
        box-shadow: 0 0 8px rgba(230, 230, 0, 0.8);
    }
}

.hud-name {
    color: #cfc6e8;
}

.hud-dim {
    color: #4d4663;
}

.hud-state {
    color: #3cb878;

    &.off {
        color: #e6e600;
    }
}

.hud-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #9189ae;
}

.hud-section {
    color: #b9acd9;
}

.hud-sep {
    color: #4d4663;
}

.hud-pct {
    font-variant-numeric: tabular-nums;
}

.hud-actions {
    display: flex;
    gap: 6px;
    margin-top: 4px;
    pointer-events: auto;
}

.hud-btn {
    font-family: inherit;
    font-size: 0.6rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #b3a6d6;
    background: rgba(104, 42, 233, 0.1);
    border: 1px solid rgba(104, 42, 233, 0.28);
    border-radius: 6px;
    padding: 3px 8px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
        color: #fff;
        border-color: rgba(150, 100, 255, 0.7);
        background: rgba(104, 42, 233, 0.26);
    }

    &.on {
        color: #e9ddff;
        border-color: rgba(150, 100, 255, 0.75);
        box-shadow: 0 0 14px rgba(104, 42, 233, 0.35);
    }
}

@keyframes hudPulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
}

@media screen and (max-width: 768px) {
    .hud-panel {
        left: 0.8rem;
        bottom: 3.6rem;
        font-size: 0.54rem;
        padding: 7px 9px;
    }

    .hud-actions {
        margin-top: 3px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .hud-dot {
        animation: none;
    }
}

@media print {
    .hud-panel,
    .hud-beam {
        display: none !important;
    }
}
</style>
