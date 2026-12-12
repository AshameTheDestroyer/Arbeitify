import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    transpilePackages: ["@arbeitify/dto", "@arbeitify/ui", "@arbeitify/theme", "@arbeitify/locales"],
};

export default nextConfig;
