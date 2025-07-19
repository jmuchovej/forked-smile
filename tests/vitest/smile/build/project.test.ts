import { describe, expect, it } from "vitest";

import { ProjectOptionsError, resolveProject } from "../../../../modules/smile/build/project";

describe("resolveProject", () => {
  it("applies the defaults when no options are given", () => {
    expect(resolveProject(undefined)).toEqual({
      name: "smile",
      maxWrites: 1000,
      minWriteInterval: 2000,
      anonymousMode: false,
    });
  });

  it("keeps the given values and fills in the rest", () => {
    const project = resolveProject({ name: "stroop-lab", ref: "stroop-lab-v2", maxWrites: 50 });
    expect(project).toEqual({
      name: "stroop-lab",
      ref: "stroop-lab-v2",
      maxWrites: 50,
      minWriteInterval: 2000,
      anonymousMode: false,
    });
  });

  it("rejects a write limit of zero, naming the option", () => {
    expect(() => resolveProject({ maxWrites: 0 })).toThrow(ProjectOptionsError);
    expect(() => resolveProject({ maxWrites: 0 })).toThrow(/project\.maxWrites/);
  });

  it("rejects an empty project name, naming the option", () => {
    expect(() => resolveProject({ name: "" })).toThrow(/project\.name/);
  });

  it("rejects a negative write interval, naming the option", () => {
    expect(() => resolveProject({ minWriteInterval: -1 })).toThrow(/project\.minWriteInterval/);
  });
});
