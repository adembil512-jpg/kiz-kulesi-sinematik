// audio.js — Procedural Web Audio Bosphorus night soundscape (gentle water lapping, maritime breeze & soft ferry hum).
// Zero external audio assets; unlocked cleanly on first user gesture.

export function createBosphorusAudio(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.0;
  master.connect(ctx.destination);

  // Smooth fade-in to comfortable ambient level (never harsh or clipping)
  master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 2.2);

  // Create reusable 4-second looping pink-ish noise buffer
  const sampleRate = ctx.sampleRate;
  const len = sampleRate * 4;
  const buf = ctx.createBuffer(2, len, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = (b0 + b1 + b2 + w * 0.015) * 0.45;
    }
  }

  // Layer 1: Bosphorus gentle water waves lapping against Salacak stone embankment
  const waveSrc = ctx.createBufferSource();
  waveSrc.buffer = buf;
  waveSrc.loop = true;
  const waveLP = ctx.createBiquadFilter();
  waveLP.type = 'lowpass';
  waveLP.frequency.value = 340;
  waveLP.Q.value = 0.8;
  const waveGain = ctx.createGain();
  waveGain.gain.value = 0.42;

  // Slow LFO modulating wave swell cutoff & volume
  const waveLfo = ctx.createOscillator();
  waveLfo.frequency.value = 0.16;
  const waveLfoAmp = ctx.createGain();
  waveLfoAmp.gain.value = 140;
  waveLfo.connect(waveLfoAmp);
  waveLfoAmp.connect(waveLP.frequency);

  waveSrc.connect(waveLP);
  waveLP.connect(waveGain);
  waveGain.connect(master);
  waveSrc.start();
  waveLfo.start();

  // Layer 2: Soft high-altitude Bosphorus midnight breeze
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = buf;
  windSrc.loop = true;
  const windBP = ctx.createBiquadFilter();
  windBP.type = 'bandpass';
  windBP.frequency.value = 520;
  windBP.Q.value = 2.4;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.14;
  windSrc.connect(windBP);
  windBP.connect(windGain);
  windGain.connect(master);
  windSrc.start();

  // Layer 3: Distant low muffled ferry diesel engine thrum (warm 55 Hz + 110 Hz harmonic)
  const engOsc1 = ctx.createOscillator();
  engOsc1.type = 'triangle';
  engOsc1.frequency.value = 54;
  const engOsc2 = ctx.createOscillator();
  engOsc2.type = 'sine';
  engOsc2.frequency.value = 81;
  const engLP = ctx.createBiquadFilter();
  engLP.type = 'lowpass';
  engLP.frequency.value = 115;
  const engGain = ctx.createGain();
  engGain.gain.value = 0.08;
  engOsc1.connect(engLP);
  engOsc2.connect(engLP);
  engLP.connect(engGain);
  engGain.connect(master);
  engOsc1.start();
  engOsc2.start();

  let muted = false;
  return {
    setMuted(m) {
      muted = m;
      master.gain.setTargetAtTime(muted ? 0.0 : 0.32, ctx.currentTime, 0.25);
    },
    isMuted() {
      return muted;
    },
  };
}
