import { cn } from "cn";
import { ReactNode } from "react";

type Props = {
    number: string;
    eyebrow: string;
    title: ReactNode;
    aside?: ReactNode;
    className?: string;
    description: string;
};

export default function PageIntro({ number, eyebrow, title, description, aside, className }: Props) {
    return (
        <div className={cn("animate-enter grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end", className)}>
            <div>
                <div className="mb-5 flex items-center gap-4">
                    <span className="font-britney text-accent-clay text-2xl font-black">{number}</span>
                    <span className="bg-accent-clay/40 h-px w-10" />
                    <span className="editorial-kicker">{eyebrow}</span>
                </div>

                <h1 className="font-britney max-w-4xl text-[clamp(3rem,8vw,7rem)] leading-[0.92] font-black tracking-[-0.04em] text-balance">{title}</h1>

                <p className="text-paper-muted mt-6 max-w-xl text-sm leading-relaxed font-light sm:text-base">{description}</p>
            </div>

            {aside && <div className="animate-enter-delayed">{aside}</div>}
        </div>
    );
}
