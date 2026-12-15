"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "cn";
import { Image as ImageIcon } from "lucide-react";
import { createContext, Dispatch, PropsWithChildren, SetStateAction, useContext, useEffect, useRef, useState } from "react";

const BACKGROUND_COUNT = 9;

const options = Array.from({ length: BACKGROUND_COUNT }, (_, i) => {
    const value = String(i + 1);
    return { value, label: value };
});

interface BackgroundContextValue {
    image: string;
    setImage: Dispatch<SetStateAction<string>>;
    options: { value: string; label: string }[];
}

const BackgroundContext = createContext<BackgroundContextValue | null>(null);

function useBackground() {
    const ctx = useContext(BackgroundContext);
    if (!ctx) throw new Error("useBackground must be used within BackgroundProvider");
    return ctx;
}

export function BackgroundProvider({ children }: PropsWithChildren) {
    const [image, setImage] = useState("1");

    useEffect(() => {
        for (const { value } of options) {
            const img = new window.Image();
            img.src = `/backgrounds/${value}.jpg`;
        }
    }, []);

    return (
        <BackgroundContext.Provider value={{ image, setImage, options }}>
            {options.map((opt) => (
                <div
                    aria-hidden
                    key={opt.value}
                    style={{ backgroundImage: `url('/backgrounds/${opt.value}.jpg')` }}
                    className={cn(image === opt.value ? "opacity-100" : "opacity-0", "pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1000 ease-in-out")}
                />
            ))}
            <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.5)_50%,rgba(0,0,0,0.8)_100%)]" />
            {children}
        </BackgroundContext.Provider>
    );
}

const intervalOptions = [
    { value: "3000", label: "3s" },
    { value: "5000", label: "5s" },
    { value: "8000", label: "8s" },
    { value: "15000", label: "15s" },
    { value: "30000", label: "30s" },
];

export function BackgroundSwitcher() {
    const { image, setImage, options } = useBackground();
    const [show, setShow] = useState(false);
    const [autoCycle, setAutoCycle] = useState(true);
    const [intervalMs, setIntervalMs] = useState("8000");
    const switcherRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!autoCycle) return;
        const id = setInterval(() => {
            setImage((current) => String((Number(current) % options.length) + 1));
        }, Number(intervalMs));
        return () => clearInterval(id);
    }, [autoCycle, intervalMs, options.length, setImage]);

    useEffect(() => {
        if (!show) return;
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            const el = target instanceof Element ? target : null;

            if (el?.closest('[data-slot="select-content"], [data-radix-popper-content-wrapper]')) {
                return;
            }

            if (!switcherRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
                setShow(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [show]);

    return (
        <div className="relative">
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={show}
                aria-label={show ? "Hide background switcher" : "Show background switcher"}
                onClick={() => setShow((current) => !current)}
                className="border-paper/15 bg-ink/60 hover:bg-paper/10 flex size-10 items-center justify-center rounded-full border transition-colors active:scale-[0.98]"
            >
                <ImageIcon className="size-4" />
            </button>

            {show && (
                <div ref={switcherRef} className="border-paper/15 bg-ink/95 absolute top-full right-0 z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-2xl border p-3 shadow-xl backdrop-blur-xl">
                    <p className="text-paper-muted mb-2 px-1 text-[10px] font-semibold tracking-[0.2em] uppercase">Atmosphere</p>
                    <Select
                        value={image}
                        items={options}
                        onValueChange={(value) => {
                            if (typeof value !== "string") return;
                            setAutoCycle(false);
                            setImage(value);
                        }}
                    >
                        <SelectTrigger className="border-paper/15 bg-paper/5 w-full">
                            <span className="flex flex-1 items-center gap-2">
                                <span aria-hidden className="border-paper/15 size-5 shrink-0 rounded-lg border bg-cover bg-center" style={{ backgroundImage: `url('/backgrounds/${image}.jpg')` }} />
                                <span className="truncate">Background {image}</span>
                            </span>
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger={false} className="bg-ink">
                            <SelectGroup>
                                {options.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                        <span aria-hidden className="border-paper/15 size-5 shrink-0 rounded-lg border bg-cover bg-center" style={{ backgroundImage: `url('/backgrounds/${opt.value}.jpg')` }} />
                                        <span>Background {opt.label}</span>
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                    <div className="mt-3 flex items-center justify-between gap-3 px-1">
                        <button type="button" onClick={() => setAutoCycle((v) => !v)} className="text-paper-muted hover:text-paper text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors">
                            {autoCycle ? "Auto cycle: on" : "Auto cycle: off"}
                        </button>
                        <Select
                            value={intervalMs}
                            items={intervalOptions}
                            onValueChange={(value) => {
                                if (typeof value !== "string") return;
                                setIntervalMs(value);
                            }}
                        >
                            <SelectTrigger size="sm" className="border-paper/15 bg-paper/5 w-20 px-2! py-1! text-xs">
                                <SelectValue placeholder="8s" />
                            </SelectTrigger>
                            <SelectContent alignItemWithTrigger={false} className="bg-ink min-w-20">
                                <SelectGroup>
                                    {intervalOptions.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}
        </div>
    );
}
