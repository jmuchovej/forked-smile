import { describe, expect, it } from "vitest";

import { resolveSmileSettings } from "../../../../modules/smile/runtime/settings";

describe("resolveSmileSettings", () => {
  it("fills every default when nothing is configured", () => {
    const settings = resolveSmileSettings(undefined);
    expect(settings.mode).toBe("production");
    expect(settings.activeExperiment).toBeNull();
    expect(settings.experiment).toBeNull();
    expect(settings.availableExperiments).toEqual([]);
    expect(settings.project).toEqual({
      name: "smile",
      ref: "smile",
      maxWrites: 1000,
      minWriteInterval: 2000,
      anonymousMode: false,
    });
    expect(Object.values(settings.firebase)).toEqual(["", "", "", "", "", ""]);
  });

  it("keeps a known mode and narrows unknown values to production", () => {
    expect(resolveSmileSettings({ mode: "development" }).mode).toBe("development");
    expect(resolveSmileSettings({ mode: "testing" }).mode).toBe("testing");
    expect(resolveSmileSettings({ mode: "presentation" }).mode).toBe("presentation");
    expect(resolveSmileSettings({ mode: "staging" as never }).mode).toBe("production");
  });

  it("passes the build time through and leaves it empty when unknown", () => {
    expect(resolveSmileSettings({ buildTime: "2025-08-14T01:02:03.000Z" }).buildTime).toBe(
      "2025-08-14T01:02:03.000Z",
    );
    expect(resolveSmileSettings(undefined).buildTime).toBe("");
  });

  it("derives the storage keys from the project name", () => {
    const settings = resolveSmileSettings({
      project: {
        name: "stroop-lab",
        ref: "stroop-lab-stroop-pilot",
        maxWrites: 5,
        minWriteInterval: 0,
        anonymousMode: true,
      },
    });
    expect(settings.localStorageKey).toBe("smilestore-stroop-lab");
    expect(settings.devLocalStorageKey).toBe("smilestore-stroop-lab_dev");
    expect(settings.project.maxWrites).toBe(5);
  });

  it("passes the Firebase settings through", () => {
    const settings = resolveSmileSettings({
      firebase: {
        apiKey: "k",
        authDomain: "d",
        projectId: "my-lab",
        storageBucket: "b",
        messagingSenderId: "m",
        appId: "a",
      },
    });
    expect(settings.firebase.projectId).toBe("my-lab");
  });

  it("returns a frozen object", () => {
    const settings = resolveSmileSettings(undefined);
    expect(Object.isFrozen(settings)).toBe(true);
    expect(Object.isFrozen(settings.project)).toBe(true);
  });
});
