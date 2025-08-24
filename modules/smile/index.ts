/**
 * Smile as a local Nuxt module.
 *
 * Everything framework-provided lives under this directory so that it can
 * later be lifted out as a published module without content edits. Code
 * under `runtime/` is shipped to the browser; everything else runs at build
 * time inside Nuxt.
 */
import { existsSync } from "node:fs";

import {
  addComponentsDir,
  addImports,
  addImportsDir,
  addLayout,
  addPlugin,
  addTemplate,
  addTypeTemplate,
  createResolver,
  defineNuxtModule,
  extendPages,
  installModule,
  useLogger,
} from "@nuxt/kit";
import type { WatchEvent } from "@nuxt/schema";
import { isAbsolute, relative, resolve as resolvePath } from "pathe";

import { expectedConfigFiles, loadSmileConfig, watchSmileConfig } from "./build/config";
import { resolveProject, type SmileProjectOptions } from "./build/project";
import { type ScanResult, scanExperiment } from "./build/scanner";
import { serializeExperiment, serializeProject } from "./build/serialize";
import { loadAllStimuli, type LoadedStimuli } from "./build/stimuli";
import {
  stimuliModuleContents,
  stimuliTypesContents,
  timelineModuleContents,
  timelineTypesContents,
} from "./build/templates";
import { isSmileMode } from "./runtime/settings";
import type { SmileAppConfig, SmileMode, SmilePublicRuntimeConfig } from "./runtime/types";

export interface SmileModuleOptions {
  /**
   * Identifier (`name@version`) of the experiment to build, overriding
   * `activeExperiment` in `smile.config.ts`. The `SMILE_EXPERIMENT`
   * environment variable takes precedence over this option.
   */
  experiment?: string;
  /** Directory holding experiment timelines, relative to the project root. */
  experimentsDir?: string;
  /** Directory holding stimulus data files, relative to the project root. */
  stimuliDir?: string;
  /** Base name of the configuration file, without extension. */
  configPath?: string;
  /**
   * Where participant records are kept and how often they may be written.
   * Data plumbing rather than experimental conditions, which is why it sits
   * here and not in `smile.config.ts`. Defaults are listed in `build/project.ts`.
   */
  project?: SmileProjectOptions;
}

declare module "nuxt/schema" {
  interface NuxtConfig {
    smile?: SmileModuleOptions;
  }
  interface NuxtOptions {
    smile: SmileModuleOptions;
  }
}

