"use client";

import { cn } from "cn";
import * as React from "react";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
    return (
        <label
            data-slot="label"
            className={cn(
                "text-muted-foreground flex items-center gap-2 text-sm leading-none font-medium group-data-[disabled=true]:pointer-events-none",
                "select-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
                className,
            )}
            {...props}
        />
    );
}
