import { describe, expect, it } from "vitest";
import { lineHighlight } from "@/lib/tripMarks";

describe("lineHighlight", () => {
  it("keeps all lines un-faded when nothing is selected", () => {
    expect(lineHighlight([{}])).toEqual({ lit: [], link: [] });
  });

  it("highlights the chosen line immediately without highlighting transfer lines before destination is picked", () => {
    expect(lineHighlight([{ from: "blue.BL13" }])).toEqual({
      lit: ["blue"],
      link: [],
    });
  });

  it("highlights only the trip line when the destination has no transfer", () => {
    expect(lineHighlight([{ from: "blue.BL13", to: "blue.BL18" }])).toEqual({
      lit: ["blue"],
      link: [],
    });
  });

  it("highlights transfer lines only from the destination station", () => {
    expect(lineHighlight([{ from: "blue.BL18", to: "blue.BL13" }])).toEqual({
      lit: ["blue"],
      link: ["green-sukhumvit", "green-silom"],
    });
  });

  it("handles multi-leg trips and avoids duplicating already-lit lines in link", () => {
    expect(
      lineHighlight([
        { from: "blue.BL18", to: "blue.BL13" },
        { from: "green-sukhumvit.N8" },
      ]),
    ).toEqual({
      lit: ["blue", "green-sukhumvit", "green-silom"],
      link: [],
    });

    expect(
      lineHighlight([
        { from: "blue.BL18", to: "blue.BL13" },
        { from: "green-sukhumvit.N8", to: "green-sukhumvit.N2" },
      ]),
    ).toEqual({
      lit: ["blue", "green-sukhumvit", "green-silom"],
      link: ["arl"],
    });

    expect(
      lineHighlight([
        { from: "blue.BL18", to: "blue.BL13" },
        { from: "green-sukhumvit.N8", to: "green-sukhumvit.E4" },
      ]),
    ).toEqual({
      lit: ["blue", "green-sukhumvit", "green-silom"],
      link: [],
    });
  });
});
