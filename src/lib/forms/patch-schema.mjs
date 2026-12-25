// Objects merge recursively; arrays replace whole values and keep their input defaults.
export function withoutDefaults(schema) {
  const type = schema.def.type;
  if (["default", "prefault", "optional"].includes(type))
    return withoutDefaults(schema.unwrap()).optional();
  if (type === "nullable") return withoutDefaults(schema.unwrap()).nullable();
  if (type === "object")
    return schema.clone({
      ...schema.def,
      shape: Object.fromEntries(
        Object.entries(schema.shape).map(([key, value]) => [
          key,
          withoutDefaults(value).optional(),
        ]),
      ),
    });
  if (type === "record")
    return schema.clone({ ...schema.def, valueType: withoutDefaults(schema.def.valueType) });
  if (type === "union")
    return schema.clone({ ...schema.def, options: schema.options.map(withoutDefaults) });
  return schema;
}

export const patchSchema = (schema) => withoutDefaults(schema);
