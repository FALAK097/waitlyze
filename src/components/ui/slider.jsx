"use client";
import { Slider as Primitive } from "@base-ui/react/slider";
export function Slider({ label, ...props }) {
  return (
    <Primitive.Root {...props} data-slot="slider">
      <Primitive.Control className="flex h-8 w-full cursor-pointer touch-none items-center select-none">
        <Primitive.Track className="relative h-1.5 w-full rounded-full bg-muted">
          <Primitive.Indicator className="rounded-full bg-foreground" />
          <Primitive.Thumb
            aria-label={label}
            className="size-4 rounded-full border-2 border-foreground bg-background focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Primitive.Track>
      </Primitive.Control>
    </Primitive.Root>
  );
}
