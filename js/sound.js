"use strict";

// ── Web Audio API Sound System ─────────────────────────────────────────────
// Lazy-initialized context (browsers block audio until user interaction).
// All sounds are synthesized — no external files.

var SOUND = (function() {
  var ctx = null;
  var masterGain = null;
  var muted = false;
  var initialized = false;

  function ensureContext() {
    if (initialized) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.4;
      masterGain.connect(ctx.destination);
      initialized = true;
    } catch (e) {
      console.warn("Audio not supported:", e);
    }
    return ctx;
  }

  // Resume context if suspended (mobile requires gesture)
  function resume() {
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  // Play a simple tone with envelope
  function tone(freq, duration, type, vol) {
    ensureContext();
    if (!ctx || muted) return;
    resume();

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;

    var now = ctx.currentTime;
    var peakVol = (vol != null ? vol : 0.3);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peakVol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // Play a frequency sweep
  function sweep(fromFreq, toFreq, duration, type, vol) {
    ensureContext();
    if (!ctx || muted) return;
    resume();

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(fromFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), ctx.currentTime + duration);

    var peakVol = (vol != null ? vol : 0.3);
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(peakVol, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(g);
    g.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  // Play a sequence of notes (like a jingle)
  function sequence(notes, type) {
    ensureContext();
    if (!ctx || muted) return;
    resume();

    var t = ctx.currentTime;
    notes.forEach(function(n) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = n.freq;

      g.gain.setValueAtTime(0, t + n.offset);
      g.gain.linearRampToValueAtTime(n.vol || 0.25, t + n.offset + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + n.offset + n.dur);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(t + n.offset);
      osc.stop(t + n.offset + n.dur + 0.05);
    });
  }

  // Noise burst (for percussive/impact sounds)
  function noise(duration, freq, vol) {
    ensureContext();
    if (!ctx || muted) return;
    resume();

    var bufferSize = Math.floor(ctx.sampleRate * duration);
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    var src = ctx.createBufferSource();
    src.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 2000;

    var g = ctx.createGain();
    g.gain.value = vol != null ? vol : 0.2;

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start();
  }

  // ── Sound effect bank ──────────────────────────────────────────────────

  function click() {
    tone(800 + Math.random() * 80, 0.06, "triangle", 0.15);
  }

  function clickFever() {
    tone(1000 + Math.random() * 150, 0.08, "square", 0.18);
  }

  function trackCreate() {
    sequence([
      { freq: 523, offset: 0,    dur: 0.1, vol: 0.2 },  // C5
      { freq: 659, offset: 0.08, dur: 0.1, vol: 0.2 },  // E5
      { freq: 784, offset: 0.16, dur: 0.15, vol: 0.2 }, // G5
    ], "triangle");
  }

  function releaseSuccess() {
    sequence([
      { freq: 523, offset: 0,    dur: 0.12, vol: 0.25 }, // C5
      { freq: 659, offset: 0.1,  dur: 0.12, vol: 0.25 }, // E5
      { freq: 784, offset: 0.2,  dur: 0.12, vol: 0.25 }, // G5
      { freq: 1047, offset: 0.3, dur: 0.3,  vol: 0.28 }, // C6
    ], "sine");
  }

  function releaseFail() {
    sweep(400, 120, 0.4, "sawtooth", 0.2);
  }

  function feverStart() {
    sweep(220, 880, 0.35, "sawtooth", 0.18);
    setTimeout(function() {
      sequence([
        { freq: 659, offset: 0,    dur: 0.1, vol: 0.22 },
        { freq: 880, offset: 0.08, dur: 0.15, vol: 0.22 },
      ], "square");
    }, 100);
  }

  function relicDrop() {
    sequence([
      { freq: 880,  offset: 0,    dur: 0.1,  vol: 0.2 },
      { freq: 1175, offset: 0.1,  dur: 0.1,  vol: 0.2 },
      { freq: 1568, offset: 0.2,  dur: 0.1,  vol: 0.2 },
      { freq: 2093, offset: 0.3,  dur: 0.25, vol: 0.22 },
    ], "triangle");
  }

  function legendary() {
    // Bigger chime for SSS / Legendary / Mu
    sequence([
      { freq: 523,  offset: 0,    dur: 0.15, vol: 0.25 },
      { freq: 659,  offset: 0.1,  dur: 0.15, vol: 0.25 },
      { freq: 784,  offset: 0.2,  dur: 0.15, vol: 0.25 },
      { freq: 1047, offset: 0.3,  dur: 0.2,  vol: 0.28 },
      { freq: 1319, offset: 0.45, dur: 0.25, vol: 0.3  },
      { freq: 1568, offset: 0.6,  dur: 0.5,  vol: 0.3  },
    ], "sine");
  }

  function stageAdvance() {
    sequence([
      { freq: 392, offset: 0,    dur: 0.15, vol: 0.25 }, // G4
      { freq: 523, offset: 0.12, dur: 0.15, vol: 0.25 }, // C5
      { freq: 659, offset: 0.24, dur: 0.15, vol: 0.25 }, // E5
      { freq: 784, offset: 0.36, dur: 0.3,  vol: 0.28 }, // G5
    ], "triangle");
  }

  function eventToast() {
    tone(880, 0.1, "sine", 0.18);
    setTimeout(function() { tone(1175, 0.12, "sine", 0.18); }, 70);
  }

  function eventBad() {
    sweep(500, 180, 0.25, "sawtooth", 0.18);
  }

  function purchase() {
    tone(523, 0.08, "sine", 0.18);
    setTimeout(function() { tone(784, 0.1, "sine", 0.18); }, 60);
  }

  function error() {
    tone(200, 0.15, "sawtooth", 0.15);
  }

  // ── Mute control ──
  function setMuted(m) {
    muted = m;
    if (masterGain) masterGain.gain.value = m ? 0 : 0.4;
  }

  function isMuted() {
    return muted;
  }

  return {
    click: click,
    clickFever: clickFever,
    trackCreate: trackCreate,
    releaseSuccess: releaseSuccess,
    releaseFail: releaseFail,
    feverStart: feverStart,
    relicDrop: relicDrop,
    legendary: legendary,
    stageAdvance: stageAdvance,
    eventToast: eventToast,
    eventBad: eventBad,
    purchase: purchase,
    error: error,
    setMuted: setMuted,
    isMuted: isMuted,
    ensureContext: ensureContext,
  };
})();
