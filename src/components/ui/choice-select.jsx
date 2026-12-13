"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function ChoiceSelect({
  value,
  defaultValue,
  onValueChange,
  options,
  disabled,
  className,
  required,
  ...trigger
}) {
  return (
    <Select
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
      required={required}
      items={options}
    >
      <SelectTrigger className={cn("w-full min-w-0", className)} {...trigger}>
        <SelectValue className="min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        {options.map(({ value: id, label, disabled: unavailable }) => (
          <SelectItem key={id} value={id} disabled={unavailable}>
            <span className="wrap-anywhere whitespace-normal">{label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
