import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import TreeNode from "../../../../../modules/smile/runtime/dev/developer/TreeNode.vue";
import type { VisualizedStep } from "../../../../../modules/smile/runtime/stepper/Stepper";

const leaf = (path: string, isFirstLeaf = false): VisualizedStep => ({
  data: {},
  path,
  index: 0,
  isLeaf: true,
  isFirstLeaf,
  rows: [],
});

const tree: VisualizedStep = {
  data: {},
  path: "trials",
  index: 0,
  isLeaf: false,
  isFirstLeaf: false,
  rows: [leaf("trials/a", true), leaf("trials/b")],
};

// The icon layer is Nuxt's; the unit test only needs to see the icon names.
const mountTree = (selected: string) =>
  mount(TreeNode, {
    props: { state: tree, index: 0, total: 1, isNodeSelected: (path: string) => path === selected },
    global: { stubs: { UIcon: { props: ["name"], template: "<i :data-icon='name' />" } } },
  });

describe("TreeNode", () => {
  it("draws the branches, marks the first leaf and highlights the selected row", () => {
    const wrapper = mountTree("trials/b");

    const rows = wrapper.findAll("[data-smile=tree-node]");
    expect(rows).toHaveLength(3);
    expect(rows[0]!.text()).toContain("┌─ trials");
    expect(rows[1]!.text()).toContain("├─ trials/a");
    expect(rows[2]!.text()).toContain("└─ trials/b");

    expect(rows[1]!.find("[data-smile=first-leaf]").attributes("data-icon")).toBe("i-lucide-flag");
    expect(rows[2]!.find("[data-smile=leaf]").attributes("data-icon")).toBe("i-lucide-leaf");

    expect(rows[2]!.classes()).toContain("node-selected");
    expect(rows[1]!.classes()).not.toContain("node-selected");
  });

  it("reports the clicked node's path", async () => {
    const wrapper = mountTree("");

    await wrapper.findAll("[data-smile=tree-node]")[1]!.trigger("click");

    expect(wrapper.emitted("node-click")?.at(-1)).toEqual(["trials/a"]);
  });
});
