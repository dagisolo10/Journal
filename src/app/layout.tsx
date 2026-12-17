import "@/app/globals.css";

import AppShell from "@/components/app-shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";
import { britney, plusJakarta } from "@/constants/fonts";
import TanStackQueryClientProvider from "@/providers/query-provider";
import ServiceRegister from "@/providers/service-register";
import JournalSync from "@/providers/journal-sync";
import { cn } from "cn";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
    title: "The Journal",
    description: "A private place for goals, milestones and the stories between.",
    applicationName: "The Journal",
    manifest: "/manifest.webmanifest",
    icons: {
        icon: [
            { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
            { url: "/icon.svg", type: "image/svg+xml" },
        ],
        apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
        shortcut: ["/icon-192.png"],
    },
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "The Journal" },
    formatDetection: { telephone: false },
};

export const viewport: Viewport = {
    initialScale: 1,
    viewportFit: "cover",
    themeColor: "#1d1a18",
    width: "device-width",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={cn("h-full antialiased", ...britney, ...plusJakarta)}>
            <body className="flex min-h-full flex-col">
                <Toaster>
                    <TanStackQueryClientProvider>
                        <ServiceRegister>
                            <JournalSync />
                            <TooltipProvider>
                                <AppShell>{children}</AppShell>
                            </TooltipProvider>
                        </ServiceRegister>
                    </TanStackQueryClientProvider>
                </Toaster>
            </body>
        </html>
    );
}
