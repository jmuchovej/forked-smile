import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

const unwatched = [
  /[\\/]node_modules[\\/]/,
  /[\\/]\.(devenv|.+)[\\/]/,
  /[\\/](docs|tests|dist|scripts)[\\/]/,
];

export default defineNuxtConfig({
  compatibilityDate: "2025-06-16",
  future: {
    compatibilityVersion: 4,
  },
  ssr: false,
  pages: true,
  modules: ["@nuxt/ui-pro"],
  css: ["~/assets/css/main.css"],
  alias: {
    "#smile": fileURLToPath(new URL("./modules/smile", import.meta.url)),
  },
  devServer: {
    port: 7645,
  },
  ignore: [".devenv/**", ".*/**", "docs/**", "tests/**", "scripts/**"],
  vite: {
    server: {
      watch: {
        ignored: [".devenv/**", ".*/**", "**/docs/**"],
      },
    },
  },
  nitro: {
    devStorage: {
      root: {
        driver: "fs",
        readOnly: true,
        base: rootDir,
        watchOptions: { ignored: unwatched },
      },
    },
  },
});
