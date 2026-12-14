import { fileToBase64 } from "./fileToBase64";

describe("fileToBase64", () => {
  it("returns only the base64 text, without the data URL prefix", async () => {
    const file = new File(["hello"], "a.png", { type: "image/png" });
    expect(await fileToBase64(file)).toBe("aGVsbG8=");
  });
});
