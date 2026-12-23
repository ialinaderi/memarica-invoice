import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    // Same port and output folder as before, so existing deploy settings keep working.
    server: { port: 3000 },
    build: { outDir: "build", chunkSizeWarningLimit: 2000 },
    plugins: [
        react(),
        VitePWA({
            // Must stay "service-worker.js": installed copies of the old app only
            // look for updates at this address.
            filename: "service-worker.js",
            registerType: "autoUpdate",
            injectRegister: false,
            includeAssets: ["favicon.ico", "assets/*.png", "fonts/**/*.ttf"],
            workbox: {
                // Pages of the pre-1.0 app cannot ask a waiting worker to take
                // over, so without these they would stay on the old version.
                skipWaiting: true,
                clientsClaim: true,
                globPatterns: ["**/*.{js,css,html,woff2}"],
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
            },
            manifest: {
                name: "پیش‌فاکتور معماریکا",
                short_name: "معماریکا",
                description: "صدور و مدیریت پیش‌فاکتورهای معماریکا",
                lang: "fa",
                dir: "rtl",
                start_url: "/",
                display: "standalone",
                theme_color: "#6D7C69",
                background_color: "#ffffff",
                icons: [
                    { src: "logo192.png", sizes: "192x192", type: "image/png" },
                    { src: "logo512.png", sizes: "512x512", type: "image/png" },
                    {
                        src: "logo-maskable.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
            },
        }),
    ],
    test: {
        environment: "jsdom",
        setupFiles: "./src/test/setup.js",
        restoreMocks: true,
    },
});
