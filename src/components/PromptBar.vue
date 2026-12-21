<template>
    <form class="askbar" :class="{ 'is-open': focused || answer || loading }" @submit.prevent="submit">
        <div class="askbar-row">
            <span class="askbar-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="17" height="17">
                    <path
                        d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"
                        fill="currentColor"
                    />
                </svg>
            </span>
            <input
                ref="inputEl"
                v-model="query"
                class="askbar-input"
                type="text"
                :placeholder="placeholder"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                aria-label="Ask the neural core"
                @focus="onFocus"
                @blur="onBlur"
                @keydown.esc="onEsc"
            />
            <button
                v-if="query || answer"
                type="button"
                class="askbar-clear"
                aria-label="Reset"
                @click="reset"
            >
                ×
            </button>
            <kbd class="askbar-enter" aria-hidden="true">↵</kbd>
        </div>

        <transition name="askpop">
            <div v-if="focused && !answer && !loading && !query" class="askbar-suggest">
                <span class="askbar-suggest-label">try</span>
                <button
                    v-for="s in suggestions"
                    :key="s"
                    type="button"
                    class="askbar-chip"
                    @mousedown.prevent="runSuggestion(s)"
                >
                    {{ s }}
                </button>
            </div>
        </transition>

        <transition name="askpop">
            <div v-if="loading || answer" class="askbar-panel" aria-live="polite">
                <div v-if="loading" class="askbar-thinking">
                    <span class="askbar-spin" aria-hidden="true">✦</span>
                    querying latent index<span class="askbar-dots">...</span>
                </div>
                <template v-else>
                    <div class="askbar-panel-head">
                        <span>neural core // response</span>
                        <button type="button" class="askbar-close" aria-label="Dismiss" @click="reset">×</button>
                    </div>
                    <p class="askbar-answer">{{ typed }}</p>
                    <button
                        v-if="answer.actionLabel"
                        type="button"
                        class="askbar-action"
                        @click="runAction"
                    >
                        {{ answer.actionLabel }} →
                    </button>
                </template>
            </div>
        </transition>
    </form>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { askCore } from '@/services/core-ask';
import { audio } from '@/services/audio';
import { on, emit } from '@/services/bus';

defineOptions({
    name: 'PromptBar'
});

const router = useRouter();
const inputEl = ref(null);

const placeholders = [
    'Ask the core — skills, certs, experience…',
    'Try: AI pentest & AI security',
    'Try: what does Sebastian build?',
    'Try: certifications',
    'Try: contact'
];
const suggestions = ['AI security', 'Experience', 'Certifications', 'Contact'];

const query = ref('');
const focused = ref(false);
const loading = ref(false);
const answer = ref(null);
const typed = ref('');
const placeholder = ref(placeholders[0]);

let placeholderIdx = 0;
let placeholderTimer = 0;
let thinkTimer = 0;
let typeTimer = 0;
let offPromptFocus = null;
let unmounted = false;

const startPlaceholderCycle = () => {
    window.clearInterval(placeholderTimer);
    placeholderTimer = window.setInterval(() => {
        if (focused.value || query.value || answer.value) return;
        placeholderIdx = (placeholderIdx + 1) % placeholders.length;
        placeholder.value = placeholders[placeholderIdx];
    }, 3600);
};

const onFocus = () => {
    focused.value = true;
};

const onBlur = () => {
    focused.value = false;
};

const focusInput = () => {
    if (inputEl.value) {
        inputEl.value.focus();
        inputEl.value.select();
    }
};

const clearTypeTimer = () => {
    if (typeTimer) {
        window.clearInterval(typeTimer);
        typeTimer = 0;
    }
};

const reset = () => {
    clearTypeTimer();
    window.clearTimeout(thinkTimer);
    thinkTimer = 0;
    loading.value = false;
    answer.value = null;
    typed.value = '';
    query.value = '';
};

const onEsc = () => {
    if (answer.value || query.value || loading.value) {
        reset();
    } else if (inputEl.value) {
        inputEl.value.blur();
    }
};

