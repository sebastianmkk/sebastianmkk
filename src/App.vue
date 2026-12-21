<template>
    <div id="app" :class="[$route.meta.bodyClass, { 'has-neural': !isResume }]">
        <BgBody />

        <SharkBackdrop />

        <template v-if="!isResume">
            <NeuralField :route-name="String($route.name || '')" :viewport="viewport" />

            <SystemHud :route-name="String($route.name || '')" />

            <BootSequence v-if="showBoot" @finished="onBootFinished" />

            <div class="route-veil" :class="{ 'is-active': veilActive }" aria-hidden="true"></div>
        </template>

        <AppHeader :routeName="$route.name"
                :viewport="viewport" />

        <router-view :viewport="viewport" />

        <Chatbot />
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
// styles
import '@/styles/app.scss';
import '@/styles/nprogress.scss';
import '@/styles/neural.scss';

// Components
import AppHeader from '@/components/Header.vue';
import BgBody from '@/components/BgBody.vue';
import SharkBackdrop from '@/components/SharkBackdrop.vue';
import Chatbot from '@/components/Chatbot.vue';
import NeuralField from '@/components/NeuralField.vue';
import SystemHud from '@/components/SystemHud.vue';
import BootSequence from '@/components/BootSequence.vue';
import { bus, emit } from '@/services/bus';

defineOptions({
    name: 'App'
});

const route = useRoute();
const viewport = ref({
    w: window.innerWidth,
    h: window.innerHeight,
    is568: window.innerWidth <= 568,
    is768: window.innerWidth <= 768,
    is1024: window.innerWidth <= 1024,
});

const isResume = computed(() => !!(route.meta && route.meta.bodyClass === 'resume'));
const showBoot = ref(false);
const veilActive = ref(false);

let veilTimer = 0;

const BOOT_KEY = 'strsx:neural-booted';

const updateViewport = () => {
    viewport.value = {
        w: window.innerWidth,
        h: window.innerHeight,
        is568: window.innerWidth <= 568,
        is768: window.innerWidth <= 768,
        is1024: window.innerWidth <= 1024,
    };
};

const prefersReduced = () => {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};

const onBootFinished = () => {
    showBoot.value = false;
};

watch(() => route.fullPath, () => {
    if (isResume.value) return;
    if (!bus.state.booted) return;
    veilActive.value = true;
    window.clearTimeout(veilTimer);
    veilTimer = window.setTimeout(() => {
        veilActive.value = false;
    }, 700);
});

onMounted(() => {
    // update viewport
    updateViewport();
    // add resize listener
    window.addEventListener('resize', updateViewport);
    // add beforeunload listener, in case of refresh
    window.addEventListener("beforeunload", () => window.scroll(0,0));

    let alreadyBooted = false;
    try {
        alreadyBooted = window.sessionStorage.getItem(BOOT_KEY) === '1';
    } catch (e) {
        alreadyBooted = false;
    }

    // The printable resume stays untouched: no boot, no neural layer.
    if (isResume.value || alreadyBooted || prefersReduced()) {
        bus.state.booted = true;
        window.setTimeout(() => emit('boot:done'), 120);
    } else {
        showBoot.value = true;
    }
});

onBeforeUnmount(() => {
    window.removeEventListener('resize', updateViewport);
    window.removeEventListener("beforeunload", () => window.scroll(0,0));
    window.clearTimeout(veilTimer);
});
</script>