export default defineNuxtModule<SmileModuleOptions>({
  meta: {
    name: "smile",
    configKey: "smile",
    compatibility: {
      nuxt: ">=3.17.0 <4.0.0",
    },
  },
  defaults: {
    experimentsDir: "experiments",
    stimuliDir: "stimuli",
    configPath: "smile.config",
  },
  async setup(options, nuxt) {
    const logger = useLogger("smile");
    const { resolve } = createResolver(import.meta.url);
    const moduleDir = resolve(".");
    const rootDir = nuxt.options.rootDir;

    // `#smile` points at this directory for application code and for the
    // configuration file. It becomes the package name once published.
    nuxt.options.alias["#smile"] = moduleDir;

    // Runtime code is authored in TypeScript and Vue SFCs; let Nuxt transpile it.
    nuxt.options.build.transpile.push(resolve("./runtime"));

    // ─── Configuration ───────────────────────────────────────────────────

    const loaded = await loadSmileConfig({
      rootDir,
      moduleDir,
      configPath: options.configPath,
      experimentOverride: options.experiment,
    });

    if (!loaded.configFile) {
      logger.warn(
        `No configuration file found in ${rootDir}. Expected one of: ${expectedConfigFiles(options.configPath).join(", ")}. No experiments will be available.`,
      );
    } else {
      logger.info(
        `Active experiment: ${loaded.activeExperiment} (from ${loaded.activeSource}); config: ${relative(rootDir, loaded.configFile)}`,
      );
    }

    // Fails the build with the offending option named when a value is invalid.
    const project = resolveProject(options.project);
    logger.info(`Project "${project.name}"`);

    // `development` under the dev server, `production` otherwise, unless
    // NUXT_PUBLIC_SMILE_MODE names another mode. Nuxt maps that variable onto
    // the runtime key as well; reading it here lets the module register the
    // pages a mode needs, which is a build-time decision.
    const envMode = process.env.NUXT_PUBLIC_SMILE_MODE;
    const mode: SmileMode = isSmileMode(envMode)
      ? envMode
      : nuxt.options.dev
        ? "development"
        : "production";

    const publicConfig: SmilePublicRuntimeConfig = {
      activeExperiment: loaded.activeExperiment,
      experiment: loaded.experiment ? serializeExperiment(loaded.experiment) : null,
      availableExperiments: loaded.config?.getExperimentIds() ?? [],
      mode,
      // When this build was produced; the presentation landing page shows it.
      buildTime: new Date().toISOString(),
      project: serializeProject(project, loaded.experiment),
      // Declared empty so that the NUXT_PUBLIC_SMILE_FIREBASE_* variables
      // apply; credentials never live in the repository.
      firebase: {
        apiKey: "",
        authDomain: "",
        projectId: "",
        storageBucket: "",
        messagingSenderId: "",
        appId: "",
      },
    };
    const appConfig: SmileAppConfig = {
      activeExperiment: publicConfig.activeExperiment,
      availableExperiments: publicConfig.availableExperiments,
    };

    // Nuxt infers these keys' types from their values, which would pin the
    // nullable fields to whatever the demo config happens to contain.
    (nuxt.options.runtimeConfig.public as Record<string, unknown>).smile = publicConfig;
    (nuxt.options.appConfig as Record<string, unknown>).smile = appConfig;

    // ─── Stimuli ─────────────────────────────────────────────────────────

    const stimuliDir = resolvePath(rootDir, options.stimuliDir ?? "stimuli");
    const experimentsDir = resolvePath(rootDir, options.experimentsDir ?? "experiments");

    let datasets: Record<string, LoadedStimuli> = {};
    if (loaded.config) {
      // Errors carry file, row and column; let them fail the build as-is.
      datasets = await loadAllStimuli(loaded.config, stimuliDir);
      for (const dataset of Object.values(datasets)) {
        logger.info(
          `Stimuli "${dataset.name}": ${dataset.rows.length} rows from ${dataset.files.join(", ")}`,
        );
      }
    }
    const activeDataset = loaded.experiment?.stimuli.name ?? null;

    addTemplate({
      filename: "smile/stimuli.mjs",
      write: true,
      getContents: () => stimuliModuleContents({ active: activeDataset, datasets }),
    });
    addTypeTemplate({
      filename: "smile/stimuli.d.ts",
      getContents: () => stimuliTypesContents(loaded.config, activeDataset),
    });

    // ─── Experiment timeline ─────────────────────────────────────────────

    let scan: ScanResult | null = null;
    if (loaded.experiment) {
      const { experiment } = loaded;
      // Scan errors name the directory and entries; let them fail the build.
      scan = scanExperiment({
        experimentsDir,
        name: experiment.name,
        version: experiment.version,
        trialIds: datasets[experiment.stimuli.name]?.trialIds ?? [],
      });
      logger.info(
        `Experiment "${experiment.id}": ${scan.pages.length} pages, ${scan.entries.length} timeline entries from ${relative(rootDir, scan.experimentDir)}/`,
      );
    }

    // Experiment pages, plus the framework pages: in development a launcher
    // at `/` and an index per experiment; in production those paths redirect
    // to the first timeline entry; in presentation mode `/` is the landing
    // page that introduces the study and links into its timeline.
    const firstEntry = scan?.entries[0] ?? null;
    const experimentRoutes = scan?.routes.map((r) => r.route) ?? [];
    const launcherPage = resolve("./runtime/pages/launcher.vue");
    const indexPage = resolve("./runtime/pages/experiment-index.vue");
    const withdrawPage = resolve("./runtime/pages/withdraw.vue");
    const presentationPage = resolve("./runtime/dev/presentation/PresentationPage.vue");
    const isDev = nuxt.options.dev;

    extendPages((pages) => {
      pages.push(...experimentRoutes);

      if (mode === "presentation") {
        pages.push({ name: "smile-launcher", path: "/", file: presentationPage });
      } else if (isDev || !firstEntry) {
        pages.push({ name: "smile-launcher", path: "/", file: launcherPage });
      } else {
        pages.push({ name: "smile-launcher", path: "/", redirect: firstEntry.path });
      }

      if (isDev) {
        pages.push({ name: "smile-experiment-index", path: "/experiment/:name", file: indexPage });
      } else if (firstEntry && scan) {
        pages.push({
          name: "smile-experiment-index",
          path: `/experiment/${scan.experimentName}`,
          redirect: firstEntry.path,
        });
      }

      // Where the status bar sends a participant who withdraws. A framework
      // page outside the timeline, available in development and production.
      if (scan) {
        pages.push({
          name: "smile-withdraw",
          path: `/experiment/${scan.experimentName}/withdraw`,
          file: withdrawPage,
        });
      }
    });

    addTemplate({
      filename: "smile/timeline.mjs",
      write: true,
      getContents: () => timelineModuleContents(scan),
    });
    addTypeTemplate({
      filename: "smile/timeline.d.ts",
      getContents: () => timelineTypesContents(),
    });

    // Reload when the configuration, stimuli or experiment files change
    // during development. A full restart is the only reliable way to re-run
    // this setup on Nuxt 3.
    if (nuxt.options.dev) {
      const watchedDirs = [stimuliDir, experimentsDir].filter((dir) => existsSync(dir));
      nuxt.options.watch.push(...watchedDirs);
      nuxt.hook("builder:watch", (event: WatchEvent, path: string) => {
        const absolute = isAbsolute(path) ? path : resolvePath(nuxt.options.srcDir, path);
        if (watchedDirs.some((dir) => absolute.startsWith(`${dir}/`))) {
          logger.info(`${relative(rootDir, absolute)} ${event}; restarting`);
          void nuxt.callHook("restart", { hard: true });
        }
      });

      const unwatch = await watchSmileConfig({
        rootDir,
        moduleDir,
        configPath: options.configPath,
        experimentOverride: options.experiment,
        onChange: (event) => {
          logger.info(`${relative(rootDir, event.path)} ${event.type}; restarting`);
          void nuxt.callHook("restart", { hard: true });
        },
      });
      if (unwatch) nuxt.hook("close", () => unwatch());
    }

    // ─── Runtime ─────────────────────────────────────────────────────────

    // The framework's stores are Pinia stores; register Pinia here so a
    // project gets it by adding this module alone. Nuxt de-duplicates the
    // module by name if the project lists `@pinia/nuxt` as well.
    await installModule("@pinia/nuxt");

    // Configures the data service and seeds the random number generator
    // before the first page renders.
    addPlugin({ src: resolve("./runtime/plugins/participant.client.ts"), mode: "client" });

    addImportsDir(resolve("./runtime/composables"));
    // The framework's stores, usable from pages without an import.
    addImports([
      { name: "useSmileStore", from: resolve("./runtime/stores/smilestore") },
      { name: "useLog", from: resolve("./runtime/stores/log") },
    ]);
    // The built-in views, usable from pages as <SmileInformedConsentView>
    // and so on. The directory a view lives in is not part of its name.
    addComponentsDir({
      path: resolve("./runtime/components"),
      prefix: "Smile",
      pathPrefix: false,
    });

    // The developer chrome exists only under the dev server: a production
    // build never registers it, so none of it reaches participants. Type
    // generation (`nuxt prepare`) still sees it so the shell type-checks.
    if (isDev || nuxt.options._prepare) {
      addComponentsDir({
        path: resolve("./runtime/dev/developer"),
        prefix: "SmileDev",
        pathPrefix: false,
        // The directory also holds the panel composable.
        extensions: [".vue"],
      });
    }
    // The presentation controls ship with every build, since a production
    // build in presentation mode needs them.
    addComponentsDir({
      path: resolve("./runtime/dev/presentation"),
      prefix: "SmilePresentation",
      pathPrefix: false,
    });

    // The shell every experiment page renders inside.
    addLayout(resolve("./runtime/layouts/smile.vue"), "smile");
  },
});