const startTyping = (text) => {
    clearTypeTimer();
    typed.value = '';
    let i = 0;
    typeTimer = window.setInterval(() => {
        if (unmounted) {
            clearTypeTimer();
            return;
        }
        i += 2;
        typed.value = text.slice(0, i);
        if (i >= text.length) {
            typed.value = text;
            clearTypeTimer();
        }
    }, 16);
};

const submit = () => {
    const q = query.value.trim();
    if (!q || loading.value) return;

    clearTypeTimer();
    window.clearTimeout(thinkTimer);
    answer.value = null;
    typed.value = '';
    loading.value = true;
    audio.blip(620, 0.06);

    const entry = askCore(q);
    thinkTimer = window.setTimeout(() => {
        if (unmounted) return;
        loading.value = false;
        if (entry) {
            answer.value = {
                answer: entry.answer,
                actionLabel: entry.actionLabel || '',
                action: entry.action || ''
            };
            startTyping(entry.answer);
            audio.blip(880, 0.08);
        } else {
            const fallback = 'No local match in the latent index — handing this to Agent Seb with your question.';
            answer.value = { answer: fallback, actionLabel: '', action: '' };
            startTyping(fallback);
            audio.blip(430, 0.09);
            emit('chat:open', { query: q, send: true });
        }
    }, 320 + Math.floor(Math.random() * 180));
};

const runSuggestion = (text) => {
    query.value = text;
    submit();
};

const runAction = () => {
    const target = answer.value && answer.value.action;
    if (!target) return;
    if (target.charAt(0) === '#') {
        const el = document.querySelector(target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (target.charAt(0) === '/') {
        router.push(target).catch(() => {});
    }
};

const onGlobalKey = (e) => {
    const target = e.target;
    const tag = target && target.tagName ? target.tagName : '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable);
    if (e.key === '/' && !typing) {
        e.preventDefault();
        focusInput();
    } else if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        focusInput();
    }
};

onMounted(() => {
    startPlaceholderCycle();
    window.addEventListener('keydown', onGlobalKey);
    offPromptFocus = on('prompt:focus', focusInput);
});

onBeforeUnmount(() => {
    unmounted = true;
    clearTypeTimer();
    window.clearInterval(placeholderTimer);
    window.clearTimeout(thinkTimer);
    window.removeEventListener('keydown', onGlobalKey);
    if (offPromptFocus) offPromptFocus();
});
</script>

<style lang="scss" scoped>
.askbar {
    position: relative;
    width: min(500px, 100%);
    margin-top: 1.7rem;
    z-index: 5;
    font-family: 'Roboto Mono', 'Consolas', monospace;
}

.askbar-row {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 54px;
    padding: 0 12px 0 16px;
    border-radius: 14px;
    border: 1px solid rgba(104, 42, 233, 0.35);
    background: linear-gradient(180deg, rgba(24, 18, 44, 0.66), rgba(10, 8, 20, 0.7));
    backdrop-filter: blur(16px) saturate(130%);
    box-shadow:
        0 16px 46px rgba(39, 12, 96, 0.32),
        inset 0 1px 0 rgba(255, 255, 255, 0.05);
    transition: border-color 0.25s ease, box-shadow 0.25s ease;
    position: relative;
    overflow: hidden;

    &::before {
        content: '';
        position: absolute;
        inset: -1px;
        border-radius: inherit;
        padding: 1px;
        background: linear-gradient(120deg, rgba(104, 42, 233, 0.5), rgba(230, 0, 0, 0.34), rgba(104, 42, 233, 0.2));
        -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        opacity: 0;
        transition: opacity 0.3s ease;
        pointer-events: none;
    }
}

.askbar.is-open .askbar-row {
    border-color: rgba(140, 88, 245, 0.65);
    box-shadow:
        0 20px 60px rgba(66, 22, 150, 0.45),
        0 0 0 4px rgba(104, 42, 233, 0.08),
        inset 0 1px 0 rgba(255, 255, 255, 0.07);

    &::before {
        opacity: 1;
    }
}

.askbar-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    color: #b497ff;
    filter: drop-shadow(0 0 8px rgba(150, 100, 255, 0.7));
    animation: askPulse 3.4s ease-in-out infinite;
}

