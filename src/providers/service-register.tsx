"use client";

import PwaUpdatePrompt from "@/components/pwa-update-prompt";
import { usePathname, useRouter } from "next/navigation";
import { PropsWithChildren, useCallback, useEffect, useRef, useState } from "react";

const ROUTES = ["/", "/entry", "/goal", "/accomplishment", "/settings"];
const UPDATE_CHECK_INTERVAL_MS = 60_000;

export default function ServiceRegister({ children }: PropsWithChildren) {
    const router = useRouter();
    const pathname = usePathname();

    const [updating, setUpdating] = useState(false);
    const [updateReady, setUpdateReady] = useState(false);

    const reloadAfterUpdateRef = useRef(false);
    const waitingWorkerRef = useRef<ServiceWorker | null>(null);
    const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

    const warmRoutes = useCallback(async () => {
        if (!navigator.onLine) return;
        await Promise.allSettled(ROUTES.map((route) => fetch(route, { cache: "reload", credentials: "same-origin" }).catch(() => undefined)));
    }, []);

    useEffect(() => {
        for (const route of ROUTES) {
            try {
                router.prefetch(route);
            } catch {
                // Ignore prefetch errors; the service worker caches routes at runtime.
            }
        }
    }, [router]);

    useEffect(() => {
        // if (process.env.NODE_ENV !== "production") return;

        if (!("serviceWorker" in navigator)) return;

        let disposed = false;
        let intervalId: number | undefined;

        const markUpdateReady = (worker: ServiceWorker | null) => {
            if (!navigator.serviceWorker.controller) return;
            waitingWorkerRef.current = worker;
            setUpdateReady(true);
        };

        const onMessage = (event: MessageEvent) => {
            if (event.data?.type !== "SW_UPDATE_READY") return;
            markUpdateReady((event.source as ServiceWorker | null) ?? null);
        };

        const onControllerChange = () => {
            void warmRoutes();

            if (reloadAfterUpdateRef.current) {
                reloadAfterUpdateRef.current = false;
                window.location.reload();
            }
        };

        const checkForUpdate = () => {
            if (!navigator.onLine) return;
            const registration = registrationRef.current;
            if (registration) void registration.update().catch(() => undefined);
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") checkForUpdate();
        };

        const register = async () => {
            try {
                const registration = await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
                if (disposed) return;

                registrationRef.current = registration;

                if (registration.waiting && navigator.serviceWorker.controller) {
                    markUpdateReady(registration.waiting);
                }

                registration.addEventListener("updatefound", () => {
                    const installing = registration.installing;
                    if (!installing) return;

                    installing.addEventListener("statechange", () => {
                        if (installing.state === "installed") markUpdateReady(installing);
                    });
                });

                void warmRoutes();
                checkForUpdate();
                intervalId = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
            } catch (error) {
                console.error("Service worker registration failed", error);
            }
        };

        window.addEventListener("online", checkForUpdate);
        navigator.serviceWorker.addEventListener("message", onMessage);
        document.addEventListener("visibilitychange", onVisibilityChange);
        navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

        void register();

        return () => {
            disposed = true;
            if (intervalId !== undefined) window.clearInterval(intervalId);
            window.removeEventListener("online", checkForUpdate);
            navigator.serviceWorker.removeEventListener("message", onMessage);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
        };
    }, [warmRoutes]);

    useEffect(() => {
        if (!("serviceWorker" in navigator) || !navigator.onLine || !navigator.serviceWorker.controller) return;
        void fetch(pathname, { credentials: "same-origin" }).catch(() => undefined);
    }, [pathname]);

    const applyUpdate = () => {
        const worker = waitingWorkerRef.current ?? registrationRef.current?.waiting;

        setUpdating(true);
        reloadAfterUpdateRef.current = true;

        if (worker) {
            worker.postMessage({ type: "SKIP_WAITING" });
        } else {
            window.location.reload();
        }

        window.setTimeout(() => {
            if (reloadAfterUpdateRef.current) {
                reloadAfterUpdateRef.current = false;
                window.location.reload();
            }
        }, 2000);
    };

    const dismissUpdate = () => {
        setUpdateReady(false);
        waitingWorkerRef.current = null;
    };

    return (
        <>
            {children}
            <PwaUpdatePrompt visible={updateReady} updating={updating} onUpdate={applyUpdate} onDismiss={dismissUpdate} />
        </>
    );
}
