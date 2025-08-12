import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import InformedConsentModal from "../../../../modules/smile/runtime/components/simple_consent/InformedConsentModal.vue";

// The modal renders through a portal, so its content lives on the document
// body rather than under the wrapper. The demo app registers the study's
// InformedConsentText component, which is what the dialog shows; the notice
// for a study without one only appears in an app that has none.
const inBody = (selector: string) => document.body.querySelector(selector);

describe("InformedConsentModal", () => {
  let wrapper: Awaited<ReturnType<typeof mountSuspended>> | undefined;

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it("renders the study's InformedConsentText component", async () => {
    wrapper = await mountSuspended(InformedConsentModal, { props: { open: true } });
    await nextTick();

    expect(inBody("[data-smile=consent-text]")?.textContent).toContain(
      "Informed Consent Statement",
    );
    expect(inBody("[data-smile=consent-missing]")).toBeNull();
  });

  it("closes without side effects", async () => {
    wrapper = await mountSuspended(InformedConsentModal, { props: { open: true } });
    await nextTick();

    (inBody("[data-smile=consent-close]") as HTMLButtonElement).click();
    await nextTick();

    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });
});
