// Optional low-volume ambient synth: a slow drone bed plus interface blips.
let ctx = null;
let master = null;
let noiseSource = null;
let droneOscs = [];
let enabled = false;

function supported() {
    return !!(window.AudioContext || window.webkitAudioContext);
}

function ensureContext() {
    if (ctx || !supported()) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    ctx = new Ctor();

    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return ctx;
}

function makeNoiseBuffer() {
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
    }
    return buffer;
}

function buildDrone() {
    if (!ctx || droneOscs.length) return;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.16;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.8;

    droneGain.connect(filter);
    filter.connect(master);

    // Two detuned low oscillators form the bed; a third adds a quiet fifth.
    const voices = [
        { type: 'sine', freq: 55, detune: 0, gain: 0.5 },
        { type: 'triangle', freq: 82.4, detune: 6, gain: 0.22 },
        { type: 'sine', freq: 110.3, detune: -8, gain: 0.12 },
    ];
    for (let i = 0; i < voices.length; i++) {
        const v = voices[i];
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = v.freq;
        osc.detune.value = v.detune;
        const g = ctx.createGain();
        g.gain.value = v.gain;
        osc.connect(g);
        g.connect(droneGain);
        osc.start();
        droneOscs.push(osc);
    }

    // Slow LFO breathing on the filter cutoff.
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    droneOscs.push(lfo);

    // Faint filtered noise layer.
    try {
        noiseSource = ctx.createBufferSource();
        noiseSource.buffer = makeNoiseBuffer();
        noiseSource.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 0.7;
        const ng = ctx.createGain();
        ng.gain.value = 0.12;
        noiseSource.connect(bp);
        bp.connect(ng);
        ng.connect(master);
        noiseSource.start();
    } catch (e) {
        noiseSource = null;
    }
}

export const audio = {
    get enabled() {
        return enabled;
    },

    toggle() {
        if (!ensureContext()) return false;
        enabled = !enabled;

        if (enabled) {
            buildDrone();
            if (ctx.state === 'suspended') ctx.resume();
            const t = ctx.currentTime;
            master.gain.cancelScheduledValues(t);
            master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t);
            master.gain.linearRampToValueAtTime(0.55, t + 0.9);
        } else {
            const t = ctx.currentTime;
            master.gain.cancelScheduledValues(t);
            master.gain.setValueAtTime(master.gain.value, t);
            master.gain.linearRampToValueAtTime(0.0001, t + 0.5);
            window.setTimeout(() => {
                if (!enabled && ctx && ctx.state === 'running') ctx.suspend();
            }, 600);
        }
        return enabled;
    },

    blip(freq, duration) {
        if (!enabled || !ctx || ctx.state !== 'running') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq || 660;
        const t = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (duration || 0.09));
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + (duration || 0.09) + 0.04);
    },
};
