// One free-roaming world between groups of two or three linear adventures.
export function landVariant(index) {
  return [0, 4, 8].indexOf(index % 11);
}
