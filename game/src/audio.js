// Striker Showdown — audio.js
// Every sound is synthesised with WebAudio: a boot thump, a referee whistle, a crowd
// that swells on a goal. No audio files, no network, and the game stays silent until
// the player first interacts, as browsers require.

export function createAudio() {
  let context = null;
  let master = null;
  let crowdGain = null;
  let crowdSource = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      startCrowdBed();
      return true;
    } catch {
      return false;
    }
  }

  // A looping band of filtered noise sits under the match at a low murmur.
  function startCrowdBed() {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    crowdSource = context.createBufferSource();
    crowdSource.buffer = buffer;
    crowdSource.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = context.createGain();
    crowdGain.gain.value = 0.035;
    crowdSource.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(master);
    crowdSource.start();
  }

  function tone(frequency, duration, type, volume, when = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  return {
    // Call from the first key or click so the browser unlocks sound.
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    kick(power) {
      if (!ensureContext() || muted) return;
      tone(150 + power * 60, 0.09, 'sine', 0.5);
      tone(70, 0.12, 'triangle', 0.4);
    },
    pass() {
      if (!ensureContext() || muted) return;
      tone(320, 0.07, 'sine', 0.3);
    },
    // Two short blasts for a goal, one long blast for full time.
    whistle(kind) {
      if (!ensureContext() || muted) return;
      if (kind === 'goal') {
        tone(2350, 0.16, 'square', 0.12);
        tone(2350, 0.28, 'square', 0.12, 0.2);
      } else if (kind === 'fulltime') {
        tone(2350, 0.3, 'square', 0.12);
        tone(2350, 0.3, 'square', 0.12, 0.35);
        tone(2350, 0.7, 'square', 0.12, 0.7);
      } else {
        tone(2350, 0.2, 'square', 0.12);
      }
    },
    // The crowd bed surges, then settles back to its murmur over a few seconds.
    crowdRoar() {
      if (!ensureContext() || muted || !crowdGain) return;
      const now = context.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
      crowdGain.gain.linearRampToValueAtTime(0.32, now + 0.25);
      crowdGain.gain.linearRampToValueAtTime(0.035, now + 4.5);
    },
  };
}
