// A plucked string: a short burst of noise that keeps getting averaged with itself. Nothing plays until someone plucks one.
let audio = null, out = null;
const made = new Map();

const string = (hertz) => {
  if (made.has(hertz)) return made.get(hertz);
  const rate = audio.sampleRate, buffer = audio.createBuffer(1, rate * 2.4, rate), data = buffer.getChannelData(0), period = Math.round(rate / hertz);
  let soft = 0;
  for (let i = 0; i < period; i++) data[i] = soft = soft * 0.45 + (Math.random() * 2 - 1) * 0.55;
  for (let i = period; i < data.length; i++) data[i] = (data[i - period] + data[Math.max(0, i - period - 1)]) * 0.498;
  // The last stretch fades, so it never clicks off.
  for (let i = 0, end = rate * 0.3; i < end; i++) data[data.length - 1 - i] *= i / end;
  made.set(hertz, buffer);
  return buffer;
};

export const pluck = (hertz, wait = 0) => {
  try {
    if (!audio) {
      audio = new (window.AudioContext ?? window.webkitAudioContext)();
      out = audio.createDynamicsCompressor();
      out.connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume();
    const source = audio.createBufferSource(), level = audio.createGain();
    source.buffer = string(hertz);
    level.gain.value = 0.34;
    source.connect(level).connect(out);
    source.start(audio.currentTime + wait);
  } catch {
    // No sound is fine. The strings still move.
  }
};
