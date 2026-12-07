import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atria", short_name: "Atria", description: "Your own space for work and school.",
    start_url: "/", display: "standalone", background_color: "#f8e0d6", theme_color: "#f0b49d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
