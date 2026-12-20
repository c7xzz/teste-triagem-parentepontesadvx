"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Calendar({ className, classNames, showOutsideDays = true, ...props }: React.ComponentProps<typeof DayPicker>) {
  const d = getDefaultClassNames();
  return <DayPicker
    locale={ptBR}
    showOutsideDays={showOutsideDays}
    className={cn("p-2 w-fit", className)}
    classNames={{
      root: cn("w-fit", d.root),
      months: cn("relative flex flex-col gap-4", d.months),
      month: cn("flex w-full flex-col gap-3", d.month),
      nav: cn("absolute inset-x-0 top-0 flex w-full items-center justify-between", d.nav),
      button_previous: cn(buttonVariants({ variant: "ghost", size: "icon" }), d.button_previous),
      button_next: cn(buttonVariants({ variant: "ghost", size: "icon" }), d.button_next),
      month_caption: cn("flex h-8 items-center justify-center text-sm font-semibold capitalize", d.month_caption),
      month_grid: "w-full border-collapse",
      weekdays: cn("flex", d.weekdays),
      weekday: cn("w-9 text-center text-[0.75rem] font-normal capitalize text-muted-foreground", d.weekday),
      week: cn("mt-1 flex w-full", d.week),
      day: cn("relative size-9 p-0 text-center text-sm", d.day),
      day_button: cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-9 font-normal", d.day_button),
      range_start: "rounded-l-md bg-accent",
      range_middle: "[&>button]:!bg-accent [&>button]:!text-accent-foreground [&>button]:rounded-none",
      range_end: "rounded-r-md bg-accent",
      selected: "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
      today: "[&>button]:font-bold [&>button]:underline",
      outside: "text-muted-foreground opacity-50",
      disabled: "text-muted-foreground opacity-40 [&>button]:cursor-not-allowed",
      hidden: "invisible",
      ...classNames,
    }}
    components={{
      Chevron: ({ orientation }) => orientation === "left" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />,
    }}
    {...props}
  />;
}

export { Calendar };
