// Tiny event bus shared by the neural layer components and pages.
const listeners = new Map();

export const state = {
    booted: false,
    webgl: null,
    nameActive: false,
    sound: false,
};

export const bus = { state };

export function on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => off(event, fn);
}

export function off(event, fn) {
    const set = listeners.get(event);
    if (set) set.delete(fn);
}

export function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    set.forEach((fn) => {
        try {
            fn(payload);
        } catch (e) {
            // A listener failure must never break the rest of the bus.
        }
    });
}

export function markBooted() {
    state.booted = true;
    emit('boot:done');
}
