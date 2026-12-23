import { useState } from "react";

import { CountryMultiSelect } from "@/components/reui/country-multi-select";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";

import { Field, ListField, SelectField, Toggle } from "../snapshot-editor-fields";
import { OptionList } from "./question-studio";

const uid = () => crypto.randomUUID().slice(0, 12);
export const defaultGroup = () => ({
  minRows: 1,
  maxRows: 5,
  columns: [{ id: uid(), label: "Name", type: "text" }],
});

function BlockedDates({ field, update }) {
  const [draft, setDraft] = useState((field.blockedDates || []).join(", "));
  const [error, setError] = useState("");
  return (
    <>
      <Field
        label="Blocked dates (comma separated)"
        value={draft}
        onChange={setDraft}
        onBlur={() => {
          const dates = draft
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
          if (
            dates.some(
              (v) =>
                !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
                !Number.isFinite(Date.parse(v)) ||
                new Date(v).toISOString().slice(0, 10) !== v,
            )
          ) {
            setError("Use dates in YYYY-MM-DD format.");
            return;
          }
          setError("");
          update({ blockedDates: dates });
        }}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

function Choices({ field, update, isForm }) {
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");
  const keys = field.options.map((_, i) => field.optionKeys?.[i] || field.id + "-" + i);
  function save(options) {
    const renamed =
      options.length === field.options.length &&
      options.filter((v, j) => v !== field.options[j]).length === 1;
    const retained = options.map((option, i) => (renamed ? i : field.options.indexOf(option)));
    const optionKeys = retained.map((old, i) =>
      old >= 0 ? keys[old] : !retained.includes(i) && keys[i] ? keys[i] : uid(),
    );
    const renamedDefault = (value) =>
      renamed ? options[field.options.indexOf(value)] : options.includes(value) ? value : undefined;
    update({
      defaultValue: Array.isArray(field.defaultValue)
        ? field.defaultValue.map(renamedDefault).filter((v) => v !== undefined)
        : typeof field.defaultValue === "string"
          ? renamedDefault(field.defaultValue)
          : field.defaultValue,
      options,
      optionKeys,
      capacities: field.capacities
        ? Object.fromEntries(
            Object.entries(field.capacities).filter(([key]) => optionKeys.includes(key)),
          )
        : undefined,
    });
  }
  function importChoices() {
    const labels = paste
      .trim()
      .split(/\r?\n|,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((item) => item.trim().replace(/^"|"$/g, "").replaceAll('""', '"'))
      .filter(Boolean);
    if (
      !labels.length ||
      labels.length > 40 ||
      labels.some((l) => l.length > 100) ||
      new Set(labels).size !== labels.length
    ) {
      setError("Use up to 40 different choices, each under 101 characters.");
      return;
    }
    save(labels);
    setPaste("");
    setError("");
  }
  return (
    <>
      {isForm && (
        <Disclosure title={<>Limit places per choice</>}>
          <div className="mt-2 grid gap-2">
            {field.options.map((label, i) => (
              <label className="flex items-center justify-between gap-2 text-caption" key={keys[i]}>
                <span className="wrap-anywhere">{label}</span>
                <Input
                  className="w-24"
                  type="number"
                  min="1"
                  max="1000000"
                  placeholder="No limit"
                  value={field.capacities?.[keys[i]] ?? ""}
                  onChange={(e) => {
                    const capacities = { ...field.capacities };
                    if (e.target.value) capacities[keys[i]] = Number(e.target.value);
                    else delete capacities[keys[i]];
                    update({ optionKeys: keys, capacities });
                  }}
                />
              </label>
            ))}
          </div>
        </Disclosure>
      )}
      <OptionList options={field.options} onChange={save} />
      {field.type !== "matrix" && (
        <>
          <Toggle
            label='Allow "Other" option'
            checked={field.allowOther === true}
            hint="Lets respondents type a custom choice when none of the preset options fit."
            onChange={(allowOther) =>
              update({
                allowOther: allowOther || undefined,
                otherLabel: allowOther ? field.otherLabel : undefined,
              })
            }
          />
          {field.allowOther === true && (
            <Field
              label='"Other" option label'
              maxLength={40}
              placeholder="Other"
              value={field.otherLabel ?? ""}
              onChange={(otherLabel) => update({ otherLabel })}
            />
          )}
        </>
      )}
      {field.type !== "matrix" && (
        <Toggle
          label="Randomize choice order"
          checked={field.randomizeOptions === true}
          hint='Shuffles choices per visitor. "Other" stays last.'
          onChange={(randomizeOptions) =>
            update({ randomizeOptions: randomizeOptions || undefined })
          }
        />
      )}
      <Disclosure title={<>Paste choices or CSV</>}>
        <div className="mt-2 grid gap-2">
          <Field
            label="One per line or separated by commas"
            multiline
            maxLength={4200}
            value={paste}
            onChange={setPaste}
          />
          {error && <p role="alert">{error}</p>}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!paste.trim()}
            onClick={importChoices}
          >
            Replace choices
          </Button>
        </div>
      </Disclosure>
    </>
  );
}
function SpecificFieldSettings({ field, update, isForm }) {
  const rules = field.validation || {};
  const change = (patch) => update({ validation: { ...rules, ...patch } });
  const number = (label, key, value, save) => (
    <Field
      key={key}
      label={label}
      type="number"
      value={value ?? ""}
      onChange={(raw) => save({ [key]: raw === "" ? undefined : Number(raw) })}
    />
  );
  if (field.type === "matrix")
    return (
      <div className="grid gap-3">
        <Choices field={field} update={update} isForm={false} />
        <OptionList
          options={(field.matrixRows || []).map((r) => r.label)}
          commitOnBlur
          minOptions={1}
          maxOptions={20}
          onChange={(labels) =>
            update({
              matrixRows: labels.map((label, index) => ({
                id:
                  field.matrixRows?.find((r) => r.label === label)?.id ||
                  (labels.length === field.matrixRows?.length
                    ? field.matrixRows?.[index]?.id
                    : undefined) ||
                  uid(),
                label,
              })),
            })
          }
        />
        <Toggle
          label="Allow multiple answers per row"
          checked={field.matrixMultiple || false}
          onChange={(matrixMultiple) => update({ matrixMultiple })}
        />
      </div>
    );
  if (field.type === "file")
    return (
      <div className="grid gap-3">
        {number("Minimum files", "minFiles", field.minFiles, update)}
      </div>
    );
  if (field.type === "group") {
    const group = field.group;
    const set = (patch) => update({ group: { ...group, ...patch } });
    return (
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-2">
          {number("Minimum rows", "minRows", group.minRows, set)}
          {number("Maximum rows (20)", "maxRows", group.maxRows, set)}
        </div>
        {group.columns.map((column, index) => (
          <div
            className="grid gap-2 rounded-lg border border-product-border-subtle p-3"
            key={column.id}
          >
            <Field
              label={"Field " + (index + 1)}
              maxLength={80}
              value={column.label}
              onChange={(label) =>
                set({ columns: group.columns.with(index, { ...column, label }) })
              }
            />
            <SelectField
              label="Answer type"
              value={column.type}
              options={[
                { id: "text", label: "Text" },
                { id: "number", label: "Number" },
                { id: "date", label: "Date" },
              ]}
              onChange={(type) => set({ columns: group.columns.with(index, { ...column, type }) })}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={group.columns.length === 1}
              onClick={() => set({ columns: group.columns.toSpliced(index, 1) })}
            >
              Remove field
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={group.columns.length >= 8}
          onClick={() =>
            set({ columns: [...group.columns, { id: uid(), type: "text", label: "New field" }] })
          }
        >
          Add field to group
        </Button>
      </div>
    );
  }
  if (["select", "multiselect"].includes(field.type))
    return (
      <div className="grid gap-3">
        <Choices isForm={isForm} field={field} update={update} />
        {field.type === "multiselect" && (
          <>
            {number("Minimum selections", "minSelections", field.minSelections, update)}
            {number("Maximum selections", "maxSelections", field.maxSelections, update)}
          </>
        )}
      </div>
    );
  if (field.type === "ranking")
    return (
      <div className="grid gap-3">
        <OptionList
          options={field.options}
          commitOnBlur
          minOptions={2}
          maxOptions={15}
          onChange={(options) => update({ options, optionKeys: undefined })}
        />
        <Toggle
          label="Randomize initial order"
          checked={field.randomizeOptions === true}
          hint="Shuffles choices before visitors rank them."
          onChange={(randomizeOptions) =>
            update({ randomizeOptions: randomizeOptions || undefined })
          }
        />
      </div>
    );
  if (field.type === "scale") {
    const scaleMin = Number.isInteger(field.min) ? field.min : 1;
    const scaleMax = Number.isInteger(field.max) ? field.max : 5;
    return (
      <div className="grid gap-3">
        <SelectField
          label="Scale range"
          value={`${scaleMin}-${scaleMax}`}
          options={Array.from({ length: 10 }, (_, min) =>
            Array.from({ length: 10 - min }, (_, offset) => {
              const max = min + offset + 1;
              return { id: `${min}-${max}`, label: `${min} to ${max}` };
            }),
          ).flat()}
          onChange={(range) => {
            const [lo, hi] = range.split("-").map(Number);
            update({ min: lo, max: hi });
          }}
        />
        <Field
          label="Low endpoint label"
          maxLength={60}
          placeholder="Not at all"
          value={field.lowLabel ?? ""}
          onChange={(lowLabel) => update({ lowLabel: lowLabel || undefined })}
        />
        <Field
          label="High endpoint label"
          maxLength={60}
          placeholder="Extremely"
          value={field.highLabel ?? ""}
          onChange={(highLabel) => update({ highLabel: highLabel || undefined })}
        />
      </div>
    );
  }
  if (field.type === "address")
    return (
      <CountryMultiSelect
        label="Countries (leave blank for all)"
        value={field.countries}
        onChange={(countries) => update({ countries })}
      />
    );
  if (field.type === "time")
    return (
      <SelectField
        label="Allowed times"
        value={field.dateLimit || "future"}
        options={[
          { id: "any", label: "Any time" },
          { id: "future", label: "Now or later today (UTC)" },
        ]}
        onChange={(dateLimit) => update({ dateLimit })}
      />
    );
  if (["date", "daterange"].includes(field.type))
    return (
      <div className="grid gap-3">
        <SelectField
          label="Allowed dates"
          value={field.dateLimit || "future"}
          options={[
            { id: "any", label: "Any date" },
            { id: "past", label: "Today or earlier (UTC)" },
            { id: "future", label: "Today or later (UTC)" },
          ]}
          onChange={(dateLimit) => update({ dateLimit })}
        />
        <Field
          label="Earliest date"
          type="date"
          value={field.minDate || ""}
          onChange={(minDate) => update({ minDate: minDate || undefined })}
        />
        <Field
          label="Latest date"
          type="date"
          value={field.maxDate || ""}
          onChange={(maxDate) => update({ maxDate: maxDate || undefined })}
        />
        <BlockedDates
          key={field.id + JSON.stringify(field.blockedDates)}
          field={field}
          update={update}
        />
        <fieldset className="grid gap-2">
          <legend className="text-sm">Unavailable weekdays</legend>
          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(
            (label, day) => (
              <Toggle
                key={day}
                label={label}
                checked={field.blockedWeekdays?.includes(day) || false}
                onChange={(blocked) =>
                  update({
                    blockedWeekdays: blocked
                      ? [...(field.blockedWeekdays || []), day]
                      : (field.blockedWeekdays || []).filter((v) => v !== day),
                  })
                }
              />
            ),
          )}
        </fieldset>
      </div>
    );
  if (!["text", "textarea", "number", "email", "url", "phone"].includes(field.type)) return null;
  return (
    <Disclosure title={<>Answer rules</>}>
      <div className="mt-3 grid gap-3">
        {field.type === "number" ? (
          <>
            {number("Minimum", "minValue", rules.minValue, change)}
            {number("Maximum", "maxValue", rules.maxValue, change)}
          </>
        ) : (
          <>
            {number("Minimum characters", "minLength", rules.minLength, change)}
            {number("Maximum characters", "maxLength", field.maxLength, update)}
            <SelectField
              label="Format"
              value={rules.format || "any"}
              options={[
                { id: "any", label: "Any text" },
                { id: "letters", label: "Letters · María" },
                { id: "digits", label: "Digits · 1234" },
                { id: "alphanumeric", label: "Letters and numbers · A12" },
                { id: "custom", label: "Advanced pattern" },
              ]}
              onChange={(format) =>
                change({
                  format: format === "any" ? undefined : format,
                  pattern: format === "custom" ? "^[A-Z]{3}$" : undefined,
                })
              }
            />
            {rules.format === "custom" && (
              <label>
                Pattern (fixed lengths only)
                <Input
                  key={rules.pattern}
                  defaultValue={rules.pattern}
                  maxLength={120}
                  onBlur={(e) => change({ pattern: e.target.value })}
                />
              </label>
            )}
            <ListField
              label="Allowed answers"
              placeholder="Yes, No"
              value={rules.allowedValues || []}
              onChange={(allowedValues) => change({ allowedValues })}
            />
          </>
        )}
        <Field
          label="Error message"
          maxLength={140}
          value={rules.message || ""}
          placeholder="Use your four-digit code"
          onChange={(message) => change({ message })}
        />
      </div>
    </Disclosure>
  );
}

export function FieldSettings(props) {
  const { field, update } = props;
  const supported = [
    "text",
    "textarea",
    "number",
    "email",
    "url",
    "phone",
    "select",
    "multiselect",
    "checkbox",
    "rating",
    "nps",
    "scale",
  ].includes(field.type);
  let control = null;
  if (supported) {
    if (field.type === "select")
      control = (
        <SelectField
          label="Default answer"
          value={field.defaultValue || ""}
          options={[
            { id: "", label: "No default" },
            ...field.options.map((value) => ({ id: value, label: value })),
          ]}
          onChange={(defaultValue) => update({ defaultValue: defaultValue || undefined })}
        />
      );
    else if (field.type === "multiselect")
      control = (
        <fieldset className="grid gap-2">
          <legend className="text-caption">Default selections</legend>
          {field.options.map((option) => (
            <Toggle
              key={option}
              label={option}
              checked={Array.isArray(field.defaultValue) && field.defaultValue.includes(option)}
              onChange={(checked) => {
                const current = Array.isArray(field.defaultValue) ? field.defaultValue : [];
                update({
                  defaultValue: checked
                    ? [...current, option]
                    : current.filter((v) => v !== option),
                });
              }}
            />
          ))}
        </fieldset>
      );
    else if (field.type === "checkbox")
      control = (
        <Toggle
          label="Checked by default"
          checked={field.defaultValue === true}
          onChange={(defaultValue) => update({ defaultValue })}
        />
      );
    else {
      const numeric = ["number", "rating", "nps", "scale"].includes(field.type);
      control = (
        <Field
          label="Default answer"
          type={numeric ? "number" : "text"}
          value={field.defaultValue ?? ""}
          onChange={(value) =>
            update({ defaultValue: value === "" ? undefined : numeric ? Number(value) : value })
          }
        />
      );
    }
  }
  return (
    <div className="grid gap-3">
      {control}
      <SpecificFieldSettings {...props} />
    </div>
  );
}
