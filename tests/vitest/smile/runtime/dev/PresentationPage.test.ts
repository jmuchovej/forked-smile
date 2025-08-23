import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import PresentationPage from "../../../../../modules/smile/runtime/dev/presentation/PresentationPage.vue";
import type { PresentationMeta } from "../../../../../modules/smile/runtime/dev/presentation/PresentationPage.vue";

// A timeline with two top-level blocks: a single welcome page and a
// two-page instructions block.
const entries = [
  {
    index: 0,
    smileId: "01",
    routeName: "welcome",
    path: "/experiment/demo/welcome",
    params: {},
    page: "01.welcome.vue",
    isDynamic: false,
  },
  {
    index: 1,
    smileId: "02.01",
    routeName: "instructions-overview",
    path: "/experiment/demo/instructions/overview",
    params: {},
    page: "02.instructions/01.overview.vue",
    isDynamic: false,
  },
  {
    index: 2,
    smileId: "02.02",
    routeName: "instructions-quiz",
    path: "/experiment/demo/instructions/quiz",
    params: {},
    page: "02.instructions/02.quiz.vue",
    isDynamic: false,
  },
];

const META: PresentationMeta = {
  title: "Colour words",
  subtitle: "A Stroop task in the browser.",
  description: ["First paragraph.", "Second paragraph."],
  authors: [
    { name: "Ada Lovelace", link: "https://example.edu/ada", affiliation: "Analytical Engines" },
    { name: "Grace Hopper", affiliation: ["Analytical Engines", "Navy Research"] },
  ],
  info: [
    { title: "Preprint", data: "psyarxiv", link: "https://example.edu/preprint" },
    { title: "Code", data: "github" },
  ],
  siteAuthor: { name: "The Lab", link: "https://example.edu" },
};

// The page reads the experiment config, settings and timeline through
// Nuxt's auto-imports, which the root Vitest run has no build for.
const mountWith = (meta: PresentationMeta | undefined) => {
  vi.stubGlobal("useSmileConfig", () => ({
    experiment: { name: "demo", version: "pilot" },
    extra: (key: string) => (key === "presentation" ? meta : undefined),
  }));
  vi.stubGlobal("useSmileSettings", () => ({ buildTime: "2025-08-01T12:00:00.000Z" }));
  vi.stubGlobal("useTimeline", () => ({ entries }));

  return mount(PresentationPage, {
    global: {
      stubs: {
        UButton: {
          props: ["to", "label", "icon"],
          template: "<a :href='to' :data-icon='icon'>{{ label }}<slot /></a>",
        },
        USeparator: { template: "<hr />" },
        FAIcon: true,
      },
    },
  });
};

describe("PresentationPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("numbers the affiliations once each and marks the authors with them", () => {
    const wrapper = mountWith(META);

    expect(wrapper.text()).toContain("Colour words");
    expect(wrapper.text()).toContain("A Stroop task in the browser.");

    const authors = wrapper.findAll("[data-smile=author]");
    expect(authors).toHaveLength(2);
    expect(authors[0]!.text().replace(/\s+/g, "")).toBe("AdaLovelace1");
    expect(authors[1]!.text().replace(/\s+/g, "")).toBe("GraceHopper1,2");

    const affiliations = wrapper
      .findAll("[data-smile=affiliation]")
      .map((a) => a.text().replace(/\s+/g, " "));
    expect(affiliations).toEqual(["1 Analytical Engines", "2 Navy Research"]);

    expect(wrapper.find("a[href='https://example.edu/preprint']").text()).toBe("psyarxiv");
    expect(wrapper.text()).toContain(new Date("2025-08-01T12:00:00.000Z").toLocaleDateString());
  });

  it("links to the start and to the first page of each timeline block", () => {
    const wrapper = mountWith(META);

    expect(wrapper.find("[data-smile=start]").attributes("href")).toBe("/experiment/demo/welcome");

    const links = wrapper.findAll("[data-smile=block-link]");
    expect(links.map((link) => link.text())).toEqual(["welcome", "instructions"]);
    expect(links.map((link) => link.attributes("href"))).toEqual([
      "/experiment/demo/welcome",
      "/experiment/demo/instructions/overview",
    ]);

    const paragraphs = wrapper.findAll("[data-smile=description]").map((p) => p.text());
    expect(paragraphs).toEqual(["First paragraph.", "Second paragraph."]);
  });

  it("falls back to the experiment's name without metadata", () => {
    const wrapper = mountWith(undefined);

    expect(wrapper.find("[data-smile=title]").text()).toBe("demo");
    expect(wrapper.findAll("[data-smile=author]")).toHaveLength(0);
  });
});
