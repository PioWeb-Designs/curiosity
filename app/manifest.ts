import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Curiosity",
    short_name: "Curiosity",
    description: "A community for curious minds",
    start_url: "/feed",
    display: "standalone",
    background_color: "#050c30",
    theme_color: "#0866f2",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
