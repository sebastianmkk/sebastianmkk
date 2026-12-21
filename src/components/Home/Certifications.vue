<template>
    <div>
        <Titles :viewport="viewport" scene="certifications">
            <h1 class="title">
                Achievements
            </h1>
            <div class="std">
                <p class="-gray">// Major certifications & accomplishments</p>
            </div>
            
            <div class="certs-container">
                <div class="cert-card" v-for="(cert, index) in certs" :key="cert.name" :class="{ 'full-width': index === 0 }">
                    <div class="cert-head">
                        <div class="cert-logo" :class="cert.logoShape">
                            <img :src="cert.logo" :alt="cert.issuer + ' logo'" loading="lazy" />
                        </div>
                        <div class="cert-heading">
                            <div class="cert-org">{{ cert.issuer }}</div>
                            <h3 class="cert-name">{{ cert.name }}</h3>
                        </div>
                    </div>
                    <p class="cert-desc">{{ cert.desc }}</p>
                </div>
            </div>
        </Titles>
    </div>
</template>

<script setup>
import Titles from './Titles.vue';
import { ref } from 'vue';
import htbLogo from '@/images/certs/htb.svg';
import blackhatLogo from '@/images/certs/blackhat.svg';
import offsecLogo from '@/images/certs/offsec.svg';
import isc2Logo from '@/images/certs/isc2.svg';

defineProps({
    viewport: Object
});

defineOptions({
    name: 'CertificationsSection'
});

const certs = ref([
    {
        name: "HTB COAE",
        issuer: "Hack The Box",
        logo: htbLogo,
        logoShape: "is-mark",
        desc: "Hack The Box Certified Offensive AI Expert — adversarial testing of AI/LLM systems and AI-driven security operations."
    },
    {
        name: "Black Hat MEA 2025 Finalist",
        issuer: "Black Hat",
        logo: blackhatLogo,
        logoShape: "is-word",
        desc: "Recognized for high-level technical skills and competitive performance in a prestigious global security competition."
    },
    {
        name: "HTB CWEE",
        issuer: "Hack The Box",
        logo: htbLogo,
        logoShape: "is-mark",
        desc: "Hack The Box Certified Web Exploitation Expert"
    },
    {
        name: "OSCE3",
        issuer: "OffSec",
        logo: offsecLogo,
        logoShape: "is-word",
        desc: "Offensive Security Certified Expert 3 (OSEP, OSED, OSWE)"
    },
    {
        name: "CISSP",
        issuer: "ISC2",
        logo: isc2Logo,
        logoShape: "is-mark",
        desc: "Certified Information Systems Security Professional"
    }
]);
</script>

<style scoped>
.certs-container {
    width: 100%;
    margin-top: 2rem;
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    padding-bottom: 4rem;
}

.cert-card {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    padding: 24px;
    width: calc(33.333% - 14px); /* 3 columns for certs */
    backdrop-filter: blur(10px);
    transition: all 0.3s ease;
    display: flex;
    flex-direction: column;
}

.cert-card.full-width {
    width: 100%; /* First item takes full width */
}

.cert-head {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 12px;
}

.cert-logo {
    flex: 0 0 auto;
    width: 114px;
    height: 46px;
    padding: 7px 11px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: border-color 0.3s ease, box-shadow 0.3s ease;
}

.cert-logo img {
    display: block;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
}

.cert-logo.is-mark img {
    width: 28px;
    height: 28px;
}

.cert-logo.is-word img {
    width: 100%;
    height: auto;
    max-height: 28px;
}

.cert-heading {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.cert-head .cert-org {
    margin-bottom: 4px;
}

.cert-head .cert-name {
    margin-bottom: 0;
}

.cert-card:hover .cert-logo {
    border-color: rgba(104, 42, 233, 0.6);
    box-shadow: 0 0 18px rgba(104, 42, 233, 0.28);
}

.cert-card:hover {
    background: rgba(255, 255, 255, 0.06);
    transform: translateY(-5px);
    border-color: rgba(104, 42, 233, 0.5);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.cert-org {
    color: #3cb878;
    font-size: 0.85rem;
    font-weight: 700;
    margin-bottom: 8px;
    letter-spacing: 1px;
}

.cert-name {
    color: #fff;
    font-size: 1.3rem;
    margin-bottom: 12px;
    font-weight: 600;
}

.cert-desc {
    color: #808080;
    font-size: 0.9rem;
    line-height: 1.5;
}

@media screen and (max-width: 1024px) {
    .cert-card {
        width: calc(50% - 10px);
    }
    .cert-card.full-width {
        width: 100%;
    }
}

@media screen and (max-width: 768px) {
    .cert-card {
        width: 100%;
    }
}

@media screen and (max-width: 568px) {
    .certs-container {
        margin-top: 1rem;
        gap: 12px;
    }
    .cert-card {
        padding: 16px;
    }
    .cert-name {
        font-size: 1.1rem;
        margin-bottom: 8px;
    }
    .cert-desc {
        font-size: 0.85rem;
    }
}
</style>
