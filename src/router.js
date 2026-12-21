import { createRouter, createWebHistory } from 'vue-router';
import Home from './components/Home.vue';
import ResumeConsole from './components/ResumeConsole.vue';
import RealResume from './components/RealResume.vue';
import NotFound from './components/404.vue';
import NProgress from 'nprogress';

// create
const router = createRouter({
    history: createWebHistory(process.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'strsx',
            component: Home,
            meta: {
                title: 'Sebastian Ko — AI Pentest & AppSec | strsx.com',
                bodyClass: 'page-home',
                metaTags: [
                    {
                        name: 'description',
                        content: 'Sebastian Ko — AI Pentest & AppSec. AI/LLM security research, red teaming and application security. HTB COAE, OSCE3, CISSP.'
                    },
                    // facebook
                    {
                        name: 'og:title',
                        content: 'Sebastian Ko — AI Pentest & AppSec'
                    },
                    {
                        name: 'og:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'og:description',
                        content: 'Sebastian Ko — AI Pentest & AppSec. AI/LLM security research, red teaming and application security. HTB COAE, OSCE3, CISSP.'
                    },
                    // twitter
                    {
                        name: 'twitter:title',
                        content: 'Sebastian Ko — AI Pentest & AppSec'
                    },
                    {
                        name: 'twitter:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'twitter:description',
                        content: 'Sebastian Ko — AI Pentest & AppSec. AI/LLM security research, red teaming and application security. HTB COAE, OSCE3, CISSP.'
                    },
                ]
            }
        },
        {
            path: '/resume-console',
            name: 'strsx-console',
            component: ResumeConsole,
            meta: {
                title: 'strsx.com',
                bodyClass: 'body-resume-console',
                metaTags: [
                    {
                        name: 'description',
                        content: 'This is the resume console of Sebastian Ko'
                    },
                    // facebook
                    {
                        name: 'og:title',
                        content: 'strsx.com'
                    },
                    {
                        name: 'og:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'og:description',
                        content: 'This is the resume console of Sebastian Ko'
                    },
                    // twitter
                    {
                        name: 'twitter:title',
                        content: 'strsx.com'
                    },
                    {
                        name: 'twitter:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'twitter:description',
                        content: 'This is the resume console of Sebastian Ko'
                    },
                ]
            }
        },
        {
            path: '/real-resume',
            name: 'strsx-resume',
            component: RealResume,
            meta: {
                title: 'strsx.com',
                bodyClass: 'resume'
            }
        },
        {
            path: '/:pathMatch(.*)*',
            name: '404',
            component: NotFound,
            meta: {
                title: `Ops! Page not found`,
                bodyClass: 'page-err404',
                metaTags: [
                    {
                        name: 'description',
                        content: 'Ops! Page not found'
                    },
                    // facebook
                    {
                        name: 'og:title',
                        content: `Ops! Page not found`
                    },
                    {
                        name: 'og:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'og:description',
                        content: 'Ops! Page not found'
                    },
                    // twitter
                    {
                        name: 'twitter:title',
                        content: `Ops! Page not found`
                    },
                    {
                        name: 'twitter:url',
                        content: 'https://strsx.com/'
                    },
                    {
                        name: 'twitter:description',
                        content: 'Ops! Page not found'
                    },
                ]
            },
        },
    ]
});

// NProgress
NProgress.configure({
    easing: 'ease-out',
    speed: 500,
    trickleSpeed: 100,
    showSpinner: false,
});

// beforeEach
router.beforeEach((to, from, next) => {
    // 01. lock scroll
    document.body.classList.add('locked');
    // 02. start loader
    NProgress.start();
    // 03. remove classes to avoid styles conflicts
    document.body.classList.remove(
        '-mario-lock',
        '-mario-easter-egg',
        '-bit16',
        '-mario-played',
        '-open-nav',
    );

    // 04. Update meta tags
    const nearestWithTitle = to.matched.slice().reverse().find(r => r.meta && r.meta.title);
    const nearestWithMeta = to.matched.slice().reverse().find(r => r.meta && r.meta.metaTags);
    const previousNearestWithMeta = from.matched.slice().reverse().find(r => r.meta && r.meta.metaTags);
    
    if (nearestWithTitle) document.title = nearestWithTitle.meta.title;
    
    Array.from(document.querySelectorAll('[data-vue-router-controlled]')).map(el => el.parentNode.removeChild(el));
    
    if (!nearestWithMeta) return next();
    
    nearestWithMeta.meta.metaTags
        .map(tagDef => {
            const tag = document.createElement('meta');
            Object.keys(tagDef).forEach(key => {
                tag.setAttribute(key, tagDef[key]);
            });
            tag.setAttribute('data-vue-router-controlled', '');
            return tag;
        })
        .forEach(tag => document.head.appendChild(tag));

    next();
});

// afterEach
router.afterEach((to, from) => {
    setTimeout(() => {
        window.scroll(0,0);
        NProgress.done();
        document.body.classList.remove('locked');
    }, 1000)
});

export default router;