// WebGL2 "neural field": a ray-free additive scene with a fullscreen nebula
// pass and one point cloud that draws the particle name.
const MAX_NAME_SAMPLES = 6800;

const BG_VS = `#version 300 es
precision highp float;
void main() {
    float x = float((gl_VertexID << 1) & 2);
    float y = float(gl_VertexID & 2);
    gl_Position = vec4(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}
`;

const BG_FS = `#version 300 es
precision highp float;

uniform vec2 uBuf;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uAccent;

out vec4 outColor;

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
        v += amp * noise(p);
        p = p * 2.03 + vec2(11.7, 5.3);
        amp *= 0.5;
    }
    return v;
}

void main() {
    vec2 uv = gl_FragCoord.xy / uBuf;
    vec2 asp = vec2(uBuf.x / uBuf.y, 1.0);
    vec2 p = (uv - 0.5) * asp;

    vec2 q = p * 1.55 + vec2(uTime * 0.009, -uTime * 0.006) + uMouse * 0.04;
    float w1 = noise(q * 1.7 + uTime * 0.018);
    float w2 = noise(q * 1.3 - uTime * 0.014);
    float f1 = fbm(q + vec2(w1, w2));
    float f2 = noise(q * 2.6 + 4.1 - uTime * 0.01);

    vec3 col = uAccent * smoothstep(0.34, 1.0, f1) * 0.15;
    col += vec3(1.0, 0.14, 0.38) * pow(smoothstep(0.34, 0.92, f2), 2.0) * 0.09;

    // Background star field with mouse parallax.
    vec2 sc = (p + 0.5 * asp) * 48.0 - uMouse * 1.6;
    vec2 sid = floor(sc);
    vec2 sf = fract(sc) - 0.5;
    float h = hash21(sid);
    float tw = 0.55 + 0.45 * sin(uTime * 1.6 + h * 63.0);
    float star = smoothstep(0.09, 0.0, length(sf)) * step(0.938, h) * tw;
    col += vec3(0.72, 0.78, 1.0) * star * 0.7;

    // Soft spotlight under the pointer.
    vec2 mp = (uv - (uMouse * 0.5 + 0.5)) * asp;
    col += uAccent * exp(-dot(mp, mp) * 22.0) * 0.055;

    float vig = smoothstep(1.25, 0.2, length(p));
    col *= 0.5 + 0.5 * vig;

    float a = clamp(max(col.r, max(col.g, col.b)) * 1.25, 0.0, 1.0);
    outColor = vec4(col, a);
}
`;

const PT_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aName;
layout(location = 1) in vec3 aSeed;

uniform float uTime;
uniform float uPx;
uniform float uAbsorb;

out vec3 vColor;
out float vAlpha;

void main() {
    float t = uTime;
    float delay = aSeed.z * 0.5;
    float ab = smoothstep(0.0, 1.0, clamp(uAbsorb * 1.5 - delay, 0.0, 1.0));

    vec2 npos = aName;
    npos.x += sin(t * 1.7 + aSeed.x * 21.0) * 0.0011;
    npos.y += cos(t * 1.4 + aSeed.y * 21.0) * 0.0011;

    // Once the hero scrolls away the name scatters and fades out.
    float ang = aSeed.x * 6.28318530718;
    float spread = 0.04 + aSeed.y * 0.10;
    vec2 drift = vec2(cos(ang), sin(ang) * 0.55) * spread;
    drift.y += 0.16 * (aSeed.z - 0.5);
    vec2 p = npos + drift * ab;

    gl_Position = vec4(p, 0.0, 1.0);

    float twText = 0.86 + 0.14 * sin(t * 2.4 + aSeed.z * 47.0);
    vColor = vec3(0.97, 0.93, 1.0);
    vAlpha = mix(1.0, 0.0, ab) * twText;
    gl_PointSize = mix(1.85 + 1.05 * aSeed.x, 1.2 + 1.9 * aSeed.x, ab) * uPx;
}
`;

const PT_FS = `#version 300 es
precision highp float;

in vec3 vColor;
in float vAlpha;
out vec4 outColor;

