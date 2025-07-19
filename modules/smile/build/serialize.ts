/**
 * Reduce builder objects to the JSON-safe shapes the browser receives.
 */
import type { Experiment } from "../builder/experiment";
import type { Stimuli } from "../builder/stimuli";
import type {
  SerializedExperiment,
  SerializedStimuli,
  SmileProjectSettings,
} from "../runtime/types";
import type { ResolvedProject } from "./project";

/**
 * The project settings as the browser receives them. Without an explicit
 * `ref`, each deployed variant gets its own record collection,
 * `<project name>-<experiment name>-<experiment version>`; with no active
 * experiment the project name alone is used.
 */
export function serializeProject(
  project: ResolvedProject,
  experiment: Experiment | null,
): SmileProjectSettings {
  const ref =
    project.ref ??
    (experiment ? `${project.name}-${experiment.name}-${experiment.version}` : project.name);
  return {
    name: project.name,
    ref,
    maxWrites: project.maxWrites,
    minWriteInterval: project.minWriteInterval,
    anonymousMode: project.anonymousMode,
  };
}

export function serializeStimuli(stimuli: Stimuli): SerializedStimuli {
  return {
    name: stimuli.name,
    sources: stimuli.sources,
    trialIDColumn: stimuli.trialIDColumn,
    columns: stimuli.table.summarizeColumns(),
  };
}

export function serializeExperiment(experiment: Experiment): SerializedExperiment {
  return {
    id: experiment.id,
    name: experiment.name,
    version: experiment.version,
    services: [...experiment.services],
    randomizer: experiment.randomizer,
    allowRepeats: experiment.allowRepeats,
    autoSave: experiment.autoSave,
    extra: JSON.parse(JSON.stringify(experiment.extra)) as Record<string, unknown>,
    stimuli: serializeStimuli(experiment.stimuli),
  };
}
