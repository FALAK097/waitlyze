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
        <SelectValue className="min-w-0 truncate">
          {(selected) => {
            const item = options.find((o) => o.value === selected);
            return item ? (
              <span className="flex min-w-0 items-center gap-2">
                {item.icon && (
                  <img src={item.icon} alt="" className="size-4 shrink-0 object-contain" />
                )}
                <span className="truncate">{item.label}</span>
              </span>
            ) : null;
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        {options.map(({ value: id, label, icon, disabled: unavailable }) => (
          <SelectItem key={id} value={id} disabled={unavailable}>
            {icon && <img src={icon} alt="" className="size-4 shrink-0 object-contain" />}
            <span className="wrap-anywhere whitespace-normal">{label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
