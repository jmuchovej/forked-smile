import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import QRCodeButton from "../../../../../modules/smile/runtime/dev/presentation/QRCodeButton.vue";
import { setTestRuntimeConfig } from "../../../setup/nuxt-app.js";

// The encoder is the real one; the test reads the content back from the
// instance it built and checks the rendered SVG is what the page shows.
const { built } = vi.hoisted(() => ({ built: [] as string[] }));

vi.mock("qrcode-svg", async (importOriginal) => {
  const actual = await importOriginal<{ default: new (options: { content: string }) => object }>();
  class Recording extends actual.default {
    constructor(options: { content: string }) {
      super(options);
      built.push(options.content);
    }
  }
  return { default: Recording };
});

const mountButton = () =>
  mount(QRCodeButton, {
    global: {
      stubs: {
        UButton: { template: "<button><slot /></button>" },
        UPopover: { template: "<div><slot /><slot name='content' /></div>" },
        FAIcon: true,
      },
    },
  });

describe("QRCodeButton", () => {
  const createObjectURL = vi.fn(() => "blob:qr");
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    built.length = 0;
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    setTestRuntimeConfig({ app: { baseURL: "/study/" }, public: { smile: {} } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setTestRuntimeConfig();
  });

  it("encodes the site's root under the served origin and offers the SVG for download", async () => {
    const wrapper = mountButton();
    await nextTick();

    expect(built).toEqual([`${window.location.origin}/study/`]);

    const code = wrapper.find("[data-smile=qr-code] svg");
    expect(code.exists()).toBe(true);
    expect(code.attributes("width")).toBe("256");

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const download = wrapper.find("[data-smile=qr-download]");
    expect(download.attributes("href")).toBe("blob:qr");
    expect(download.attributes("download")).toBe("qr.svg");

    wrapper.unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:qr");
  });
});
