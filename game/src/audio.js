// audio.js — tiny synthesized sound effects.
// One job: WebAudio bleeps for card plays, hits, wins and losses. No audio
// files are shipped; every sound is an oscillator, so the game stays
// offline and self-contained. Silent until the player first interacts,
// as browsers require.

const AudioFX = {
  ctx: null,
  enabled: true,

  ensure: function () {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone: function (freq, dur, type, vol, when) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  playCard: function () { this.tone(520, 0.09, 'triangle', 0.07); this.tone(780, 0.12, 'triangle', 0.05, 0.05); },
  hit: function () { this.tone(180, 0.12, 'sawtooth', 0.06); },
  block: function () { this.tone(320, 0.08, 'sine', 0.05); },
  enemyTurn: function () { this.tone(140, 0.16, 'square', 0.04); },
  win: function () { this.tone(523, 0.14, 'triangle', 0.07); this.tone(659, 0.14, 'triangle', 0.07, 0.12); this.tone(784, 0.22, 'triangle', 0.07, 0.24); },
  lose: function () { this.tone(220, 0.3, 'sawtooth', 0.05); this.tone(165, 0.4, 'sawtooth', 0.05, 0.18); },
  click: function () { this.tone(660, 0.05, 'sine', 0.04); },
};
