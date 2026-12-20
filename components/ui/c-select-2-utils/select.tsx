"use client";
import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;

function SelectValue(props: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger data-slot="select-trigger"
      className={cn("flex h-11 w-full items-center justify-between gap-2 rounded-[9px] border border-[#cdd7dd] bg-white px-3 text-left text-sm font-normal text-[var(--ink)] outline-none focus-visible:border-[#a17e37] focus-visible:ring-[3px] focus-visible:ring-[#ba995526] data-[popup-open]:border-[#a17e37] disabled:opacity-60", className)}
      {...props}>
      {children}
      <SelectPrimitive.Icon><ChevronsUpDownIcon className="size-4 text-[var(--muted)]" /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({ className, children, alignItemWithTrigger = true, sideOffset = 4, ...props }:
  React.ComponentProps<typeof SelectPrimitive.Popup> & Pick<React.ComponentProps<typeof SelectPrimitive.Positioner>, "alignItemWithTrigger" | "sideOffset">) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner alignItemWithTrigger={alignItemWithTrigger} sideOffset={sideOffset} className="z-50">
        <SelectPrimitive.Popup data-slot="select-content"
          className={cn("max-h-[var(--available-height)] min-w-[var(--anchor-width)] overflow-y-auto rounded-[9px] border border-[var(--line)] bg-white p-1 text-sm text-[var(--ink)] shadow-lg outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-200 ease-out data-[starting-style]:scale-95 data-[starting-style]:-translate-y-1 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:duration-150 motion-reduce:transition-none", className)}
          {...props}>
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item data-slot="select-item"
      className={cn("relative flex cursor-default items-center gap-2 rounded-md transition-colors duration-150 py-2 pr-8 pl-2 outline-none select-none data-[highlighted]:bg-[#f2ead8] data-[disabled]:opacity-50", className)}
      {...props}>
      <SelectPrimitive.ItemText className="flex items-center gap-2">{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute right-2"><CheckIcon className="size-4 text-[#80642c]" /></SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue };
