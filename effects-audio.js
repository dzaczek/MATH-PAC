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
  const [from, to, length] = sweeps[cue];
  const now = context.currentTime;
  const source = context.createOscillator();
  const volume = context.createGain();
  source.type = cue === 'switch' || cue === 'bite' ? 'triangle' : 'sine';
  source.frequency.setValueAtTime(from, now);
  source.frequency.exponentialRampToValueAtTime(to, now + length);
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.085, now + 0.009);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + length);
  source.connect(volume).connect(context.destination);
  source.start(now);
  source.stop(now + length);
}
