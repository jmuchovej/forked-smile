import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import InformedConsentModal from "../../../../modules/smile/runtime/components/simple_consent/InformedConsentModal.vue";

// The modal renders through a portal, so its content lives on the document
// body rather than under the wrapper.
const inBody = (selector: string) => document.body.querySelector(selector);

const ConsentTextStub = defineComponent({
  name: "InformedConsentText",
  render: () => h("p", { "data-smile": "study-consent" }, "You agree to take part."),
});

describe("InformedConsentModal", () => {
  let wrapper: Awaited<ReturnType<typeof mountSuspended>> | undefined;

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it("renders the study's InformedConsentText component", async () => {
    wrapper = await mountSuspended(InformedConsentModal, {
      props: { open: true },
      global: { components: { InformedConsentText: ConsentTextStub } },
    });
    await nextTick();

    expect(inBody("[data-smile=study-consent]")?.textContent).toBe("You agree to take part.");
    expect(inBody("[data-smile=consent-missing]")).toBeNull();
  });

  it("shows the error notice when the study provides no consent text", async () => {
    wrapper = await mountSuspended(InformedConsentModal, { props: { open: true } });
    await nextTick();

    expect(inBody("[data-smile=consent-missing]")?.textContent).toContain(
      "contact the study administrator",
    );
  });

  it("closes without side effects", async () => {
    wrapper = await mountSuspended(InformedConsentModal, { props: { open: true } });
    await nextTick();

    (inBody("[data-smile=consent-close]") as HTMLButtonElement).click();
    await nextTick();

    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });
});
