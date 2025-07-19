import { describe, expect, it } from "vitest";

import { resolveProject } from "../../../../modules/smile/build/project";
import { serializeProject } from "../../../../modules/smile/build/serialize";
import { s } from "../../../../modules/smile/builder";

const stroop = s.stimuli({
  name: "stroop",
  source: "stroop.csv",
  schema: s.schema({
    index: s.number().trialID().int(),
    word: s.string(),
  }),
});

const pilot = s.experiment("stroop", "pilot", { stimuli: stroop });

describe("serializeProject", () => {
  it("derives the record reference from the project and the active experiment", () => {
    const project = serializeProject(resolveProject({ name: "stroop" }), pilot);
    expect(project.ref).toBe("stroop-stroop-pilot");
    expect(project.name).toBe("stroop");
  });

  it("keeps an explicit record reference", () => {
    const project = serializeProject(resolveProject({ name: "stroop", ref: "lab-2025" }), pilot);
    expect(project.ref).toBe("lab-2025");
  });

  it("falls back to the project name without an active experiment", () => {
    const project = serializeProject(resolveProject(undefined), null);
    expect(project).toEqual({
      name: "smile",
      ref: "smile",
      maxWrites: 1000,
      minWriteInterval: 2000,
      anonymousMode: false,
    });
  });
});
