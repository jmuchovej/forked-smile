import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import WithdrawFormModal from "../../../../modules/smile/runtime/components/withdraw/WithdrawFormModal.vue";

const { api } = vi.hoisted(() => ({
  api: {
    setWithdrawn: vi.fn(),
    saveData: vi.fn(),
  },
}));

mockNuxtImport("useAPI", () => () => api);

// The modal renders through a portal, so its content lives on the document body.
const inBody = <T extends Element>(selector: string) => document.body.querySelector<T>(selector);
const reasonBoxes = () =>
  Array.from(document.body.querySelectorAll<HTMLElement>("[role=checkbox]"));

describe("WithdrawFormModal", () => {
  let wrapper: Awaited<ReturnType<typeof mountSuspended>> | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it("records the chosen reason, forces a save and reports the withdrawal", async () => {
    wrapper = await mountSuspended(WithdrawFormModal, { props: { open: true } });
    await nextTick();

    // The reasons render in their fixed order; the second is "This task is too hard."
    const boxes = reasonBoxes();
    expect(boxes).toHaveLength(8);
    expect(document.body.textContent).toContain("This task is too hard.");
    boxes[1]!.click();
    await nextTick();
    inBody<HTMLButtonElement>("[data-smile=withdraw]")!.click();
    await nextTick();

    expect(api.setWithdrawn).toHaveBeenCalledTimes(1);
    const recorded = api.setWithdrawn.mock.calls[0]![0] as Record<string, unknown>;
    expect(recorded.reason_select).toEqual(["This task is too hard."]);
    expect(recorded).toHaveProperty("reason_comments", "");
    expect(recorded).toHaveProperty("email", "");
    expect(api.saveData).toHaveBeenCalledWith(true);
    expect(api.setWithdrawn.mock.invocationCallOrder[0]).toBeLessThan(
      api.saveData.mock.invocationCallOrder[0]!,
    );
    expect(wrapper.emitted("submitWithdraw")).toHaveLength(1);
  });

  it("prefills the contact email", async () => {
    wrapper = await mountSuspended(WithdrawFormModal, {
      props: { open: true, prefillEmail: "abc123@email.prolific.co" },
    });
    await nextTick();

    expect(inBody<HTMLInputElement>("[data-smile=email]")!.value).toBe("abc123@email.prolific.co");

    inBody<HTMLButtonElement>("[data-smile=withdraw]")!.click();
    await nextTick();
    const recorded = api.setWithdrawn.mock.calls[0]![0] as Record<string, unknown>;
    expect(recorded.email).toBe("abc123@email.prolific.co");
  });

  it("backs out without recording anything", async () => {
    wrapper = await mountSuspended(WithdrawFormModal, { props: { open: true } });
    await nextTick();

    inBody<HTMLButtonElement>("[data-smile=nevermind]")!.click();
    await nextTick();

    expect(api.setWithdrawn).not.toHaveBeenCalled();
    expect(api.saveData).not.toHaveBeenCalled();
    expect(wrapper.emitted("submitWithdraw")).toBeUndefined();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });
});
