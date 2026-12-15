import { cn } from "cn";
import { ReactNode } from "react";

export default function EmptyState({ icon, title, description, className }: { icon: ReactNode; title: string; description: string; className?: string }) {
    return (
        <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
            <div className="border-paper/20 bg-paper/5 text-accent-clay mb-5 flex size-14 items-center justify-center rounded-full border border-dashed">{icon}</div>
            <p className="font-britney-bold text-2xl tracking-tight">{title}</p>
            <p className="text-paper-muted mt-2 max-w-sm text-sm leading-relaxed">{description}</p>
        </div>
    );
}
