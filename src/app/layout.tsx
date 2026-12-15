import "@/app/globals.css";

import AppShell from "@/components/app-shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { britney, plusJakarta } from "@/constants/fonts";
import TanStackQueryClientProvider from "@/providers/query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { cn } from "cn";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
    title: "The Journal",
    description: "A private place for goals, milestones and the stories between.",
    manifest: "/manifest.webmanifest",
    icons: {
        icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
        apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
    },
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "The Journal" },
};

export const viewport: Viewport = {
    initialScale: 1,
    viewportFit: "cover",
    themeColor: "#1d1a18",
    width: "device-width",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={cn("h-full antialiased", ...britney, ...plusJakarta)} suppressHydrationWarning>
            <body className="flex min-h-full flex-col">
                <ThemeProvider>
                    <TanStackQueryClientProvider>
                        <TooltipProvider>
                            <AppShell>{children}</AppShell>
                        </TooltipProvider>
                    </TanStackQueryClientProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
