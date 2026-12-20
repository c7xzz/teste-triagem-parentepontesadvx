"use client";
import * as React from "react";
import { Field as FieldPrimitive } from "@base-ui/react/field";
import { cn } from "@/lib/utils";

function Field({ className, ...props }: React.ComponentProps<typeof FieldPrimitive.Root>) {
  return <FieldPrimitive.Root data-slot="field" className={cn("flex flex-col gap-2", className)} {...props} />;
}

export { Field };
