/**
 * Project settings declared as module options (`smile.project` in
 * `nuxt.config.ts`): where participant records are kept and how often they
 * may be written. These describe data plumbing rather than experimental
 * conditions, so they sit beside the Nuxt configuration instead of in
 * `smile.config.ts`.
 */
import { z } from "zod";

export const projectOptionsSchema = z.object({
  /** Name of the project; keys browser storage and the record collection. */
  name: z.string().min(1).default("smile"),
  /**
   * Identifier of this deployment's record collection. Defaults to
   * `<name>-<experiment name>-<experiment version>` of the active experiment
   * when the module resolves the runtime settings.
   */
  ref: z.string().min(1).optional(),
  /** Maximum number of saves a participant may make to the data service. */
  maxWrites: z.number().int().positive().default(1000),
  /** Minimum milliseconds between two saves. */
  minWriteInterval: z.number().int().nonnegative().default(2000),
  /** Whether the experiment avoids asking participants for identifying details. */
  anonymousMode: z.boolean().default(false),
});

/** What a project may write under `smile.project`. */
export type SmileProjectOptions = z.input<typeof projectOptionsSchema>;

/** The project settings with defaults applied. */
export type ResolvedProject = z.output<typeof projectOptionsSchema>;

export class ProjectOptionsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectOptionsError";
  }
}

/**
 * Applies defaults to the `project` module options and rejects invalid
 * values with an error naming the offending option (`project.maxWrites`).
 */
export function resolveProject(options: SmileProjectOptions | undefined): ResolvedProject {
  const result = projectOptionsSchema.safeParse(options ?? {});
  if (!result.success) {
    const issue = result.error.issues[0]!;
    const path = ["project", ...issue.path].join(".");
    throw new ProjectOptionsError(`Invalid smile module option ${path}: ${issue.message}`);
  }
  return result.data;
}
