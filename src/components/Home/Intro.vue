<template>
<!-- ==================================================
home
================================================== -->
<section id="intro" class="scene-intro" >
    <div class="static-container">
        <h1 class="title">
            <span class="iuri" :class="{ 'is-ghost': glyphGhost }">Sebastian Ko</span>
        </h1>
        
        <div class="home-content">

            <div class="row home-content__main">

                <h4>
                    <AutoType :typeArray="typeArray" @FinishEvent="typeFinish" />
                    <div class="typed-text">
                        <span v-if="isFinish" class="cursor">&nbsp;</span>
                    </div>
                </h4>

                <AgentStream />

            </div>

            <PromptBar />
        </div> <!-- end home-content -->
    </div>
</section> <!-- end s-home -->
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AutoType from '@/services/AutoType';
import PromptBar from '@/components/PromptBar.vue';
import AgentStream from '@/components/AgentStream.vue';
import { bus, on } from '@/services/bus';

defineOptions({
    name: 'IntroSection'
});

const isFinish = ref(false);
const glyphGhost = ref(false);

let offNameActive = null;
let offNameInactive = null;

const typeArray = [
    "<h2 style='color: red'>strsx</h2>",
    "",
    "<p style='color: #dbdbdb'>AI Pentest & AppSec | HTB COAE | OSCE3 | CISSP</p>",
    ""
];

const typeFinish = () => {
    isFinish.value = false;
};

onMounted(() => {
    offNameActive = on('name:active', () => {
        glyphGhost.value = true;
    });
    offNameInactive = on('name:inactive', () => {
        glyphGhost.value = false;
    });
    if (bus.state.nameActive) glyphGhost.value = true;
});

onBeforeUnmount(() => {
    if (offNameActive) offNameActive();
    if (offNameInactive) offNameInactive();
});
</script>

<style scoped>
#intro {
    position: relative;
}

.static-container {
    position: relative;
    z-index: 1;
}

.home-content {
    position: relative;
}

/* AutoType's root is a <section>, and the global rule gives every section 100vh. */
.home-content :deep(.auto-type) {
    min-height: 0;
}

.iuri {
    display: inline-block;
    transition: opacity 0.32s ease;
}

.iuri.is-ghost {
    opacity: 0;
}

.v-enter { opacity: 0; }
.v-enter-active  { transition: opacity 2.5s }
.v-enter-to { opacity: 1; }
</style>
