"use client";

import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { BACKGROUND_INTERVAL_OPTIONS, BACKGROUND_OPTIONS } from "@/lib/preferences";
import { showToast } from "@/lib/feedback";
import { cn } from "cn";
import { createContext, useCallback, useContext, useEffect, type PropsWithChildren } from "react";

interface BackgroundContextValue {
    image: string;
    autoCycle: boolean;
    intervalMs: number;
    options: typeof BACKGROUND_OPTIONS;
    setIntervalMs: (value: number) => void;
    setAutoCycle: (value: boolean) => void;
    selectBackground: (value: string) => void;
    intervalOptions: typeof BACKGROUND_INTERVAL_OPTIONS;
}

const BackgroundContext = createContext<BackgroundContextValue | null>(null);

export function useBackground() {
    const ctx = useContext(BackgroundContext);
    if (!ctx) throw new Error("useBackground must be used within BackgroundProvider");
    return ctx;
}

export function BackgroundProvider({ children }: PropsWithChildren) {
    const { preferences, updatePreferences } = useCurrentUser();
    const { imageId, autoCycle, intervalMs } = preferences.background;

    useEffect(() => {
        for (const { value } of BACKGROUND_OPTIONS) {
            const img = new window.Image();
            img.src = `/backgrounds/${value}.jpg`;
        }
    }, []);

    useEffect(() => {
        if (!autoCycle) return;

        const id = window.setInterval(() => {
            const next = String((Number(imageId) % BACKGROUND_OPTIONS.length) + 1);
            void updatePreferences({ background: { imageId: next } }).catch(() => undefined);
        }, intervalMs);

        return () => window.clearInterval(id);
    }, [autoCycle, imageId, intervalMs, updatePreferences]);

    const selectBackground = useCallback(
        (value: string) => {
            void updatePreferences({ background: { imageId: value, autoCycle: false } }).catch(() => showToast("Could not save the background", "Your journal is still available on this device.", "error"));
        },
        [updatePreferences],
    );

    const setAutoCycle = useCallback(
        (value: boolean) => {
            void updatePreferences({ background: { autoCycle: value } }).catch(() => showToast("Could not save that setting", "Please try again.", "error"));
        },
        [updatePreferences],
    );

    const setIntervalMs = useCallback(
        (value: number) => {
            void updatePreferences({ background: { intervalMs: value } }).catch(() => showToast("Could not save that setting", "Please try again.", "error"));
        },
        [updatePreferences],
    );

    return (
        <BackgroundContext.Provider
            value={{
                autoCycle,
                intervalMs,
                setAutoCycle,
                setIntervalMs,
                image: imageId,
                selectBackground,
                options: BACKGROUND_OPTIONS,
                intervalOptions: BACKGROUND_INTERVAL_OPTIONS,
            }}
        >
            {BACKGROUND_OPTIONS.map((opt) => (
                <div
                    aria-hidden
                    key={opt.value}
                    style={{ backgroundImage: `url('/backgrounds/${opt.value}.jpg')` }}
                    className={cn(imageId === opt.value ? "opacity-100" : "opacity-0", "pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1000 ease-in-out")}
                />
            ))}
            <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.5)_50%,rgba(0,0,0,0.8)_100%)]" />
            {children}
        </BackgroundContext.Provider>
    );
}
