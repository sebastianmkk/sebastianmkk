<template>
    <div id="err404" class="wrapper">

        <div class="static-container">
            <p class="err-tag">// signal lost — node 0x194</p>
            <h1 class="title">
                Oooops!
            </h1>

            <div class="std">
                <h2 style='color: red'>$ 404 Page not found</h2>
                <br>
                <p>The page you requested could not be found.</p>
                <ul>
                    <li>
                        <router-link to="/" title="Back to index">
                            Back to index
                        </router-link>
                    </li>
                    <li>
                        <router-link to="/resume-console" title="Take my resume">
                            Resume console
                        </router-link>
                    </li>
                </ul>
            </div>
        </div>

    </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { decodeReveal } from '@/services/decode';

defineOptions({
    name: 'NotFound'
});

onMounted(() => {
    const title = document.querySelector('#err404 .title');
    const sub = document.querySelector('#err404 .std h2');
    if (title) decodeReveal(title, 900);
    if (sub) decodeReveal(sub, 820);
});
</script>

<style scoped>
.err-tag {
    font-family: 'Roboto Mono', 'Consolas', monospace;
    font-size: 0.66rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #8f86ab;
    margin-bottom: 0.9rem;
}

#err404 .title {
    text-shadow: 2px 0 rgba(230, 0, 0, 0.5), -2px 0 rgba(104, 42, 233, 0.55);
    animation: errGlitch 4.4s infinite steps(1);
}

@keyframes errGlitch {
    0%, 90%, 100% {
        transform: none;
    }
    91% {
        transform: translate(2px, -1px);
        text-shadow: 4px 0 rgba(230, 0, 0, 0.7), -4px 0 rgba(104, 42, 233, 0.8);
    }
    92% {
        transform: translate(-2px, 1px);
        text-shadow: -3px 0 rgba(230, 0, 0, 0.7), 3px 0 rgba(104, 42, 233, 0.8);
    }
    93% {
        transform: none;
    }
}

@media (prefers-reduced-motion: reduce) {
    #err404 .title {
        animation: none;
    }
}
</style>
