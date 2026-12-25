// A bounded expression parser shared by preview and submission. No eval or code execution.
export function calculateExpression(expression, resolve = () => 0, { validateOnly = false } = {}) {
  if (typeof expression !== "string" || expression.length > 1000)
    throw new Error("Use a formula under 1,001 characters.");
  const tokens = [];
  const pattern =
    /\s*(?:(\d+(?:\.\d+)?)|(@(?:\{[a-zA-Z0-9_.-]+\}|[a-zA-Z0-9-][a-zA-Z0-9_.-]*))|("(?:[^"\\]|\\["\\nrt])*")|([a-zA-Z]+)|([+*/(),-]))/gy;
  let offset = 0;
  while (offset < expression.trimEnd().length) {
    pattern.lastIndex = offset;
    const match = pattern.exec(expression);
    if (!match) throw new Error("Check the formula near character " + (offset + 1) + ".");
    tokens.push(
      match[1]
        ? { type: "number", value: Number(match[1]) }
        : match[2]
          ? {
              type: "reference",
              value: match[2].startsWith("@{") ? match[2].slice(2, -1) : match[2].slice(1),
            }
          : match[3]
            ? { type: "text", value: JSON.parse(match[3]) }
            : { type: match[4] ? "function" : match[5], value: match[4]?.toLowerCase() },
    );
    if (tokens.length > 128) throw new Error("Simplify this formula to 128 tokens or fewer.");
    offset = pattern.lastIndex;
  }
  let index = 0;
  const number = (value) => {
    if (validateOnly) {
      if (typeof value !== "number") throw new Error("Use numeric answers in arithmetic.");
      return value;
    }
    const result = value === "" || value == null ? 0 : Number(value);
    if (!Number.isFinite(result)) throw new Error("This formula needs a numeric answer.");
    return result;
  };
  function primary(depth) {
    if (depth > 16) throw new Error("Simplify the nested formula.");
    const token = tokens[index++];
    if (!token) throw new Error("Complete the formula.");
    if (token.type === "number" || token.type === "text") return token.value;
    if (token.type === "reference") return resolve(token.value);
    if (token.type === "-") return -number(primary(depth + 1));
    if (token.type === "(") {
      const value = expressionAt(0, depth + 1);
      if (tokens[index++]?.type !== ")") throw new Error("Close the parentheses.");
      return value;
    }
    if (token.type === "function" && tokens[index++]?.type === "(") {
      const args = [];
      if (tokens[index]?.type !== ")") {
        do {
          args.push(expressionAt(0, depth + 1));
        } while (tokens[index]?.type === "," && ++index);
      }
      if (tokens[index++]?.type !== ")" || args.length > 10)
        throw new Error("Check the function arguments.");
      if (token.value === "concat") return args.join("").slice(0, 1000);
      const nums = args.map(number);
      if (token.value === "round" && nums.length >= 1 && nums.length <= 2) {
        const digits = nums[1] ?? 0;
        if (!Number.isInteger(digits) || digits < 0 || digits > 8)
          throw new Error("Round supports zero to eight decimal places.");
        return Math.round(nums[0] * 10 ** digits) / 10 ** digits;
      }
      if (nums.length && ["min", "max"].includes(token.value)) return Math[token.value](...nums);
      throw new Error("Use min, max, round or concat.");
    }
    throw new Error("Check the formula.");
  }
  function expressionAt(minimum, depth) {
    let left = primary(depth);
    while (index < tokens.length) {
      const op = tokens[index].type;
      const precedence = ["*", "/"].includes(op) ? 2 : ["+", "-"].includes(op) ? 1 : 0;
      if (!precedence || precedence < minimum) break;
      index++;
      const right = expressionAt(precedence + 1, depth + 1);
      left =
        op === "+"
          ? typeof left === "string" || typeof right === "string"
            ? String(left) + String(right)
            : number(left) + number(right)
          : op === "-"
            ? number(left) - number(right)
            : op === "*"
              ? number(left) * number(right)
              : number(left) / number(right);
    }
    return left;
  }
  const value = expressionAt(0, 0);
  if (
    index !== tokens.length ||
    (!validateOnly && typeof value === "number" && !Number.isFinite(value))
  )
    throw new Error("Check the formula, including division by zero.");
  return typeof value === "string" ? value.slice(0, 1000) : value;
}

export function calculateVariables(definitions, resolve) {
  const values = {},
    errors = [];
  for (const item of definitions || []) {
    try {
      const value = calculateExpression(item.expression, (key) => {
        if (key.startsWith("calc.")) {
          const id = key.slice(5);
          if (!Object.hasOwn(values, id)) throw new Error("Reference an earlier calculated value.");
          return values[id];
        }
        return resolve(key);
      });
      if (item.type === "number" && (typeof value !== "number" || !Number.isFinite(value)))
        throw new Error("This calculation must return a number.");
      values[item.id] = item.type === "text" ? String(value) : value;
    } catch (error) {
      errors.push({ id: item.id, message: error.message });
    }
  }
  return { values, errors };
}
