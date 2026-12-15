"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image as ImageIcon } from "lucide-react";
import { createContext, PropsWithChildren, useContext, useEffect, useRef, useState } from "react";

type BackgroundImage = "sunset" | "snow" | "birds";

const options: { value: BackgroundImage; label: string }[] = [
    { value: "snow", label: "Snow" },
    { value: "birds", label: "Birds" },
    { value: "sunset", label: "Sunset" },
];

interface BackgroundContextValue {
    image: BackgroundImage;
    setImage: (image: BackgroundImage) => void;
    options: { value: BackgroundImage; label: string }[];
}

const BackgroundContext = createContext<BackgroundContextValue | null>(null);

function useBackground() {
    const ctx = useContext(BackgroundContext);
    if (!ctx) {
        throw new Error("useBackground must be used within BackgroundProvider");
    }
    return ctx;
}

export function BackgroundProvider({ children }: PropsWithChildren) {
    const [image, setImage] = useState<BackgroundImage>("snow");

    return (
        <BackgroundContext.Provider value={{ image, setImage, options }}>
            <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-1000" style={{ backgroundImage: `url('/inspirations/${image}.jpg')` }} />
            <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.5)_50%,rgba(0,0,0,0.8)_100%)]" />
            {children}
        </BackgroundContext.Provider>
    );
}

export function BackgroundSwitcher() {
    const { image, setImage, options } = useBackground();
    const [show, setShow] = useState(false);

    const switcherRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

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
                className="border-ink/10 bg-ink flex size-8 items-center justify-center rounded-full border transition-colors hover:bg-paper/10"
            >
                <ImageIcon className="size-3.5" />
            </button>

            {show && (
                <div ref={switcherRef} className="border-ink/10 bg-ink/95 absolute top-full right-0 z-50 mt-2 w-52 rounded-2xl border p-3 shadow-xl backdrop-blur-xl">
                    <p className="text-paper-muted mb-2 px-1 text-[10px] font-semibold tracking-[0.2em] uppercase">Atmosphere</p>
                    <Select value={image} items={options} onValueChange={(value) => setImage(value as BackgroundImage)}>
                        <SelectTrigger className="border-paper/15 w-full bg-paper/5">
                            <SelectValue placeholder="Select a background..." />
                        </SelectTrigger>

                        <SelectContent alignItemWithTrigger={false} className="dark">
                            <SelectGroup>
                                {options.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>
            )}
        </div>
    );
}
