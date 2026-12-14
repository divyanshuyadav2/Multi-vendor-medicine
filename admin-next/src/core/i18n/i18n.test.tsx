import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider, useLanguage, useT } from "./I18nProvider";
import { LANGUAGE_COOKIE, parseLanguage } from "./languages";
import { translate } from "./translate";

describe("translate", () => {
  it("uses the Spanish text, and keeps English when there is none", () => {
    expect(translate("es", "Role List")).toBe("Lista de roles");
    expect(translate("es", "A text nobody translated")).toBe("A text nobody translated");
    expect(translate("en", "Role List")).toBe("Role List");
  });

  it("puts values into {name} markers", () => {
    expect(
      translate("es", "Showing {from} to {to} of {total} entries", { from: 1, to: 10, total: 42 }),
    ).toBe("Mostrando 1 a 10 de 42 registros");
  });

  it("knows only the languages it has", () => {
    expect(parseLanguage("es")).toBe("es");
    expect(parseLanguage("fr")).toBe("en");
    expect(parseLanguage(undefined)).toBe("en");
  });
});

function Range() {
  const t = useT();
  return <p>{t("Showing {from} to {to} of {total} entries", { from: 1, to: 10, total: 42 })}</p>;
}

function Switch() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("es")}>go</button>;
}

describe("the language switch", () => {
  it("changes the text on screen at once and remembers the choice in a cookie", async () => {
    render(
      <I18nProvider initial="en">
        <Switch />
        <Range />
      </I18nProvider>,
    );
    expect(screen.getByText("Showing 1 to 10 of 42 entries")).toBeInTheDocument();
    await userEvent.click(screen.getByText("go"));
    expect(screen.getByText("Mostrando 1 a 10 de 42 registros")).toBeInTheDocument();
    expect(document.cookie).toContain(`${LANGUAGE_COOKIE}=es`);
    expect(document.documentElement.lang).toBe("es");
  });
});
