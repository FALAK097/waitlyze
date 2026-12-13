"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

// Render the real shared primitives with synthetic content, only in the dev lab.
export function UiInteractionProbe() {
  const [clicks, setClicks] = useState(0);
  return (
    <section className="flex flex-wrap gap-3" aria-label="Interruption probes">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Probe dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Local dialog</DialogTitle>
          <DialogDescription>Synthetic content. Escape returns to the trigger.</DialogDescription>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Probe sheet</SheetTrigger>
        <SheetContent>
          <SheetTitle>Local sheet</SheetTitle>
          <SheetDescription>Synthetic content. No changes are saved.</SheetDescription>
        </SheetContent>
      </Sheet>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Probe popover</PopoverTrigger>
        <PopoverContent>Local popover</PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Probe menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Local menu item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="outline" onClick={() => setClicks((value) => value + 1)}>
        Background clicks: {clicks}
      </Button>
    </section>
  );
}
