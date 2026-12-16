"use client";

import { cn } from "cn";
import { RefreshCw, X } from "lucide-react";

interface Props {
    visible: boolean;
    updating: boolean;
    onUpdate: () => void;
    onDismiss: () => void;
}

export default function PwaUpdatePrompt({ visible, updating, onUpdate, onDismiss }: Props) {
    if (!visible) return null;

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div
                role="status"
                aria-live="polite"
                className={cn("border-paper/15 bg-ink/95 text-paper pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl", "sm:gap-4 sm:p-5")}
            >
                <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border sm:size-10">
                    <RefreshCw className={cn("size-4", updating && "animate-spin")} />
                </span>

                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">New version ready</p>
                    <p className="text-paper-muted mt-1 text-xs leading-relaxed">Update to cache the latest changes.</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        aria-label="Dismiss update"
                        onClick={onDismiss}
                        className="text-paper-muted hover:bg-paper/10 hover:text-paper flex size-9 items-center justify-center rounded-full transition-colors disabled:pointer-events-none"
                        disabled={updating}
                    >
                        <X className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onUpdate}
                        disabled={updating}
                        className="bg-paper text-ink hover:bg-paper/90 flex min-h-9 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors disabled:pointer-events-none sm:px-5 sm:text-sm"
                    >
                        {updating ? "Updating..." : "Update"}
                    </button>
                </div>
            </div>
        </div>
    );
}