void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = 1.0 - smoothstep(0.32, 0.5, d);
    float alpha = a * vAlpha;
    outColor = vec4(vColor * alpha, alpha);
}
`;

function mulberry32(seed) {
    let a = seed | 0;
    return function next() {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error('neural-engine shader: ' + info);
    }
    return shader;
}

function linkProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(prog);
        gl.deleteProgram(prog);
        throw new Error('neural-engine program: ' + info);
    }
    return prog;
}

function uniformsOf(gl, prog, names) {
    const out = {};
    for (let i = 0; i < names.length; i++) out[names[i]] = gl.getUniformLocation(prog, names[i]);
    return out;
}

export class NeuralEngine {
    constructor(canvas, options) {
        const opts = options || {};
        this.canvas = canvas;
        this.reduced = !!opts.reduced;

        const gl = canvas.getContext('webgl2', {
            alpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            premultipliedAlpha: true,
            powerPreference: 'high-performance',
        });
        if (!gl) throw new Error('webgl2 unavailable');
        this.gl = gl;

        this.cssW = 1;
        this.cssH = 1;
        this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        this.quality = 1;
        this.time = 0;
        this.last = 0;
        this.raf = 0;
        this.running = false;
        this.frameAcc = 0;
        this.frameCount = 0;
        this.ctxLost = false;

        this.pointer = [0, 0];
        this.pointerSmooth = [0, 0];

        this.preset = {
            absorb: 1, accent: [0.41, 0.16, 0.91],
        };
        this.cur = {
            absorb: 1, accent: [0.41, 0.16, 0.91],
        };

        this.nameSeeds = new Float32Array(MAX_NAME_SAMPLES * 3);
        const nrng = mulberry32(4242);
        for (let i = 0; i < this.nameSeeds.length; i++) this.nameSeeds[i] = nrng();

        this.nameClip = null;
        this.nameCount = 0;
        this.totalVerts = 0;
        this.vao = null;
        this.vbo = null;
        this.nameWidth = 0;

        this.boundTick = this.tick.bind(this);
        this.boundLost = this.handleLost.bind(this);
        this.boundRestored = this.handleRestored.bind(this);

        this.initGL();

        canvas.addEventListener('webglcontextlost', this.boundLost, false);
        canvas.addEventListener('webglcontextrestored', this.boundRestored, false);
    }

    initGL() {
        const gl = this.gl;
        this.bgProg = linkProgram(gl, BG_VS, BG_FS);
        this.bgUniforms = uniformsOf(gl, this.bgProg, [
            'uBuf', 'uTime', 'uMouse', 'uAccent',
        ]);

        this.ptProg = linkProgram(gl, PT_VS, PT_FS);
        this.ptUniforms = uniformsOf(gl, this.ptProg, [
            'uTime', 'uPx', 'uAbsorb',
        ]);

        this.vao = gl.createVertexArray();
        this.vbo = gl.createBuffer();
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

        const stride = 20;
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 8);
        gl.bindVertexArray(null);

        this.uploadPoints();
    }

    uploadPoints() {
        const gl = this.gl;
        const names = this.nameClip || [];
        const nameCount = Math.min(Math.floor(names.length / 2), MAX_NAME_SAMPLES);
        this.nameWidth = nameCount;
        this.nameCount = nameCount;

        const total = nameCount;
        const data = new Float32Array(total * 5);
        let o = 0;

        for (let i = 0; i < nameCount; i++) {
            data[o++] = names[i * 2];
            data[o++] = names[i * 2 + 1];
            data[o++] = this.nameSeeds[i * 3];
            data[o++] = this.nameSeeds[i * 3 + 1];
            data[o++] = this.nameSeeds[i * 3 + 2];
        }

        this.totalVerts = total;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    }

    setTitlePoints(clipPoints) {
        this.nameClip = clipPoints && clipPoints.length >= 4 ? clipPoints : null;
        if (this.ctxLost) return;
        this.uploadPoints();
    }

    setPreset(next) {
        const p = this.preset;
        if (typeof next.absorb === 'number') p.absorb = next.absorb;
        if (next.accent && next.accent.length === 3) p.accent = next.accent.slice();
        if (this.reduced) this.snap();
    }

    snap() {
        const p = this.preset;
        const c = this.cur;
        c.absorb = p.absorb;
        c.accent = p.accent.slice();
        this.pointerSmooth[0] = this.pointer[0];
        this.pointerSmooth[1] = this.pointer[1];
    }

    setPointer(nx, ny) {
        this.pointer[0] = Math.max(-1, Math.min(1, nx));
        this.pointer[1] = Math.max(-1, Math.min(1, ny));
    }

    resize(cssW, cssH, dpr) {
        this.cssW = Math.max(1, cssW);
        this.cssH = Math.max(1, cssH);
        if (typeof dpr === 'number') this.pixelRatio = Math.min(Math.max(dpr, 1), 1.5);
        this.applySize();
    }

    applySize() {
        const scale = this.pixelRatio * this.quality;
        const w = Math.max(1, Math.round(this.cssW * scale));
        const h = Math.max(1, Math.round(this.cssH * scale));
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
        }
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.last = 0;
        this.raf = window.requestAnimationFrame(this.boundTick);
    }

    stop() {
        this.running = false;
        if (this.raf) {
            window.cancelAnimationFrame(this.raf);
            this.raf = 0;
        }
    }

    tick(now) {
        if (!this.running) return;
        this.raf = window.requestAnimationFrame(this.boundTick);
        if (this.ctxLost) return;

        const dt = this.last ? Math.min(0.05, Math.max(0.0001, (now - this.last) / 1000)) : 0.016;
        this.last = now;
        this.step(dt);
        this.draw();
        this.adapt(dt);
    }

    step(dt) {
        const c = this.cur;
        const p = this.preset;
        if (this.reduced) {
            this.snap();
            return;
        }
        c.absorb += (p.absorb - c.absorb) * Math.min(1, dt * 3.4);

        const ak = Math.min(1, dt * 3.6);
        c.accent[0] += (p.accent[0] - c.accent[0]) * ak;
        c.accent[1] += (p.accent[1] - c.accent[1]) * ak;
        c.accent[2] += (p.accent[2] - c.accent[2]) * ak;

        const pk = Math.min(1, dt * 3.0);
        this.pointerSmooth[0] += (this.pointer[0] - this.pointerSmooth[0]) * pk;
        this.pointerSmooth[1] += (this.pointer[1] - this.pointerSmooth[1]) * pk;

        this.time += dt;
    }

    draw() {
        if (this.ctxLost) return;
        const gl = this.gl;
        const w = this.canvas.width;
        const h = this.canvas.height;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        const c = this.cur;
        const mx = this.pointerSmooth[0];
        const my = this.pointerSmooth[1];

        // Background pass.
        gl.useProgram(this.bgProg);
        const bu = this.bgUniforms;
        gl.uniform2f(bu.uBuf, w, h);
        gl.uniform1f(bu.uTime, this.reduced ? 0.0 : this.time);
        gl.uniform2f(bu.uMouse, mx, my);
        gl.uniform3f(bu.uAccent, c.accent[0], c.accent[1], c.accent[2]);
        gl.bindVertexArray(null);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // Particle pass.
        if (this.totalVerts > 0) {
            gl.useProgram(this.ptProg);
            const pu = this.ptUniforms;
            gl.uniform1f(pu.uTime, this.reduced ? 0.0 : this.time);
            gl.uniform1f(pu.uPx, this.pixelRatio * this.quality);
            gl.uniform1f(pu.uAbsorb, c.absorb);
            gl.bindVertexArray(this.vao);
            gl.drawArrays(gl.POINTS, 0, this.totalVerts);
            gl.bindVertexArray(null);
        }
    }

    adapt(dt) {
        if (this.reduced) return;
        this.frameAcc += dt;
        this.frameCount++;
        if (this.frameAcc >= 1.2) {
            const avg = this.frameAcc / this.frameCount;
            if (avg > 0.032 && this.quality > 0.72) {
                this.quality = Math.max(0.72, this.quality * 0.86);
                this.applySize();
            }
            this.frameAcc = 0;
            this.frameCount = 0;
        }
    }

    handleLost(ev) {
        ev.preventDefault();
        this.ctxLost = true;
        this.stop();
    }

    handleRestored() {
        try {
            this.ctxLost = false;
            this.initGL();
            this.start();
        } catch (e) {
            this.ctxLost = true;
        }
    }

    destroy() {
        this.stop();
        this.canvas.removeEventListener('webglcontextlost', this.boundLost, false);
        this.canvas.removeEventListener('webglcontextrestored', this.boundRestored, false);
        const gl = this.gl;
        if (gl) {
            try {
                if (this.vbo) gl.deleteBuffer(this.vbo);
                if (this.vao) gl.deleteVertexArray(this.vao);
                if (this.bgProg) gl.deleteProgram(this.bgProg);
                if (this.ptProg) gl.deleteProgram(this.ptProg);
            } catch (e) {
                // context may already be gone
            }
        }
    }
}
