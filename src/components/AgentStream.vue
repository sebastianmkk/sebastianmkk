<template>
    <div class="agent-stream" aria-label="AI agents typing">
        <div class="agent-row" v-for="(agent, index) in agents" :key="index">
            <span class="agent-dot" aria-hidden="true"></span>
            <span class="agent-text">{{ agent.text }}</span>
            <span class="agent-cursor" :class="{ 'is-on': agent.typing }" aria-hidden="true">▍</span>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { bus, on } from '@/services/bus';

defineOptions({
    name: 'AgentStream'
});

const SOURCES = [
    {
        lines: [
            'AI/LLM security research & ops',
            'prompt-injection guardrails · RAG red teaming'
        ]
    },
    {
        lines: [
            'AI-driven security orchestration',
            'LLM auto-triaging · PoC sandboxing'
        ]
    },
    {
        lines: [
            'red teaming & EDR evasion',
            'custom C2 channels · payload obfuscation'
        ]
    },
    {
        lines: [
            'security automation & SIEM',
            'detection engineering · tooling'
        ]
    }
];

const agents = ref(SOURCES.map(function () {
    return { text: '', typing: false };
}));

const timers = [];
let dead = false;
let started = false;
let offBoot = null;
let bootTimer = 0;

const prefersReduced = function () {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};

const runAgent = function (idx) {
    const src = SOURCES[idx];
    const target = agents.value[idx];
    let lineIdx = 0;

    const nextLine = function () {
        if (dead) return;
        const line = src.lines[lineIdx % src.lines.length];
        let i = 0;
        target.text = '';
        target.typing = true;

        const step = function () {
            if (dead) return;
            i += 1;
            target.text = line.slice(0, i);
            if (i < line.length) {
                timers[idx] = window.setTimeout(step, 26 + Math.random() * 34);
            } else {
                target.typing = false;
                lineIdx += 1;
                timers[idx] = window.setTimeout(nextLine, 1900 + Math.random() * 900);
            }
        };
        timers[idx] = window.setTimeout(step, 40);
    };

    timers[idx] = window.setTimeout(nextLine, 220 + idx * 170);
};

const startAll = function () {
    if (dead || started) return;
    started = true;
    window.clearTimeout(bootTimer);
    bootTimer = 0;
    if (offBoot) {
        offBoot();
        offBoot = null;
    }
    SOURCES.forEach(function (src, idx) {
        runAgent(idx);
    });
};

onMounted(function () {
    if (prefersReduced()) {
        agents.value.forEach(function (agent, idx) {
            agent.text = SOURCES[idx].lines[0];
            agent.typing = false;
        });
        return;
    }
    if (bus.state.booted) {
        startAll();
        return;
    }
    offBoot = on('boot:done', startAll);
    bootTimer = window.setTimeout(startAll, 4500);
});

onBeforeUnmount(function () {
    dead = true;
    window.clearTimeout(bootTimer);
    if (offBoot) offBoot();
    for (let i = 0; i < timers.length; i++) {
        window.clearTimeout(timers[i]);
    }
});
</script>

<style scoped>
.agent-stream {
    margin-top: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-family: 'Roboto Mono', 'Consolas', 'Courier New', monospace;
    font-size: 0.8rem;
    line-height: 1.5;
    letter-spacing: 0.01em;
    color: #9c95bc;
}

.agent-row {
    display: flex;
    align-items: center;
    gap: 9px;
    white-space: nowrap;
    min-height: 1.2rem;
}

.agent-dot {
    flex: 0 0 auto;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #8f6bff;
    box-shadow: 0 0 6px rgba(143, 107, 255, 0.8);
}

.agent-row:nth-child(2) .agent-dot {
    background: #3cb878;
    box-shadow: 0 0 6px rgba(60, 184, 120, 0.8);
}

.agent-row:nth-child(3) .agent-dot {
    background: #e60000;
    box-shadow: 0 0 6px rgba(230, 0, 0, 0.8);
}

.agent-row:nth-child(4) .agent-dot {
    background: #d8d84a;
    box-shadow: 0 0 6px rgba(230, 230, 0, 0.7);
}

.agent-text {
    color: #bdb6d8;
}

.agent-cursor {
    color: #3cb878;
    opacity: 0.2;
    transition: opacity 0.12s linear;
}

.agent-cursor.is-on {
    opacity: 1;
    animation: agentBlink 0.72s steps(1) infinite;
}

@keyframes agentBlink {
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.15; }
}

@media screen and (max-width: 568px) {
    .agent-row {
        white-space: normal;
        flex-wrap: wrap;
        row-gap: 0;
    }
}

@media (prefers-reduced-motion: reduce) {
    .agent-cursor.is-on {
        animation: none;
        opacity: 0.7;
    }
}
</style>
