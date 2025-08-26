import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { $fetch, setup, useTestContext } from "@nuxt/test-utils/e2e";
import { afterAll, describe, expect, it } from "vitest";

const rootDir = fileURLToPath(new URL("../../", import.meta.url));

/**
 * Boots the app in presentation mode. The module reads the mode variable at
 * setup, in this process, so it is set before the app is built; the dev
 * server itself maps the same variable onto the runtime config.
 */
const previousMode = process.env.NUXT_PUBLIC_SMILE_MODE;
process.env.NUXT_PUBLIC_SMILE_MODE = "presentation";

await setup({
  rootDir,
  dev: true,
  server: true,
  browser: false,
});

afterAll(() => {
  if (previousMode === undefined) delete process.env.NUXT_PUBLIC_SMILE_MODE;
  else process.env.NUXT_PUBLIC_SMILE_MODE = previousMode;
});

function generated(...segments: string[]): string {
  const buildDir = useTestContext().nuxt?.options.buildDir;
  if (!buildDir) throw new Error("Nuxt build dir unavailable in test context");
  return readFileSync(join(buildDir, ...segments), "utf8");
}

describe("presentation mode", () => {
  it("serves the presentation page at the root", async () => {
    const html = await $fetch<string>("/");
    expect(html).toContain('id="__nuxt"');

    // The resolved page table names the file the root serves.
    const pages = useTestContext().nuxt?.apps?.default?.pages ?? [];
    const root = pages.find((page) => page.path === "/");
    expect(root?.name).toBe("smile-launcher");
    expect(root?.file).toContain("PresentationPage.vue");
    expect(root?.redirect).toBeUndefined();
  });

  it("leaves the scanned timeline as it is in the other modes", () => {
    const timeline = generated("smile", "timeline.mjs");
    expect(timeline).toContain('export const experimentName = "stroop";');
    expect(timeline).toContain('"path": "/experiment/stroop/welcome"');
    expect(timeline).toContain('"path": "/experiment/stroop/trials/9"');
    expect(timeline).toContain('"smileId": "06.[index]"');
  });

  it("records the mode in the runtime config", () => {
    const mode = useTestContext().nuxt?.options.runtimeConfig.public.smile as
      | { mode?: string }
      | undefined;
    expect(mode?.mode).toBe("presentation");
  });
});

// A production build needs the Nuxt UI Pro licence; without it the check
// that no developer chrome ships is skipped rather than failed.
describe.skipIf(!process.env.NUXT_UI_PRO_LICENSE)("production build", () => {
  it("ships none of the developer chrome", () => {
    execSync("pnpm exec nuxt build", {
      cwd: rootDir,
      stdio: "pipe",
      env: { ...process.env, NUXT_PUBLIC_SMILE_MODE: "production" },
      timeout: 170_000,
    });

    const assets = join(rootDir, ".output", "public", "_nuxt");
    expect(existsSync(assets)).toBe(true);
    const hits = readdirSync(assets).filter((file) => {
      if (!file.endsWith(".js")) return false;
      return readFileSync(join(assets, file), "utf8").includes("DEVELOPER MODE");
    });
    expect(hits).toEqual([]);
  });
});
