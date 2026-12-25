// Retain counters, never response payloads. Space depends on the form, not its audience.
export function createFormAnswerAccumulator(fields) {
  const states = fields
    .flatMap((field) =>
      field.type === "matrix"
        ? (field.matrixRows || []).map((row) => ({
            ...field,
            id: field.id + "." + row.id,
            label: field.label + " · " + row.label,
            type: "multiselect",
            sourceId: field.id,
            rowId: row.id,
          }))
        : [field],
    )
    .filter((field) => !["statement", "hidden"].includes(field.type))
    .map((field) => {
      const choices = ["select", "multiselect", "checkbox", "consent"].includes(field.type);
      const numeric = ["rating", "nps", "scale"].includes(field.type);
      const min = field.type === "nps" ? 0 : Number.isInteger(field.min) ? field.min : 1;
      const max = field.type === "nps" ? 10 : (field.max ?? 5);
      const options = new Map((field.options || []).map((option) => [option, 0]));
      const other = field.allowOther === true && ["select", "multiselect"].includes(field.type);
      let otherLabel = field.otherLabel?.trim() || "Other";
      while (options.has(otherLabel)) otherLabel += " (custom)";
      if (other) options.set(otherLabel, 0);
      return {
        field,
        choices,
        numeric,
        min,
        max,
        options,
        other,
        otherLabel,
        count: 0,
        sum: 0,
        promoters: 0,
        detractors: 0,
        satisfied: 0,
        buckets: new Map(
          Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => [min + i, 0]),
        ),
        ranks: new Map(
          (field.options || []).map((label) => [label, { count: 0, sum: 0, first: 0 }]),
        ),
      };
    });
  const bySource = new Map();
  for (const state of states) {
    const key = (state.field.sourceId || state.field.id).toLowerCase();
    if (!bySource.has(key)) bySource.set(key, []);
    bySource.get(key).push(state);
  }
  const percent = (count, total) => (total ? Math.round((count / total) * 1000) / 10 : 0);
  return {
    addRow(entries) {
      const seen = new Set();
      for (const entry of Array.isArray(entries) ? entries : []) {
        const key = String(entry?.id || "").toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        for (const state of bySource.get(key) || []) {
          const value = state.field.rowId ? entry.parts?.[state.field.rowId] : entry.value;
          if (value == null || value === "" || (Array.isArray(value) && !value.length)) continue;
          if (state.numeric) {
            const number = Number(value);
            if (!Number.isFinite(number)) continue;
            state.count++;
            state.sum += number;
            if (state.buckets.has(number)) state.buckets.set(number, state.buckets.get(number) + 1);
            if (number >= 9) state.promoters++;
            if (number <= 6) state.detractors++;
            if (number >= 4) state.satisfied++;
          } else if (state.field.type === "ranking") {
            const list = Array.isArray(value) ? value.filter((v) => state.ranks.has(v)) : [];
            if (!list.length) continue;
            state.count++;
            list.forEach((option, index) => {
              const rank = state.ranks.get(option);
              rank.count++;
              rank.sum += index + 1;
              if (!index) rank.first++;
            });
          } else {
            state.count++;
            if (!state.choices) continue;
            for (const option of Array.isArray(value) ? value : [String(value)]) {
              if (state.options.has(option))
                state.options.set(option, state.options.get(option) + 1);
              else if (
                ["checkbox", "consent"].includes(state.field.type) &&
                /^(yes|no|true|false)$/i.test(option)
              )
                state.options.set(option, (state.options.get(option) || 0) + 1);
              else if (state.other && String(option).trim())
                state.options.set(state.otherLabel, state.options.get(state.otherLabel) + 1);
            }
          }
        }
      }
    },
    finish() {
      return states.map((state) => {
        const { field, count } = state;
        const result = { id: field.id, label: field.label, type: field.type, responseCount: count };
        if (state.choices)
          return {
            ...result,
            options: [...state.options].map(([label, n]) => ({
              label,
              count: n,
              percent: percent(n, count),
            })),
          };
        if (state.numeric)
          return {
            ...result,
            average: count ? Math.round((state.sum / count) * 100) / 100 : null,
            csat:
              field.type === "rating" && state.min === 1 && state.max === 5 && count
                ? Math.round((state.satisfied / count) * 100)
                : null,
            buckets: [...state.buckets].map(([score, n]) => ({
              score,
              count: n,
              percent: percent(n, count),
            })),
            nps:
              field.type === "nps" && count
                ? {
                    score: Math.round(((state.promoters - state.detractors) / count) * 100),
                    promoters: state.promoters,
                    passives: count - state.promoters - state.detractors,
                    detractors: state.detractors,
                  }
                : null,
            ...(field.lowLabel ? { lowLabel: field.lowLabel } : {}),
            ...(field.highLabel ? { highLabel: field.highLabel } : {}),
          };
        if (field.type === "ranking")
          return {
            ...result,
            rankings: [...state.ranks]
              .map(([label, rank]) => ({
                label,
                avgRank: rank.count ? Math.round((rank.sum / rank.count) * 100) / 100 : null,
                firstPlaceCount: rank.first,
                percentFirst: percent(rank.first, count),
                count: rank.count,
              }))
              .sort((a, b) => (a.avgRank ?? Infinity) - (b.avgRank ?? Infinity)),
          };
        return result;
      });
    },
  };
}
