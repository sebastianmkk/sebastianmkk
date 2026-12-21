// Glyph-scramble text reveal used on section titles and error screens.
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789<>/\\#%&@$*+=';
const GLYPH_TOTAL = CHARS.length;

function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function decodeReveal(el, duration) {
    if (!el || el.nodeType !== 1) return;
    if (el.dataset.decodeDone === '1' || el._decodeRunning) return;
    if (prefersReduced()) {
        el.dataset.decodeDone = '1';
        return;
    }

    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let found = walker.nextNode();
    while (found) {
        if (found.nodeValue && found.nodeValue.trim()) {
            nodes.push({ node: found, text: found.nodeValue });
        }
        found = walker.nextNode();
    }
    if (!nodes.length) return;

    let total = 0;
    for (let i = 0; i < nodes.length; i++) total += nodes[i].text.length;
    if (total > 400) {
        el.dataset.decodeDone = '1';
        return;
    }

    const dur = duration || Math.min(900, Math.max(420, total * 24));
    const start = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    const now = () => ((window.performance && window.performance.now) ? window.performance.now() : Date.now());

    el._decodeRunning = true;
    el.dataset.decodeDone = '1';

    const tick = () => {
        const elapsed = now() - start;
        const t = Math.min(1, elapsed / dur);
        // Slightly overshoot the reveal frontier so the last glyph lands in the final tick.
        const frontier = Math.floor(t * (total + 1) * 1.08);
        let index = 0;

        for (let n = 0; n < nodes.length; n++) {
            const item = nodes[n];
            const text = item.text;
            let out = '';
            for (let i = 0; i < text.length; i++) {
                const ch = text.charAt(i);
                if (ch === ' ' || ch === '\n' || ch === '\t') {
                    out += ch;
                } else if (index < frontier) {
                    out += ch;
                } else {
                    out += CHARS.charAt(Math.floor(Math.random() * GLYPH_TOTAL));
                }
                index++;
            }
            item.node.nodeValue = out;
        }

        if (t < 1) {
            window.requestAnimationFrame(tick);
        } else {
            for (let n = 0; n < nodes.length; n++) {
                nodes[n].node.nodeValue = nodes[n].text;
            }
            el._decodeRunning = false;
        }
    };

    window.requestAnimationFrame(tick);
}
