const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Keep accents and joined emoji intact in compact avatar fallbacks. */
export function nameInitial(value) {
  const name = String(value || "").trim();
  return name
    ? graphemes.segment(name)[Symbol.iterator]().next().value.segment.toLocaleUpperCase()
    : "?";
}
