export function MatrixInput({ id, field, value, onChange, error, describedBy }) {
  const answers = value && typeof value === "object" ? value : {};
  const selected = (rowId) =>
    Object.hasOwn(answers, rowId) && Array.isArray(answers[rowId]) ? answers[rowId] : [];
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-invalid={!!error}
      aria-describedby={describedBy}
      className="min-w-0"
    >
      <legend className="mb-3 font-medium">
        {field.label}
        {field.required ? " *" : ""}
      </legend>
      {field.description && <p className="mb-3 text-sm text-wl-muted">{field.description}</p>}
      <div className="overflow-x-auto rounded-wl border border-wl-input-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="p-3 text-left">
                Statement
              </th>
              {field.options.map((option) => (
                <th scope="col" className="min-w-24 p-3 text-center" key={option}>
                  {option}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {field.matrixRows.map((row) => (
              <tr key={row.id} className="border-t border-wl-input-border">
                <th scope="row" className="min-w-36 p-3 text-left font-normal">
                  {row.label}
                </th>
                {field.options.map((option, index) => (
                  <td className="p-2 text-center" key={option}>
                    <label className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                      <span className="sr-only">
                        {row.label}: {option}
                      </span>
                      <input
                        type={field.matrixMultiple ? "checkbox" : "radio"}
                        name={id + "-" + row.id}
                        value={option}
                        checked={selected(row.id).includes(option)}
                        onChange={(e) =>
                          onChange({
                            ...answers,
                            [row.id]: field.matrixMultiple
                              ? e.target.checked
                                ? [...selected(row.id), option]
                                : selected(row.id).filter((v) => v !== option)
                              : [option],
                          })
                        }
                        className="size-4 accent-wl-button"
                        aria-label={row.label + ": " + option}
                        data-matrix-column={index}
                      />
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </fieldset>
  );
}
