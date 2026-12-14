/**
 * Christmas jingle — classic “Jingle Bells” melody (public domain, 1857)
 * with sleigh-bell sparkle and warm chime voicing.
 */

const NOTE = {
    G3: 196.0,
    A3: 220.0,
    B3: 246.94,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    rest: 0,
};

/**
 * Jingle Bells (chorus) in C — [note, beats]
 * Quarter note = 1 beat at BPM below.
 */
const MELODY = [
    // Jingle bells, jingle bells, jingle all the way
    ['E5', 0.5], ['E5', 0.5], ['E5', 1],
    ['E5', 0.5], ['E5', 0.5], ['E5', 1],
    ['E5', 0.5], ['G5', 0.5], ['C5', 0.75], ['D5', 0.25], ['E5', 2],
    // Oh what fun it is to ride in a one-horse open sleigh
    ['F5', 0.5], ['F5', 0.5], ['F5', 0.75], ['F5', 0.25],
    ['F5', 0.5], ['E5', 0.5], ['E5', 0.5], ['E5', 0.25], ['E5', 0.25],
    ['E5', 0.5], ['D5', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 1], ['G5', 1],
    // Repeat chorus
    ['E5', 0.5], ['E5', 0.5], ['E5', 1],
    ['E5', 0.5], ['E5', 0.5], ['E5', 1],
    ['E5', 0.5], ['G5', 0.5], ['C5', 0.75], ['D5', 0.25], ['E5', 2],
    ['F5', 0.5], ['F5', 0.5], ['F5', 0.75], ['F5', 0.25],
    ['F5', 0.5], ['E5', 0.5], ['E5', 0.5], ['E5', 0.25], ['E5', 0.25],
    ['G5', 0.5], ['G5', 0.5], ['F5', 0.5], ['D5', 0.5], ['C5', 2],
    ['rest', 0.5],
];

/** Soft left-hand accompaniment hits */
const BASS = [
    ['C4', 2], ['G3', 2],
    ['C4', 2], ['G3', 2],
    ['F4', 2], ['C4', 2],
    ['G3', 1], ['G3', 1], ['C4', 2],
    ['C4', 2], ['G3', 2],
    ['C4', 2], ['G3', 2],
    ['F4', 2], ['C4', 2],
    ['G3', 2], ['C4', 2],
];

const BPM = 128;
const BEAT = 60 / BPM;

const playBell = (ctx, master, freq, start, duration) => {
    if (!freq) return;

    const partials = [
        { mul: 1, gain: 0.28, type: 'sine' },
        { mul: 2.01, gain: 0.12, type: 'sine' },
        { mul: 3.0, gain: 0.05, type: 'triangle' },
        { mul: 4.2, gain: 0.03, type: 'sine' },
    ];

    const attack = 0.012;
    const release = Math.min(0.45, duration * 0.55);

    partials.forEach(({ mul, gain: g, type }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq * mul;

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(g, start + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(attack + 0.05, duration - 0.01));

        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + duration + 0.02);
    });

    // Quick metallic tick at note onset
    const tick = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tick.type = 'square';
    tick.frequency.value = freq * 6;
    tickGain.gain.setValueAtTime(0.04, start);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.04);
    tick.connect(tickGain);
    tickGain.connect(master);
    tick.start(start);
    tick.stop(start + 0.05);
};

const playBass = (ctx, master, freq, start, duration) => {
    if (!freq) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.1, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.95);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration);
};

const playSleighBell = (ctx, master, time) => {
    const noise = ctx.createBufferSource();
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.12));
    }
    noise.buffer = buffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 4800;
    band.Q.value = 1.4;

    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 2500;

    const gain = ctx.createGain();
    gain.gain.value = 0.09;

    noise.connect(band);
    band.connect(high);
    high.connect(gain);
    gain.connect(master);
    noise.start(time);
};

export function createChristmasJingle() {
    let ctx = null;
    let master = null;
    let timer = null;
    let playing = false;
    let loopStart = 0;

    const scheduleLoop = (fromTime) => {
        let t = fromTime;

        MELODY.forEach(([name, beats], index) => {
            const duration = beats * BEAT;
            playBell(ctx, master, NOTE[name] || 0, t, duration * 0.95);
            // Sleigh bells on most eighth-ish onsets
            if (beats <= 0.5 || index % 2 === 0) {
                playSleighBell(ctx, master, t);
            }
            if (beats >= 1) {
                playSleighBell(ctx, master, t + duration * 0.5);
            }
            t += duration;
        });

        const melodyLength = t - fromTime;

        let bassT = fromTime;
        BASS.forEach(([name, beats]) => {
            const duration = beats * BEAT;
            playBass(ctx, master, NOTE[name] || 0, bassT, duration);
            bassT += duration;
        });

        return melodyLength;
    };

    const armNext = (delayMs) => {
        timer = window.setTimeout(() => {
            if (!playing || !ctx) return;
            const when = Math.max(ctx.currentTime + 0.04, loopStart);
            const length = scheduleLoop(when);
            loopStart = when + length;
            armNext(length * 1000 - 50);
        }, Math.max(0, delayMs));
    };

    return {
        async start() {
            if (playing) return;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) throw new Error('Web Audio is not supported in this browser.');

            ctx = ctx || new AudioCtx();
            if (ctx.state === 'suspended') await ctx.resume();

            master = ctx.createGain();
            master.gain.value = 0.62;
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = -18;
            compressor.knee.value = 12;
            compressor.ratio.value = 3;
            compressor.attack.value = 0.01;
            compressor.release.value = 0.2;
            master.connect(compressor);
            compressor.connect(ctx.destination);

            playing = true;
            loopStart = ctx.currentTime + 0.05;
            const length = scheduleLoop(loopStart);
            loopStart += length;
            armNext(length * 1000 - 50);
        },

        stop() {
            playing = false;
            if (timer) {
                window.clearTimeout(timer);
                timer = null;
            }
            if (master) {
                try {
                    master.disconnect();
                } catch {
                    /* ignore */
                }
                master = null;
            }
        },

        get isPlaying() {
            return playing;
        },
    };
}
