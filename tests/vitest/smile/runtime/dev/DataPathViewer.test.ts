import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import DataPathViewer from "../../../../../modules/smile/runtime/dev/developer/DataPathViewer.vue";

describe("DataPathViewer", () => {
  it("prints primitives and previews nested values until they are expanded", async () => {
    const wrapper = mount(DataPathViewer, {
      props: { data: { rt: 512, word: "RED", nested: { depth: 2 }, list: [1, 2, 3] } },
    });

    const text = wrapper.text();
    expect(text).toContain("rt:");
    expect(text).toContain("512");
    expect(text).toContain('"RED"');
    expect(text).toContain("{...}");
    expect(text).toContain("[3 items]");
    expect(text).not.toContain("depth:");

    const nestedRow = wrapper
      .findAll(".node-content")
      .find((row) => row.text().includes("nested:"));
    await nestedRow!.trigger("click");

    expect(wrapper.text()).toContain("depth:");
    expect(wrapper.text()).toContain("2");
    expect(wrapper.findAllComponents(DataPathViewer).length).toBeGreaterThan(0);
  });

  it("prints a bare primitive", () => {
    expect(mount(DataPathViewer, { props: { data: null } }).text()).toBe("null");
    expect(mount(DataPathViewer, { props: { data: "hi" } }).text()).toBe('"hi"');
  });
});
