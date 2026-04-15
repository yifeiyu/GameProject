// ==================== AUDIO ENGINE (Web Audio API) ====================
const Audio = (() => {
    let ctx = null;
    let bgmGain = null;
    let bgmInterval = null;
    let muted = false;

    function init() {
        if (ctx) return;
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        bgmGain = ctx.createGain();
        bgmGain.gain.value = 0.12;
        bgmGain.connect(ctx.destination);
    }

    // --- Basic oscillator note ---
    function playTone(freq, duration, type = 'sine', vol = 0.15, delay = 0) {
        if (!ctx || muted) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + duration + 0.05);
    }

    // --- Noise burst (for click/dismiss) ---
    function playNoise(duration = 0.06, vol = 0.08) {
        if (!ctx || muted) return;
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        // High-pass filter for a "click" feel
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1500;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();
    }

    // --- Sound Effects ---
    const sfx = {
        click() {
            playNoise(0.05, 0.1);
            playTone(800, 0.06, 'square', 0.04);
        },
        popupSpawn() {
            playTone(300 + Math.random() * 200, 0.08, 'square', 0.05);
            playTone(600 + Math.random() * 300, 0.06, 'sine', 0.03, 0.03);
        },
        dismiss() {
            playTone(400, 0.1, 'sawtooth', 0.06);
            playTone(250, 0.12, 'sawtooth', 0.04, 0.05);
        },
        selectGood() {
            // Cheerful ascending arpeggio
            playTone(523, 0.12, 'sine', 0.15);
            playTone(659, 0.12, 'sine', 0.13, 0.1);
            playTone(784, 0.15, 'sine', 0.12, 0.2);
            playTone(1047, 0.25, 'sine', 0.1, 0.3);
        },
        selectScam() {
            // Harsh buzzer
            playTone(150, 0.3, 'sawtooth', 0.18);
            playTone(140, 0.3, 'square', 0.12, 0.05);
            playNoise(0.15, 0.12);
        },
        selectBad() {
            // Descending "uh oh"
            playTone(440, 0.12, 'triangle', 0.12);
            playTone(330, 0.15, 'triangle', 0.1, 0.1);
            playTone(220, 0.2, 'triangle', 0.08, 0.2);
        },
        timerWarning() {
            playTone(880, 0.08, 'square', 0.1);
            playTone(880, 0.08, 'square', 0.08, 0.15);
        },
        levelWin() {
            // Triumphant fanfare
            const notes = [523, 659, 784, 1047, 784, 1047, 1319];
            notes.forEach((f, i) => {
                playTone(f, 0.2, 'sine', 0.12, i * 0.12);
                playTone(f * 0.5, 0.2, 'triangle', 0.06, i * 0.12);
            });
        },
        levelLose() {
            // Sad descending
            const notes = [440, 415, 370, 330, 294, 220];
            notes.forEach((f, i) => {
                playTone(f, 0.25, 'sine', 0.1, i * 0.18);
                playTone(f * 0.75, 0.25, 'triangle', 0.05, i * 0.18);
            });
        },
        startGame() {
            playTone(330, 0.1, 'square', 0.08);
            playTone(440, 0.1, 'square', 0.08, 0.1);
            playTone(550, 0.15, 'square', 0.1, 0.2);
        },
        roommateOuch() {
            // "Ow!" — surprised descending yelp + soft thud
            playTone(520, 0.06, 'sine', 0.18);
            playTone(480, 0.08, 'sine', 0.14, 0.05);
            playTone(380, 0.12, 'triangle', 0.1, 0.1);
            playTone(260, 0.18, 'triangle', 0.07, 0.2);
            playNoise(0.05, 0.12);
        },
        windowOpen() {
            // Creaky window opening sound
            playTone(180, 0.15, 'sawtooth', 0.08);
            playTone(220, 0.2, 'sawtooth', 0.06, 0.1);
            playTone(160, 0.25, 'sawtooth', 0.05, 0.2);
            playNoise(0.2, 0.06);
        },
        drillNoise() {
            // Electric drill — harsh oscillating noise
            if (!ctx || muted) return;
            const duration = 1.5;
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();

            osc1.type = 'sawtooth';
            osc1.frequency.value = 180;
            osc2.type = 'square';
            osc2.frequency.value = 185;

            // LFO modulates pitch for that wobble
            lfo.type = 'sine';
            lfo.frequency.value = 25;
            lfoGain.gain.value = 40;
            lfo.connect(lfoGain);
            lfoGain.connect(osc1.frequency);
            lfoGain.connect(osc2.frequency);

            gain.gain.setValueAtTime(0.14, ctx.currentTime);
            gain.gain.setValueAtTime(0.14, ctx.currentTime + duration - 0.2);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

            osc1.connect(gain);
            osc2.connect(gain);

            // Add noise layer
            const bufSize = ctx.sampleRate * duration;
            const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * 0.3;
            const noise = ctx.createBufferSource();
            noise.buffer = buf;
            const nGain = ctx.createGain();
            nGain.gain.value = 0.08;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 800;
            bp.Q.value = 2;
            noise.connect(bp);
            bp.connect(nGain);
            nGain.connect(gain);

            gain.connect(ctx.destination);
            osc1.start(); osc2.start(); lfo.start(); noise.start();
            osc1.stop(ctx.currentTime + duration);
            osc2.stop(ctx.currentTime + duration);
            lfo.stop(ctx.currentTime + duration);
            noise.stop(ctx.currentTime + duration);
        },
        wrongClick() {
            // Short error buzz
            playTone(200, 0.08, 'square', 0.12);
            playTone(150, 0.1, 'square', 0.08, 0.05);
            playNoise(0.04, 0.1);
        },
        clueFound() {
            // Discovery chime
            playTone(659, 0.1, 'sine', 0.14);
            playTone(880, 0.12, 'sine', 0.12, 0.08);
            playTone(1047, 0.18, 'sine', 0.1, 0.16);
            playTone(1319, 0.3, 'sine', 0.08, 0.26);
        },
        faucetDrip() {
            // Weak water drip — tiny "tick...tick...tick" sounds
            if (!ctx || muted) return;
            const dripCount = 5;
            for (let i = 0; i < dripCount; i++) {
                const delay = i * 0.35;
                // Each drip: short high ping + tiny noise splash
                playTone(1800 + Math.random() * 400, 0.04, 'sine', 0.08, delay);
                playTone(900 + Math.random() * 200, 0.06, 'sine', 0.04, delay + 0.03);
                // Tiny splash noise
                setTimeout(() => {
                    if (!ctx || muted) return;
                    const splashLen = 0.03;
                    const buf = ctx.createBuffer(1, ctx.sampleRate * splashLen, ctx.sampleRate);
                    const d = buf.getChannelData(0);
                    for (let j = 0; j < d.length; j++) {
                        d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 4) * 0.3;
                    }
                    const src = ctx.createBufferSource();
                    src.buffer = buf;
                    const g = ctx.createGain();
                    g.gain.value = 0.05;
                    const hp = ctx.createBiquadFilter();
                    hp.type = 'highpass';
                    hp.frequency.value = 2500;
                    src.connect(hp);
                    hp.connect(g);
                    g.connect(ctx.destination);
                    src.start();
                }, delay * 1000);
            }
        },
        furnitureMove() {
            // Heavy furniture scraping/dragging sound
            if (!ctx || muted) return;
            const duration = 1.2;
            // Low rumble
            const bufSize = ctx.sampleRate * duration;
            const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) {
                const t = i / ctx.sampleRate;
                // Grinding noise with amplitude envelope
                const env = Math.min(t * 5, 1) * Math.max(0, 1 - (t - 0.8) * 3);
                d[i] = (Math.random() * 2 - 1) * env * 0.5;
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const g = ctx.createGain();
            g.gain.value = 0.15;
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.value = 400;
            src.connect(lp);
            lp.connect(g);
            g.connect(ctx.destination);
            src.start();
            // Add scraping tones
            playTone(80, 0.4, 'sawtooth', 0.1);
            playTone(100, 0.3, 'sawtooth', 0.08, 0.2);
            playTone(60, 0.5, 'triangle', 0.06, 0.5);
            // Thud at end
            playTone(50, 0.15, 'sine', 0.12, 0.9);
            playNoise(0.08, 0.1);
        },
        girlScream() {
            // Short startled scream / shriek
            if (!ctx || muted) return;
            // Rising then falling high-pitched tone
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(1200, ctx.currentTime + 0.1);
            osc.frequency.linearRampToValueAtTime(900, ctx.currentTime + 0.4);
            osc.frequency.linearRampToValueAtTime(500, ctx.currentTime + 0.6);
            gain.gain.setValueAtTime(0.18, ctx.currentTime);
            gain.gain.setValueAtTime(0.18, ctx.currentTime + 0.15);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.65);
            // Second harmonic for richer sound
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(900, ctx.currentTime);
            osc2.frequency.linearRampToValueAtTime(1800, ctx.currentTime + 0.1);
            osc2.frequency.linearRampToValueAtTime(1300, ctx.currentTime + 0.4);
            g2.gain.setValueAtTime(0.08, ctx.currentTime);
            g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
            osc2.connect(g2);
            g2.connect(ctx.destination);
            osc2.start();
            osc2.stop(ctx.currentTime + 0.55);
            // Startled gasp noise burst
            playNoise(0.12, 0.15);
        }
    };

    // --- Background Music (procedural lo-fi loop) ---
    const bgmNotes = [
        262, 294, 330, 392, 440,   // C4 pentatonic
        523, 440, 392, 330, 294,
        262, 330, 392, 440, 523,
        440, 392, 330, 294, 262,
    ];

    function startBGM() {
        if (!ctx || bgmInterval) return;
        let noteIdx = 0;
        const tempo = 220;

        function playBgmNote() {
            if (!ctx || muted) return;
            const freq = bgmNotes[noteIdx % bgmNotes.length];
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.07, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
            osc.connect(gain);
            gain.connect(bgmGain);
            osc.start();
            osc.stop(ctx.currentTime + 0.4);

            if (noteIdx % 4 === 0) {
                const bass = ctx.createOscillator();
                const bg = ctx.createGain();
                bass.type = 'triangle';
                bass.frequency.value = freq * 0.25;
                bg.gain.setValueAtTime(0.1, ctx.currentTime);
                bg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
                bass.connect(bg);
                bg.connect(bgmGain);
                bass.start();
                bass.stop(ctx.currentTime + 0.55);
            }
            noteIdx++;
        }

        playBgmNote();
        bgmInterval = setInterval(playBgmNote, tempo);
    }

    function stopBGM() {
        if (bgmInterval) {
            clearInterval(bgmInterval);
            bgmInterval = null;
        }
    }

    // --- Level 2 BGM (suspenseful detective vibe) ---
    const bgm2Notes = [
        196, 220, 262, 247, 220, 196,
        175, 196, 220, 262, 247, 220,
        294, 262, 247, 220, 196, 175,
        165, 175, 196, 220, 196, 175,
    ];

    function startBGM2() {
        if (!ctx || bgmInterval) return;
        let noteIdx = 0;
        const tempo = 300;

        function playBgm2Note() {
            if (!ctx || muted) return;
            const freq = bgm2Notes[noteIdx % bgm2Notes.length];
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
            osc.connect(gain);
            gain.connect(bgmGain);
            osc.start();
            osc.stop(ctx.currentTime + 0.55);

            if (noteIdx % 3 === 0) {
                const pad = ctx.createOscillator();
                const pg = ctx.createGain();
                pad.type = 'sine';
                pad.frequency.value = freq * 0.5;
                pg.gain.setValueAtTime(0.04, ctx.currentTime);
                pg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
                pad.connect(pg);
                pg.connect(bgmGain);
                pad.start();
                pad.stop(ctx.currentTime + 0.85);
            }
            noteIdx++;
        }

        playBgm2Note();
        bgmInterval = setInterval(playBgm2Note, tempo);
    }

    function toggle() {
        muted = !muted;
        if (muted) stopBGM();
        return muted;
    }

    return { init, sfx, startBGM, startBGM2, stopBGM, toggle, isMuted: () => muted };
})();
