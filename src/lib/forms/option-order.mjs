function hashSeed(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextUint(state) {
  let x = state || 1;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

/**
 * Deterministically shuffles `options` and aligned `optionKeys` for a visitor seed.
 */
export function orderFieldOptions(field, seed) {
  if (
    !field?.randomizeOptions ||
    !seed ||
    !["select", "multiselect", "ranking"].includes(field.type) ||
    !Array.isArray(field.options) ||
    field.options.length < 2
  ) {
    return field;
  }
  const indices = field.options.map((_, idx) => idx);
  let state = hashSeed(`${seed}:${field.id}`);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    state = nextUint(state);
    const j = state % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return {
    ...field,
    options: indices.map((idx) => field.options[idx]),
    ...(Array.isArray(field.optionKeys) && field.optionKeys.length === field.options.length
      ? { optionKeys: indices.map((idx) => field.optionKeys[idx]) }
      : {}),
  };
}
