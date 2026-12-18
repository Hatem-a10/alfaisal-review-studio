import { defineConfig } from "vite";
// Cloudflare is the only build target; vite.cloudflare.config picks staging or production from REVIEW_STUDIO_TARGET.
export default defineConfig(async (configEnv) => {
  const { default: cloudflare } = await import("./vite.cloudflare.config");
  return typeof cloudflare === "function" ? cloudflare(configEnv) : cloudflare;
});
