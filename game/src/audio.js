// The Keeper's Study — sound.
// Synthesised with WebAudio only: no audio files, no network. A click, a
// lock's thunk, a wrong code's low buzz, and a small dawn arpeggio for the
// escape. Audio starts on the first user gesture, as browsers require.

let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, ac.currentTime + at);
  g.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

export function playSound(name) {
  try {
    switch (name) {
      case 'click':
        tone(660, 0, 0.06, 'triangle', 0.08);
        break;
      case 'unlock':
        tone(392, 0, 0.12, 'sine', 0.12);
        tone(523, 0.09, 0.16, 'sine', 0.12);
        break;
      case 'error':
        tone(160, 0, 0.22, 'sawtooth', 0.07);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, 'sine', 0.12));
        break;
      default:
        break;
    }
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

// The game loop asks for the sound that matches what just changed.
export function soundFor(state, prev) {
  if (state.won && !prev.won) return 'win';
  if ((state.drawerOpen && !prev.drawerOpen) || (state.safeOpen && !prev.safeOpen)) return 'unlock';
  if (state.shake > 0 && prev.shake === 0) return 'error';
  return null;
}