.askbar-input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: 0;
    outline: none;
    color: #efe9ff;
    font-family: inherit;
    font-size: 0.86rem;
    letter-spacing: 0.01em;
    caret-color: #a67dff;

    &::placeholder {
        color: #9a90b8;
    }
}

.askbar-clear {
    background: transparent;
    color: #8f86ab;
    font-size: 1.05rem;
    line-height: 1;
    padding: 0 4px;
    cursor: pointer;
    transition: color 0.2s ease;

    &:hover {
        color: #fff;
    }
}

.askbar-enter {
    font-family: inherit;
    font-size: 0.66rem;
    color: #8e83b0;
    border: 1px solid rgba(160, 130, 230, 0.28);
    border-radius: 6px;
    padding: 3px 7px;
    background: rgba(255, 255, 255, 0.03);
}

.askbar-suggest {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
}

.askbar-suggest-label {
    font-size: 0.62rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #6e6588;
}

.askbar-chip {
    font-family: inherit;
    font-size: 0.68rem;
    color: #cdbfff;
    background: rgba(104, 42, 233, 0.12);
    border: 1px solid rgba(104, 42, 233, 0.34);
    border-radius: 999px;
    padding: 5px 11px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
        background: rgba(104, 42, 233, 0.3);
        border-color: rgba(150, 100, 255, 0.7);
        color: #fff;
        transform: translateY(-1px);
    }
}

.askbar-panel {
    position: absolute;
    top: calc(100% + 10px);
    left: 0;
    right: 0;
    padding: 13px 16px 15px;
    border-radius: 14px;
    border: 1px solid rgba(104, 42, 233, 0.52);
    background: rgba(9, 7, 18, 0.92);
    backdrop-filter: blur(20px) saturate(140%);
    box-shadow: 0 24px 60px rgba(6, 4, 16, 0.65), 0 0 40px rgba(104, 42, 233, 0.16);
    z-index: 30;
}

.askbar-panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.62rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #b3a4d6;
}

.askbar-close {
    background: transparent;
    color: #b3a4d6;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;

    &:hover {
        color: #fff;
    }
}

.askbar-answer {
    margin: 9px 0 0;
    font-family: 'Maven Pro', sans-serif;
    font-size: 0.92rem;
    line-height: 1.6;
    color: #f2ecff;
    white-space: pre-wrap;
    word-break: break-word;
}

.askbar-action {
    margin-top: 11px;
    font-family: inherit;
    font-size: 0.7rem;
    letter-spacing: 0.04em;
    color: #dcd0ff;
    background: rgba(104, 42, 233, 0.16);
    border: 1px solid rgba(104, 42, 233, 0.5);
    border-radius: 8px;
    padding: 6px 12px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
        background: rgba(104, 42, 233, 0.36);
        color: #fff;
        box-shadow: 0 0 18px rgba(104, 42, 233, 0.4);
    }
}

.askbar-thinking {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.76rem;
    color: #a99bd0;
}

.askbar-spin {
    display: inline-block;
    color: #b28bff;
    animation: askSpin 1.1s linear infinite;
}

.askbar-dots {
    letter-spacing: 0.1em;
    animation: askBlink 1.2s steps(2) infinite;
}

.askpop-enter-active,
.askpop-leave-active {
    transition: opacity 0.22s ease, transform 0.22s ease;
}

.askpop-enter-from,
.askpop-leave-to {
    opacity: 0;
    transform: translateY(-5px);
}

@keyframes askPulse {
    0%, 100% { opacity: 0.75; transform: scale(1); }
    50% { opacity: 1; transform: scale(1.08); }
}

@keyframes askSpin {
    to { transform: rotate(360deg); }
}

@keyframes askBlink {
    0% { opacity: 0.25; }
    100% { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
    .askbar-icon,
    .askbar-spin,
    .askbar-dots {
        animation: none;
    }
}

@media screen and (max-width: 568px) {
    .askbar {
        margin-top: 1.2rem;
    }

    .askbar-row {
        height: 50px;
    }

    .askbar-input {
        font-size: 0.78rem;
    }

    .askbar-enter {
        display: none;
    }
}

@media print {
    .askbar {
        display: none !important;
    }
}
</style>
