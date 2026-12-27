// A captured flag survives a monster encounter; the last point opens the exit.
export const flags = [3, 6, 9];
export function checkpointStep(progress) {
  if (progress >= 10) return 10;
  return flags.findLast((n) => n <= progress) ?? 0;
}
