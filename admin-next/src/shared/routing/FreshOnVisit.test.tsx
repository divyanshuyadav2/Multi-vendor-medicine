import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FreshOnVisit } from "./FreshOnVisit";

const router = vi.hoisted(() => ({ bfcacheId: "visit-1" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function Draft() {
  const [text, setText] = useState("");
  return <input aria-label="name" value={text} onChange={(e) => setText(e.target.value)} />;
}

describe("FreshOnVisit", () => {
  it("keeps what was typed on the same visit and starts empty on a fresh one", () => {
    const { rerender } = render(
      <FreshOnVisit>
        <Draft />
      </FreshOnVisit>,
    );
    fireEvent.change(screen.getByLabelText("name"), { target: { value: "half filled" } });

    rerender(
      <FreshOnVisit>
        <Draft />
      </FreshOnVisit>,
    ); // Back / Forward: same id
    expect(screen.getByLabelText("name")).toHaveValue("half filled");

    router.bfcacheId = "visit-2"; // a link or a redirect after saving
    rerender(
      <FreshOnVisit>
        <Draft />
      </FreshOnVisit>,
    );
    expect(screen.getByLabelText("name")).toHaveValue("");
  });
});
