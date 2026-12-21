export function withoutDefaults(schema) {
  const type = schema.def.type;
  if (["default", "prefault"].includes(type)) return withoutDefaults(schema.unwrap());
  if (type === "optional") return withoutDefaults(schema.unwrap()).optional();
  if (type === "nullable") return withoutDefaults(schema.unwrap()).nullable();
  if (type === "object")
    return schema.clone({
      ...schema.def,
      shape: Object.fromEntries(
        Object.entries(schema.shape).map(([key, value]) => [key, withoutDefaults(value)]),
      ),
    });
  if (type === "array")
    return schema.clone({ ...schema.def, element: withoutDefaults(schema.element) });
  if (type === "union")
    return schema.clone({ ...schema.def, options: schema.options.map(withoutDefaults) });
  return schema;
}

export const patchSchema = (schema) => withoutDefaults(schema).partial();
