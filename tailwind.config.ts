import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        midnight: "#060816",
        aurora: "#77e2ff",
        neon: "#7c5cff",
        glow: "#22d3ee"
      },
      boxShadow: {
        glass: "0 24px 80px rgba(17, 24, 39, 0.45)",
        neon: "0 0 0 1px rgba(255,255,255,0.08), 0 20px 50px rgba(34, 211, 238, 0.18)"
      },
      backgroundImage: {
        "mesh-dark":
          "radial-gradient(circle at top left, rgba(124, 92, 255, 0.22), transparent 32%), radial-gradient(circle at top right, rgba(34, 211, 238, 0.18), transparent 30%), radial-gradient(circle at bottom, rgba(16, 185, 129, 0.12), transparent 35%), linear-gradient(135deg, #04050d 0%, #0c1022 46%, #070b17 100%)"
      },
      animation: {
        float: "float 8s ease-in-out infinite",
        pulseSoft: "pulseSoft 2.6s ease-in-out infinite",
        fadeUp: "fadeUp 0.35s ease-out"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" }
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" }
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      }
    }
  },
  plugins: []
};

export default config;
