import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactCompiler: true,
    cacheComponents: true,
    partialPrefetching: true,
    turbopack: { rules: { "*.css": { as: "*.css", loaders: ["@tailwindcss/turbopack"] } } },
    async headers() {
        return [
            {
                source: "/service-worker.js",
                headers: [
                    { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
                    { key: "Content-Type", value: "application/javascript; charset=utf-8" },
                ],
            },
        ];
    },
};

export default nextConfig;
