/**
 * Workout Music Engine (Web Audio Procedural Synth)
 * 100% offline, zero network latency, pure Web Audio synthesis.
 * Built for high-intensity gym performance (Dark Synthwave, Phonk, Industrial Metal).
 */

class WorkoutMusicEngine {
  constructor(audioContextGetter) {
    this.getAudioCtx = audioContextGetter;
    this.isPlaying = false;
    this.currentTrack = 'overdrive'; // 'overdrive' | 'phonk' | 'doom'
    this.volume = 0.65; // default 65% volume
    this.masterGainNode = null;
    this.distortionCurve = null;

    // Scheduler parameters (A Tale of Two Clocks pattern)
    this.bpm = 128;
    this.currentStep = 0; // 0 to 31 (2 bars of 16th notes)
    this.nextNoteTime = 0.0;
    this.timerId = null;
    this.scheduleAheadTime = 0.12; // 120ms lookahead
    this.lookaheadInterval = 25; // check every 25ms

    // Listener for UI beat visualizer
    this.onBeatCallback = null;
  }

  // Precomputed distortion curve for Berserker Doom mode
  getDistortionCurve(amount = 35) {
    if (this.distortionCurve) return this.distortionCurve;
    const k = typeof amount === 'number' ? amount : 35;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    this.distortionCurve = curve;
    return curve;
  }

  setBeatCallback(cb) {
    this.onBeatCallback = cb;
  }

  setVolume(newVol) {
    this.volume = Math.max(0, Math.min(1, newVol));
    if (this.masterGainNode) {
      const ctx = this.getAudioCtx();
      if (ctx) {
        this.masterGainNode.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGainNode.gain.setValueAtTime(this.volume, ctx.currentTime);
      }
    }
  }

  setTrack(trackKey) {
    if (trackKey === this.currentTrack) return;
    this.currentTrack = trackKey;
    if (trackKey === 'phonk') {
      this.bpm = 138;
    } else if (trackKey === 'doom') {
      this.bpm = 126;
    } else {
      this.bpm = 128; // overdrive
    }
  }

