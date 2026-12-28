// Short, non-musical cues leave room for the spoken instructions.
const sweeps = {
  bubble: [290, 880, 0.11],
  bite: [480, 115, 0.09],
  switch: [210, 90, 0.055],
  flag: [420, 1150, 0.19],
  shield: [165, 490, 0.27],
  portal: [120, 970, 0.42],
};

export function playCue(context, muted, cue) {
  if (muted || context?.state !== 'running') return;
  const now = context.currentTime;
  if (cue === 'bell') {
    // The strike fades first, leaving the low hum of the bronze bell.
    for (const [frequency, length, gain] of [
      [223, 2.5, 0.036],
      [448, 1.9, 0.055],
      [537, 1.3, 0.024],
      [896, 0.85, 0.016],
      [1817, 0.18, 0.012],
    ]) sweep(context, now, frequency, frequency, length, gain, 'sine');
    return;
  }
  const [from, to, length] = sweeps[cue];
  const type = cue === 'switch' || cue === 'bite' ? 'triangle' : 'sine';
  sweep(context, now, from, to, length, 0.085, type);
}

function sweep(context, now, from, to, length, gain, type) {
  const source = context.createOscillator();
  const volume = context.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, now);
  source.frequency.exponentialRampToValueAtTime(to, now + length);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(gain, now + 0.009);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + length);
  source.connect(volume).connect(context.destination);
  source.start(now);
  source.stop(now + length);
}
