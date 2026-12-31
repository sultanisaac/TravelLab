import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TravelLab | Umroh, Haji & Tour Halal",
    short_name: "TravelLab",
    description:
      "Biro perjalanan Umroh, Haji Khusus, dan Tour Halal berizin resmi PPIU & PIHK dengan Portal Jamaah terpadu.",
    start_url: "/id",
    display: "standalone",
    background_color: "#1D2D4A",
    theme_color: "#1D2D4A",
    icons: [
      {
        src: "/images/hero-makkah.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
