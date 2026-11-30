import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AiAN Studio",
    short_name: "AiAN",
    description:
      "A local-first workspace for Korean OCR, manhwa translation, artwork cleanup and typesetting.",
    start_url: "/",
    display: "standalone",
    background_color: "#111518",
    theme_color: "#66c6a7",
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