  duck(amount = 0.35, duration = 0.6) {
    if (!this.isPlaying || !this.masterGainNode) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      this.masterGainNode.gain.cancelScheduledValues(now);
      this.masterGainNode.gain.setValueAtTime(this.volume * amount, now);
      this.masterGainNode.gain.linearRampToValueAtTime(this.volume, now + duration);
    } catch {
      // ignore ramp collisions
    }
  }

  initAudioGraph(ctx) {
    if (this.masterGainNode) return;

    this.masterGainNode = ctx.createGain();
    this.masterGainNode.gain.setValueAtTime(this.volume, ctx.currentTime);

    // Studio Master Compressor for heavy gym punch
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    this.compressor.knee.setValueAtTime(6, ctx.currentTime);
    this.compressor.ratio.setValueAtTime(8, ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    this.compressor.release.setValueAtTime(0.12, ctx.currentTime);

    // Spatial Arena Stereo Delay Bus (gives synths stadium width)
    this.delayNode = ctx.createDelay();
    this.delayNode.delayTime.setValueAtTime(0.23, ctx.currentTime); // ~130 BPM 8th-note echo

    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.32, ctx.currentTime);

    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.setValueAtTime(2800, ctx.currentTime);

    this.delayNode.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);

    this.delayGain = ctx.createGain();
    this.delayGain.gain.setValueAtTime(0.28, ctx.currentTime);
    this.delayFilter.connect(this.delayGain);
    this.delayGain.connect(this.masterGainNode);

    this.masterGainNode.connect(this.compressor);
    this.compressor.connect(ctx.destination);
  }

  start() {
    const ctx = this.getAudioCtx();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    if (this.isPlaying) return true;

    // Initialize audio graph safely once
    this.initAudioGraph(ctx);

    // Smooth volume fade-in
    try {
      this.masterGainNode.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.masterGainNode.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 0.04);
    } catch {
      // ignore
    }

    this.isPlaying = true;
    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;

    // Start lookahead scheduler
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this.scheduler(), this.lookaheadInterval);
    return true;
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isPlaying = false;
    this.currentStep = 0;

    if (this.masterGainNode) {
      const ctx = this.getAudioCtx();
      if (ctx) {
        try {
          this.masterGainNode.gain.cancelScheduledValues(ctx.currentTime);
          this.masterGainNode.gain.setValueAtTime(this.masterGainNode.gain.value, ctx.currentTime);
          this.masterGainNode.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
        } catch {
          // ignore
        }
      }
    }
  }

  // Final cleanup on page unmount
  destroy() {
    this.stop();
    try {
      this.masterGainNode?.disconnect();
      this.masterGainNode = null;
      this.compressor?.disconnect();
      this.compressor = null;
      this.delayNode?.disconnect();
      this.delayNode = null;
      this.delayFeedback?.disconnect();
      this.delayFeedback = null;
      this.delayFilter?.disconnect();
      this.delayFilter = null;
      this.delayGain?.disconnect();
      this.delayGain = null;
    } catch {
      // ignore
    }
  }

  scheduler() {
    const ctx = this.getAudioCtx();
    if (!ctx || !this.isPlaying) return;

    while (this.nextNoteTime < ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextNoteTime);
      this.advanceStep();
    }
  }

  advanceStep() {
    const secondsPerBeat = 60.0 / this.bpm;
    const secondsPer16th = secondsPerBeat * 0.25;
    this.nextNoteTime += secondsPer16th;
    this.currentStep = (this.currentStep + 1) % 32;
  }

  scheduleStep(step, time) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;

    if (this.onBeatCallback && step % 4 === 0) {
      // Notify UI on quarter beats for visual pumping
      setTimeout(() => {
        if (this.isPlaying && this.onBeatCallback) {
          this.onBeatCallback(step);
        }
      }, Math.max(0, (time - ctx.currentTime) * 1000));
    }

    if (this.currentTrack === 'overdrive') {
      this.playOverdriveStep(ctx, step, time);
    } else if (this.currentTrack === 'phonk') {
      this.playPhonkStep(ctx, step, time);
    } else {
      this.playDoomStep(ctx, step, time);
    }
  }

  /* ──────────────────────────────────────────────────────────
     1. TRACK: CYBER OVERDRIVE (Dark Synthwave / Cyberpunk)
     ────────────────────────────────────────────────────────── */
  playOverdriveStep(ctx, step, time) {
    const dest = this.masterGainNode;
    if (!dest) return;

    // Four-on-the-floor Punch Kick (steps 0, 4, 8, 12, 16, 20, 24, 28)
    if (step % 4 === 0) {
      this.triggerKick(ctx, dest, time, 150, 42, 0.14, 0.85);
    }

    // Snare / Clap on beats 2 & 4 (steps 4, 12, 20, 28)
    if (step === 4 || step === 12 || step === 20 || step === 28) {
      this.triggerSnare(ctx, dest, time + 0.002, 0.5);
    }

    // Driving 8th & 16th Hi-Hats
    if (step % 2 === 1) {
      // Offbeat open/accented hi-hat
      this.triggerHiHat(ctx, dest, time, 0.08, 0.35, 7500);
    } else if (step % 4 !== 0) {
      // 16th ghost hi-hat
      this.triggerHiHat(ctx, dest, time, 0.035, 0.18, 9000);
    }

    // Rolling 16th Acid / Synth Bassline (D Minor)
    // Notes: D1 (36.7Hz), D2 (73.4Hz), F1 (43.6Hz), C2 (65.4Hz)
    const dNotes = [73.42, 36.71, 73.42, 73.42, 87.31, 36.71, 73.42, 98.0];
    const freq = step < 16 ? dNotes[step % 8] : (step < 24 ? [58.27, 29.14, 58.27, 65.41][step % 4] : dNotes[step % 8]);
    this.triggerRollingBass(ctx, dest, time, freq, 0.11, 0.45);

    // Synth Chord Stab (Every 8 steps)
    if (step === 0 || step === 8 || step === 16 || step === 24) {
      const chordFreqs = step < 16 ? [146.83, 174.61, 220.0] : [116.54, 146.83, 174.61]; // Dm or Bb
      this.triggerSynthPad(ctx, dest, time, chordFreqs, 0.4, 0.22);
    }
  }

  /* ──────────────────────────────────────────────────────────
     2. TRACK: REAPER PHONK (Heavy Drift Phonk & 808 Bass)
     ────────────────────────────────────────────────────────── */
  playPhonkStep(ctx, destStep, time) {
    const dest = this.masterGainNode;
    if (!dest) return;

    // Syncopated 808 Sub-Bass Drops (steps 0, 6, 10, 16, 22, 26)
    if (destStep === 0 || destStep === 6 || destStep === 10 || destStep === 16 || destStep === 22 || destStep === 26) {
      this.trigger808Sub(ctx, dest, time, 85, 34, 0.32, 0.95);
    }

    // Sharp Trap Snare (beats 4, 12, 20, 28)
    if (destStep === 4 || destStep === 12 || destStep === 20 || destStep === 28) {
      this.triggerSnare(ctx, dest, time, 0.65, true);
    }

    // Rapid Phonk Hi-Hats with rolls on last 2 steps of bar
    if (destStep === 14 || destStep === 15 || destStep === 30 || destStep === 31) {
      this.triggerHiHat(ctx, dest, time, 0.025, 0.35, 10000);
    } else if (destStep % 2 === 0) {
      this.triggerHiHat(ctx, dest, time, 0.04, 0.22, 8500);
    }

    // Iconic Memphis Phonk Cowbell Lead Riff
    // Pattern: D5 (587Hz), F5 (698Hz), D5, G5 (784Hz), F5, D5, C5 (523Hz), D5
    const bellSteps = [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30];
    const bellPitches = [587.33, 698.46, 587.33, 783.99, 698.46, 587.33, 523.25, 587.33, 698.46, 783.99, 880.0, 587.33];
    const bellIdx = bellSteps.indexOf(destStep);
    if (bellIdx !== -1) {
      const bellFreq = bellPitches[bellIdx % bellPitches.length];
      this.triggerPhonkCowbell(ctx, dest, time, bellFreq, 0.16, 0.4);
    }
  }

  /* ──────────────────────────────────────────────────────────
     3. TRACK: BERSERKER DOOM (Industrial Metal Slam & Chug)
     ────────────────────────────────────────────────────────── */
  playDoomStep(ctx, step, time) {
    const dest = this.masterGainNode;
    if (!dest) return;

    // Relentless Industrial Double-Bass Kick
    if (step % 2 === 0) {
      this.triggerKick(ctx, dest, time, 180, 48, 0.1, 0.9);
    }

    // Industrial Clang / Metallic Snare on 4, 12, 20, 28
    if (step === 4 || step === 12 || step === 20 || step === 28) {
      this.triggerIndustrialSnare(ctx, dest, time, 0.55);
    }

    // 16th-note Chugging Distorted Guitar / Bass Saw
    // Notes: Low D1 (36.7Hz) and Drop C (32.7Hz)
    const chugPitch = step < 16 ? 36.71 : (step < 24 ? 32.7 : 36.71);
    this.triggerDistortedChug(ctx, dest, time, chugPitch, 0.12, 0.42);

    // Doom Dark Drone Pulse on step 0 and 16
    if (step === 0 || step === 16) {
      this.triggerDarkDrone(ctx, dest, time, 73.42, 0.8, 0.25);
    }
  }

  /* ──────────────────────────────────────────────────────────
     INSTRUMENT SYNTHESIS PRIMITIVES
     ────────────────────────────────────────────────────────── */

  // Punchy Kick Drum with Transient Punch Click
  triggerKick(ctx, dest, time, startFreq, endFreq, decay, gainVal) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + decay);

    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay + 0.05);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + decay + 0.06);

    // High-frequency transient punch click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1200, time);
    click.frequency.exponentialRampToValueAtTime(60, time + 0.012);
    clickGain.gain.setValueAtTime(gainVal * 0.45, time);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);
    click.connect(clickGain);
    clickGain.connect(dest);
    click.start(time);
    click.stop(time + 0.015);
  }

  // 808 Sub Kick Drop
  trigger808Sub(ctx, dest, time, startFreq, endFreq, decay, gainVal) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.08);

    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  // Snare / Trap Clap
  triggerSnare(ctx, dest, time, gainVal, isTrap = false) {
    // Noise snap
    const bufferSize = Math.floor(ctx.sampleRate * (isTrap ? 0.12 : 0.16));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isTrap ? 2400 : 1800;
    filter.Q.value = 1.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(gainVal, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + (isTrap ? 0.12 : 0.16));

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);

    noise.start(time);
    noise.stop(time + (isTrap ? 0.13 : 0.17));

    // Low body tone
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, time);
    osc.frequency.exponentialRampToValueAtTime(60, time + 0.07);

    bodyGain.gain.setValueAtTime(gainVal * 0.6, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);

    osc.connect(bodyGain);
    bodyGain.connect(dest);

    osc.start(time);
    osc.stop(time + 0.08);
  }

  // Industrial Snare (metallic clang)
  triggerIndustrialSnare(ctx, dest, time, gainVal) {
    this.triggerSnare(ctx, dest, time, gainVal * 0.8);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(120, time + 0.1);

    gain.gain.setValueAtTime(gainVal * 0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + 0.11);
  }

  // Hi-Hat
  triggerHiHat(ctx, dest, time, decay, gainVal, freq = 8000) {
    const bufferSize = Math.floor(ctx.sampleRate * decay);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(time);
    noise.stop(time + decay + 0.01);
  }

  // Rolling 16th Bassline (Resonant Filter Sweep)
  triggerRollingBass(ctx, dest, time, freq, duration, gainVal) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.value = 5.0; // resonant acid snap
    filter.frequency.setValueAtTime(320, time);
    filter.frequency.exponentialRampToValueAtTime(1600, time + 0.02);
    filter.frequency.exponentialRampToValueAtTime(280, time + duration);

    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  // Phonk Cowbell (Memphis 808 Style)
  triggerPhonkCowbell(ctx, dest, time, freq, duration, gainVal) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'square';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.48, time); // detuned upper harmonic

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.15, time);
    filter.Q.value = 4.0;

    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    if (this.delayNode) {
      gain.connect(this.delayNode);
    }

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.01);
    osc2.stop(time + duration + 0.01);
  }

  // Distorted Chug (Berserker Doom)
  triggerDistortedChug(ctx, dest, time, freq, duration, gainVal) {
    const osc = ctx.createOscillator();
    const shaper = ctx.createWaveShaper();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    shaper.curve = this.getDistortionCurve(45);
    shaper.oversample = '2x';

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(600, time + duration);

    gain.gain.setValueAtTime(gainVal, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  // Synth Pad / Chord Stabs
  triggerSynthPad(ctx, dest, time, freqs, duration, gainVal) {
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(gainVal / freqs.length, time + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(dest);
      if (this.delayNode) {
        gain.connect(this.delayNode);
      }

      osc.start(time);
      osc.stop(time + duration + 0.02);
    });
  }

  // Doom Dark Drone
  triggerDarkDrone(ctx, dest, time, freq, duration, gainVal) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.value = 350;

    gain.gain.setValueAtTime(0.01, time);
    gain.gain.linearRampToValueAtTime(gainVal, time + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }
}

export default WorkoutMusicEngine;
