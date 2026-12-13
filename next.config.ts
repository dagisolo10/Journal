import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactCompiler: true,
    cacheComponents: true,
    partialPrefetching: true,
    turbopack: { rules: { "*.css": { as: "*.css", loaders: ["@tailwindcss/turbopack"] } } },
};

export default nextConfig;
