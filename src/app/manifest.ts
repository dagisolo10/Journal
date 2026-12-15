import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "The Journal",
        short_name: "Journal",
        description: "A private place for goals, milestones and the stories between.",
        start_url: "/",
        display: "standalone",
        background_color: "#1d1a18",
        theme_color: "#1d1a18",
        icons: [
            {
                src: "/icon.svg",
                sizes: "any",
                type: "image/svg+xml",
                purpose: "any",
            },
            {
                src: "/icon.svg",
                sizes: "any",
                type: "image/svg+xml",
                purpose: "maskable",
            },
        ],
    };
}
