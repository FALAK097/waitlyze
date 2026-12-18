"use client";
import { Calendar01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const pad = (n) => String(n).padStart(2, "0");
const options = (count) =>
  Array.from({ length: count }, (_, i) => ({ value: pad(i), label: pad(i) }));
const hours = options(24),
  minutes = options(60);
const dayKey = (d) =>
  [String(d.getFullYear()).padStart(4, "0"), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export function DateControl({
  value = "",
  min,
  max,
  onValueChange,
  withTime = false,
  timeZoneLabel = "UTC",
  className,
  ...props
}) {
  const [open, setOpen] = useState(false);
  const {
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
    ...triggerProps
  } = props;
  const [date, time = "00:00"] = value.split("T");
  const [hour, minute] = time.split(":");
  const selected = date ? new Date(date + "T12:00:00") : undefined;
  return (
    <div className="grid min-w-0 gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          {...triggerProps}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          render={
            <Button
              type="button"
              variant="outline"
              className={cn("w-full justify-between", className)}
            />
          }
        >
          {date || "Choose a date"}
          <HugeiconsIcon icon={Calendar01Icon} aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit">
          <Calendar
            mode="single"
            autoFocus
            selected={selected}
            defaultMonth={selected}
            disabled={(d) =>
              Boolean(
                (min && dayKey(d) < min.slice(0, 10)) || (max && dayKey(d) > max.slice(0, 10)),
              )
            }
            onSelect={(d) => {
              if (d) onValueChange(dayKey(d) + (withTime ? "T" + time : ""));
              setOpen(false);
            }}
          />
          {date && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onValueChange("");
                setOpen(false);
              }}
            >
              Clear date
            </Button>
          )}
        </PopoverContent>
      </Popover>
      {date && withTime && (
        <div className="flex items-center gap-2">
          <ChoiceSelect
            aria-label={"Hour (" + timeZoneLabel + ")"}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            options={hours}
            value={hour}
            onValueChange={(h) => onValueChange(date + "T" + h + ":" + minute)}
          />
          :
          <ChoiceSelect
            aria-label={"Minute (" + timeZoneLabel + ")"}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            options={minutes}
            value={minute}
            onValueChange={(m) => onValueChange(date + "T" + hour + ":" + m)}
          />{" "}
          {timeZoneLabel}
        </div>
      )}
    </div>
  );
}
