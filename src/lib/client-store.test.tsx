import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import {
  useIsClient,
  useLocalStorageItem,
  useLocationSearch,
  useMediaQuery
} from "@/lib/client-store";
import { usePreferredVoice, useSmartSubmit } from "@/lib/voice-preferences";
import { I18nProvider, useI18n } from "@/lib/i18n/I18nProvider";

// These render on the server, where there is no window. That is exactly the
// render a client also performs during hydration, so these pin the contract
// that keeps server and first-client HTML identical.
describe("browser-only hooks render a stable server snapshot", () => {
  it("useLocalStorageItem returns the server value, not storage", () => {
    function C() {
      return <span>{String(useLocalStorageItem("k", "server-default"))}</span>;
    }
    expect(renderToString(<C />)).toContain("server-default");
  });

  it("useLocationSearch is empty, useMediaQuery uses its server value, useIsClient is false", () => {
    function C() {
      return (
        <span>
          {JSON.stringify([useLocationSearch(), useMediaQuery("(display-mode: standalone)"), useMediaQuery("(x)", true), useIsClient()])}
        </span>
      );
    }
    expect(renderToString(<C />)).toContain(JSON.stringify(["", false, true, false]).replace(/"/g, "&quot;"));
  });

  it("the voice preference is null and smart submit is off on the server", () => {
    function C() {
      const [smart] = useSmartSubmit();
      return <span>{JSON.stringify([usePreferredVoice("ar"), smart])}</span>;
    }
    expect(renderToString(<C />)).toContain("[null,false]");
  });

  it("the locale renders as English left-to-right on the server", () => {
    function C() {
      const { locale, dir } = useI18n();
      return <span>{`${locale}-${dir}`}</span>;
    }
    expect(renderToString(<I18nProvider><C /></I18nProvider>)).toContain("en-ltr");
  });
});
