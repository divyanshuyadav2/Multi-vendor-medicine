import { describe, expect, it } from "vitest";
import { translateTree } from "./domTranslate";

const page = (html: string) => {
  document.body.innerHTML = html;
  return document.body;
};

describe("translating the page in place", () => {
  it("translates texts and attributes, keeps the spaces, and leaves unknown texts alone", () => {
    const body = page(
      '<p id="a"> Role List </p><p id="b">Nobody wrote this</p><input id="i" placeholder="Search" /><button title="Edit">x</button>',
    );
    translateTree(body, "es");
    expect(body.querySelector("#a")!.textContent).toBe(" Lista de roles ");
    expect(body.querySelector("#b")!.textContent).toBe("Nobody wrote this");
    expect(body.querySelector("#i")!.getAttribute("placeholder")).toBe("Buscar");
    expect(body.querySelector("button")!.getAttribute("title")).toBe("Editar");
  });

  it("brings English back when the language is switched back", () => {
    const body = page('<p>Role List</p><input placeholder="Search" />');
    translateTree(body, "es");
    translateTree(body, "en");
    expect(body.querySelector("p")!.textContent).toBe("Role List");
    expect(body.querySelector("input")!.getAttribute("placeholder")).toBe("Search");
  });

  it("translates a text the page changes later, and still restores English", () => {
    const body = page("<p>Role List</p>");
    translateTree(body, "es");
    body.querySelector("p")!.firstChild!.nodeValue = "Product List"; // the screen draws new text
    translateTree(body, "es");
    expect(body.querySelector("p")!.textContent).toBe("Lista de medicamentos");
    translateTree(body, "en");
    expect(body.querySelector("p")!.textContent).toBe("Product List");
  });

  it("leaves what is marked translate=no, and what is typed in a field", () => {
    const body = page(
      '<p translate="no">Role List</p><div class="notranslate"><b>Role List</b></div><textarea>Role List</textarea>',
    );
    translateTree(body, "es");
    expect(body.textContent).toBe("Role ListRole ListRole List");
  });
});
