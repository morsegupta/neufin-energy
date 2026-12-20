import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Neufin Energy Intelligence (Demo)",
    short_name: "Neufin Energy",
    description: "Connect business electricity information, verify it and turn it into energy decisions. Demo with simulated IES exchange.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8fa",
    theme_color: "#f7f8fa",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
