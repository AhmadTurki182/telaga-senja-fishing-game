// Telaga Senja: tiny synthesized sounds (WebAudio, no audio files): a splash
// on the cast, a bright ding on the bite, a rising reel whirr, and a short
// fanfare on the catch. Silent when the browser has no audio.
export function makeSound() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, seconds, type = 'sine', gain = 0.12, when = 0) {
    const audio = ensure();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, audio.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + when + seconds);
      osc.connect(amp);
      amp.connect(audio.destination);
      osc.start(audio.currentTime + when);
      osc.stop(audio.currentTime + when + seconds);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }
  return {
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    },
    splash() {
      tone(320, 0.18, 'sine', 0.1);
      tone(180, 0.25, 'sine', 0.08, 0.05);
    },
    bite() {
      tone(880, 0.12, 'square', 0.07);
      tone(1174, 0.16, 'square', 0.07, 0.1);
    },
    snap() {
      tone(140, 0.3, 'sawtooth', 0.12);
    },
    catch() {
      tone(523, 0.14, 'triangle', 0.12);
      tone(659, 0.14, 'triangle', 0.12, 0.12);
      tone(784, 0.22, 'triangle', 0.12, 0.24);
    },
  };
}
