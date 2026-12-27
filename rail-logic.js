// Start with two simple switches, then mix widths before the four-track finale.
const widths = [2, 2, 3, 2, 3, 4, 3, 4, 2, 4];

export function makeSwitches(level, random = Math.random) {
  let previous = -1,
    streak = 0;
  return widths.map((count, i) => {
    const value = level * 10 + i;
    const pool = Array.from({ length: Math.max(1, Math.min(value, 6)) }, (_, j) =>
      Math.max(0, value - 1 - j),
    );
    const choices = Array.from(
      { length: count - 1 },
      () => pool.splice(Math.floor(random() * pool.length), 1)[0],
    );
    let track = Math.floor(random() * count);
    if (streak === 2 && track === previous) track = (track + 1) % count;
    streak = track === previous ? streak + 1 : 1;
    previous = track;
    choices.splice(track, 0, value + 1);
    return { value, choices };
  });
}
