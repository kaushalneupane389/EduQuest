let audioContext = null;

export function isSoundEnabled() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem("eduquest_sound") !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("eduquest_sound", enabled ? "on" : "off");
    window.dispatchEvent(
      new CustomEvent("eduquest:sound", { detail: Boolean(enabled) }),
    );
  } catch {
    // Ignore storage failures (private browsing, etc.)
  }
}

function playTone(context, frequency, startOffset, duration, type = "sine", volume = 0.06) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + startOffset;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

export function playSound(kind) {
  if (typeof window === "undefined" || !isSoundEnabled()) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioContext) audioContext = new AudioCtor();
    if (audioContext.state === "suspended") audioContext.resume();

    if (kind === "correct") {
      playTone(audioContext, 523.25, 0, 0.14, "sine", 0.055);
      playTone(audioContext, 659.25, 0.09, 0.16, "sine", 0.055);
      playTone(audioContext, 783.99, 0.18, 0.24, "sine", 0.055);
    } else if (kind === "wrong") {
      playTone(audioContext, 246.94, 0, 0.16, "triangle", 0.045);
      playTone(audioContext, 185, 0.12, 0.24, "triangle", 0.045);
    } else if (kind === "win") {
      playTone(audioContext, 523.25, 0, 0.14, "sine", 0.055);
      playTone(audioContext, 659.25, 0.11, 0.14, "sine", 0.055);
      playTone(audioContext, 783.99, 0.22, 0.14, "sine", 0.055);
      playTone(audioContext, 1046.5, 0.33, 0.34, "sine", 0.06);
    } else {
      playTone(audioContext, 620, 0, 0.06, "sine", 0.03);
    }
  } catch {
    // Audio is a nice-to-have; never let it break gameplay.
  }
}
