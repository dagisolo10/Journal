"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";

export function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
    return (
        <CheckboxPrimitive.Root
            data-slot="checkbox"
            className={cn(
                "peer group-has-focus-visible/field-label:not-data-checked:border-input focus-visible:border-accent-clay focus-visible:ring-accent-clay/40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:data-checked:border-primary data-checked:border-accent-clay data-checked:bg-accent-clay data-checked:text-paper group-has-focus-visible/field-label:data-checked:border-accent-clay border-paper/25 bg-paper/5 hover:border-paper/50 hover:bg-paper/10 relative flex size-5 shrink-0 items-center justify-center rounded-[7px] border shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 focus-visible:outline-none active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 data-checked:shadow-none",
                className,
            )}
            {...props}
        >
            <CheckboxPrimitive.Indicator
                keepMounted
                data-slot="checkbox-indicator"
                className="grid place-content-center text-current transition-[opacity,transform] duration-200 ease-out data-checked:scale-100 data-checked:opacity-100 data-unchecked:scale-50 data-unchecked:opacity-0"
            >
                <CheckIcon className="size-3.5 stroke-3" />
            </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
    );
}
