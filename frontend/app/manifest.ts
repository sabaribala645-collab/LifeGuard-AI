import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LifeGuard AI",
    short_name: "LifeGuard",
    description: "Your personal life administration workspace",
    start_url: "/workspace",
    display: "standalone",
    background_color: "#fafaf5",
    theme_color: "#0f766e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
