import { describe, expect, it } from "vitest";
import { findPath, connectionsFrom, hubOf } from "@/lib/route";
import { calcOptions, concessionFare, fareFor, priceLeg } from "@/lib/fare";
import { STATIONS, STATIONS_BY_LINE } from "@/data/stations";
import { INTERCHANGES } from "@/data/interchanges";
import { LINES } from "@/data/lines";

const RANGSIT = "red-dark.RN10";
const KTA = "red-dark.RN01";
const BANG_SUE_BLUE = "blue.BL11";
const SUTTHISAN = "blue.BL17";
const preset = [
  { from: RANGSIT, to: KTA },
  { from: BANG_SUE_BLUE, to: SUTTHISAN },
];

describe("data integrity", () => {
  it("has unique station ids and every interchange member exists", () => {
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    const ids = new Set(STATIONS.map((s) => s.id));
    for (const hub of INTERCHANGES) for (const id of hub.stationIds) expect(ids.has(id), id).toBe(true);
  });
  it("covers all 8 families with Thai and English names", () => {
    expect(new Set(LINES.map((l) => l.family)).size).toBe(8);
    for (const s of STATIONS) {
      expect(s.name.th.length).toBeGreaterThan(0);
      expect(s.name.en.length).toBeGreaterThan(0);
    }
    expect(Object.keys(STATIONS_BY_LINE).sort()).toEqual(LINES.map((l) => l.id).sort());
  });
});

describe("routing", () => {
  it("Blue loop: Itsaraphap → Charan 13 is 2 hops, not 30", () => {
    expect(findPath("blue.BL32", "blue.BL02")?.hops).toBe(2);
  });
  it("Blue: Bang Sue → Sutthisan is 6 hops", () => {
    expect(findPath(BANG_SUE_BLUE, SUTTHISAN)?.hops).toBe(6);
  });
  it("Blue tail joins the loop at Tha Phra", () => {
    expect(findPath("blue.BL34", "blue.BL02")?.hops).toBe(3); // Bang Wa→Bang Phai→Tha Phra→Charan 13
  });
  it("BTS Phaya Thai → Ratchadamri crosses Siam as one trip", () => {
    expect(findPath("green-sukhumvit.N2", "green-silom.S1")?.hops).toBe(3);
  });
  it("Red dark ↔ light share Krung Thep Aphiwat at no cost", () => {
    expect(findPath(RANGSIT, "red-light.RW02")?.hops).toBe(10);
  });
  it("refuses a path across families", () => {
    expect(findPath(RANGSIT, SUTTHISAN)).toBeNull();
  });
  it("lists each connecting family once (Bang Sue → Red, not Dark + Light)", () => {
    expect(connectionsFrom(BANG_SUE_BLUE).map((c) => c.family)).toEqual(["red"]);
  });
  it("offers Blue at Bang Sue after Red", () => {
    expect(connectionsFrom(KTA).map((c) => c.stationId)).toContain(BANG_SUE_BLUE);
    expect(hubOf(KTA)?.id).toBe("bang-sue");
  });
});

describe("fares", () => {
  it("Blue table: 6 hops = 29, 12+ hops = 44", () => {
    expect(fareFor("blue", 6)).toBe(29);
    expect(fareFor("blue", 30)).toBe(44);
  });
  it("Red range: 1 hop = 12, full line = 42", () => {
    expect(fareFor("red", 1)).toBe(12);
    expect(priceLeg(preset[0])?.fare).toBe(42);
  });
  it("ARL steps 15 → 45", () => {
    expect(fareFor("arl", 1)).toBe(15);
    expect(fareFor("arl", 7)).toBe(45);
  });
});

describe("three-way comparison (preset Rangsit → Sutthisan)", () => {
  const base = { legs: preset, gaps: [10], passenger: "adult" as const, trips: 1 as const };
  const get = (o: ReturnType<typeof calcOptions>, id: string) => o!.find((x) => x.id === id)!;

  it("regular = 42 + 29", () => expect(get(calcOptions(base), "regular").total).toBe(71));
  it("day cap trims Red to 40, Blue stays 29", () =>
    expect(get(calcOptions(base), "day40").total).toBe(69));
  it("joint: 42 + 29 − 17 entry = 54 → capped at 45", () =>
    expect(get(calcOptions(base), "joint45").total).toBe(45));
  it("a transfer slower than the window splits the journey", () => {
    const o = calcOptions({ ...base, gaps: [45] });
    expect(get(o, "joint45").journeys).toBe(2);
    expect(get(o, "joint45").total).toBe(42 + 29); // two separate journeys, neither reaches the cap
  });
  it("student: Red and Blue are 10% off; day cap is 30 on Red/Purple only", () => {
    const o = calcOptions({ ...base, passenger: "student" });
    expect(get(o, "regular").total).toBe(38 + 26);
    expect(get(o, "day40").total).toBe(30 + 26);
    expect(get(o, "regular").perLeg[0].unit.discounted).toBe(true);
    expect(get(o, "regular").perLeg[1].unit.discounted).toBe(true);
  });
  it("senior: Blue half price rounded up, Red half rounded half down", () => {
    const o = calcOptions({ ...base, passenger: "senior" });
    expect(get(o, "regular").total).toBe(21 + 15);
  });
  it("round trip doubles; day cap applies once per day", () => {
    const o = calcOptions({ ...base, trips: 2 });
    expect(get(o, "regular").total).toBe(142);
    expect(get(o, "day40").total).toBe(40 + 58);
    expect(get(o, "joint45").total).toBe(90);
  });
  it("joint fare never exceeds the normal fare for a short trip", () => {
    const short = calcOptions({
      legs: [{ from: "red-dark.RN02", to: KTA }],
      gaps: [],
      passenger: "adult",
      trips: 1,
    });
    expect(get(short, "joint45").total).toBeLessThanOrEqual(get(short, "regular").total);
  });
  it("three legs: Rangsit → Bang Sue → Chatuchak Park → Mo Chit area", () => {
    const o = calcOptions({
      legs: [
        { from: RANGSIT, to: KTA },
        { from: BANG_SUE_BLUE, to: "blue.BL13" },
        { from: "green-sukhumvit.N8", to: "green-sukhumvit.N5" },
      ],
      gaps: [10, 10],
      passenger: "adult",
      trips: 1,
    });
    expect(o).not.toBeNull();
    expect(get(o, "joint45").total).toBeLessThanOrEqual(45);
  });
});

describe("map layout", () => {
  it("places every station and keeps neighbours apart", async () => {
    const { LAYOUT } = await import("@/lib/layout");
    expect(LAYOUT.pos.size).toBe(STATIONS.length);
    for (const stations of Object.values(STATIONS_BY_LINE)) {
      for (let i = 0; i + 1 < stations.length; i++) {
        const a = LAYOUT.pos.get(stations[i].id)!;
        const b = LAYOUT.pos.get(stations[i + 1].id)!;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${stations[i].id}→${stations[i + 1].id}`).toBeGreaterThan(15);
      }
    }
  });
});

describe("BTS Green zones", () => {
  it("extension-only trip uses the extension table", () => {
    // Ha Yaek Lat Phrao (ext) → Phahon Yothin 24 → Ratchayothin: 2 hops = 19
    expect(priceLeg({ from: "green-sukhumvit.N9", to: "green-sukhumvit.N11" })?.fare).toBe(19);
  });
  it("core trip uses the core range", () => {
    // Siam → Asok: 4 hops, core
    const u = priceLeg({ from: "green-sukhumvit.CEN", to: "green-sukhumvit.E4" });
    expect(u?.fare).toBeGreaterThanOrEqual(17);
    expect(u?.fare).toBeLessThanOrEqual(47);
  });
  it("crossing zones sums but never exceeds 65", () => {
    const u = priceLeg({ from: "green-sukhumvit.N24", to: "green-sukhumvit.E23" });
    expect(u?.fare).toBe(65);
  });
});

describe("concessions", () => {
  const nearest = (family: "blue" | "purple", adult: number[], student: number[]) =>
    adult.forEach((a, i) => expect(concessionFare(family, a, "student").fare, `${family} ${a}`).toBe(student[i]));

  it("student 10% reproduces the old Blue student table", () => {
    nearest("blue", [16, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40, 42, 45], [14, 15, 18, 20, 23, 24, 27, 29, 32, 33, 36, 38, 41]);
  });
  it("student 10% reproduces the old Purple student table", () => {
    nearest("purple", [14, 17, 20, 21, 25, 27, 30, 32, 35, 36, 38], [13, 15, 18, 19, 23, 24, 27, 29, 32, 32, 34]);
  });
  it("senior 50% rounded up reproduces the old Purple senior table", () => {
    const adult = [14, 17, 20, 21, 25, 27, 30, 32, 35, 36, 38];
    const senior = [7, 9, 10, 11, 13, 14, 15, 16, 18, 18, 19];
    adult.forEach((a, i) => expect(concessionFare("purple", a, "senior").fare).toBe(senior[i]));
  });
  it("BTS Green has senior but no student concession", () => {
    expect(concessionFare("green", 45, "senior")).toEqual({ fare: 23, applied: true });
    expect(concessionFare("green", 45, "student")).toEqual({ fare: 45, applied: false });
  });
  it("lines without data keep the adult fare and say so", () => {
    for (const f of ["arl", "pink", "yellow", "gold"] as const)
      for (const who of ["student", "senior"] as const)
        expect(concessionFare(f, 30, who)).toEqual({ fare: 30, applied: false });
  });
  it("joint ticket entry fee waiver uses the reduced fare for seniors", () => {
    const o = calcOptions({
      legs: [{ from: "blue.BL11", to: "blue.BL17" }, { from: "green-sukhumvit.N8", to: "green-sukhumvit.N5" }],
      gaps: [10],
      passenger: "senior",
      trips: 1,
    })!;
    expect(o[2].total).toBeLessThanOrEqual(o[0].total);
  });
});

describe("SRT Red", () => {
  it("matches the SRTET figures: Rangsit 42/38/21, Taling Chan 35/31/17", () => {
    expect(concessionFare("red", 42, "student").fare).toBe(38);
    expect(concessionFare("red", 42, "senior").fare).toBe(21);
    expect(concessionFare("red", 35, "student").fare).toBe(31);
    expect(concessionFare("red", 35, "senior").fare).toBe(17);
  });
  it("Light Red: Krung Thep Aphiwat to Taling Chan is 35 adult", () => {
    const u = priceLeg({ from: "red-light.RW01", to: "red-light.RW06" }, "adult")!;
    expect(u.fare).toBe(35);
  });
  it("Dark Red: Rangsit to Krung Thep Aphiwat is 42 adult", () => {
    expect(priceLeg({ from: "red-dark.RN10", to: "red-dark.RN01" }, "adult")!.fare).toBe(42);
  });
});

describe("joint ticket time rules", () => {
  const legs = [
    { from: "blue.BL11", to: "blue.BL17" },
    { from: "green-sukhumvit.N8", to: "green-sukhumvit.N5" },
  ];
  const j = (gaps: number[]) =>
    calcOptions({ legs, gaps, passenger: "adult", trips: 1 })!.find((o) => o.id === "joint45")!;

  it("tap-in exactly at 30 minutes stays one journey; 31 splits", () => {
    expect(j([30]).journeys).toBe(1);
    expect(j([31]).journeys).toBe(2);
    expect(j([31]).groups![1].splitBy).toBe("window");
  });
  it("a journey past 3 hours splits even when each change is within 30 minutes", () => {
    const long = [
      { from: "blue.BL11", to: "blue.BL17" },
      { from: "blue.BL17", to: "blue.BL11" },
    ];
    // two 6-hop rides (15 min each) never reach 180, so force it with many legs
    const many = Array.from({ length: 14 }, (_, i) => long[i % 2]);
    const o = calcOptions({ legs: many, gaps: Array(13).fill(30), passenger: "adult", trips: 1 })!.find((x) => x.id === "joint45")!;
    expect(o.journeys).toBeGreaterThan(1);
    expect(o.groups!.every((g) => g.minutes <= 180)).toBe(true);
    expect(o.groups!.some((g) => g.splitBy === "duration")).toBe(true);
  });
  it("fare is still capped at 45 per journey", () => {
    for (const g of j([10]).groups!) expect(g.fare).toBeLessThanOrEqual(45);
  });
});

describe("share links", () => {
  const trip = { legs: preset, gaps: [25], passenger: "student" as const, trips: 2 as const, days: 20, lang: "en" as const };

  it("round-trips a trip through the query string", async () => {
    const { encodeTrip, decodeTrip } = await import("@/lib/share");
    expect(decodeTrip(encodeTrip(trip))).toEqual(trip);
  });
  it("omits defaults so a plain trip stays short", async () => {
    const { encodeTrip } = await import("@/lib/share");
    expect(encodeTrip({ legs: [preset[0]] })).toBe(`r=${RANGSIT}~${KTA}`);
  });
  it("cuts the trip at the first bad leg and ignores bad values", async () => {
    const { decodeTrip } = await import("@/lib/share");
    const d = decodeTrip(`r=${RANGSIT}~${KTA},nope~${SUTTHISAN},${BANG_SUE_BLUE}~${SUTTHISAN}&g=999&p=admin&n=9&d=0&l=fr`);
    expect(d.legs).toEqual([preset[0]]);
    expect(d).toMatchObject({ gaps: [], passenger: "adult", trips: 1, days: 22, lang: "th" });
  });
  it("falls back to the default gap for a bad gap value", async () => {
    const { decodeTrip } = await import("@/lib/share");
    expect(decodeTrip(`r=${RANGSIT}~${KTA},${BANG_SUE_BLUE}~${SUTTHISAN}&g=-5`).gaps).toEqual([10]);
    expect(decodeTrip(`r=${RANGSIT}~${KTA},${BANG_SUE_BLUE}~${SUTTHISAN}&g=500`).gaps).toEqual([10]);
  });
  it("reverses a multi-leg trip end to end", async () => {
    const { reverseTrip } = await import("@/lib/share");
    const r = reverseTrip(preset, [25]);
    expect(r.legs).toEqual([
      { from: SUTTHISAN, to: BANG_SUE_BLUE },
      { from: KTA, to: RANGSIT },
    ]);
    expect(r.gaps).toEqual([25]);
    expect(reverseTrip(r.legs, r.gaps).legs).toEqual(preset);
  });
  it("prices the way back for the reversed trip", async () => {
    const { reverseTrip } = await import("@/lib/share");
    const r = reverseTrip(preset, [10]);
    const fwd = calcOptions({ legs: preset, gaps: [10], passenger: "adult", trips: 1 })!;
    const back = calcOptions({ legs: r.legs, gaps: r.gaps, passenger: "adult", trips: 1 })!;
    expect(back.map((o) => o.total)).toEqual(fwd.map((o) => o.total));
  });
});

describe("favourites", () => {
  const store = new Map<string, string>();
  const fake = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  const withStorage = async <T>(fn: () => Promise<T> | T) => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = fake;
    try {
      return await fn();
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  };

  it("saves and loads, capped at the maximum", async () => {
    const f = await import("@/lib/favorites");
    await withStorage(() => {
      const many = Array.from({ length: f.MAX_FAVORITES + 3 }, (_, i) => `r=${RANGSIT}~${KTA}&d=${i + 1}`);
      f.saveFavorites(many);
      expect(f.loadFavorites()).toEqual(many.slice(0, f.MAX_FAVORITES));
    });
  });
  it("survives corrupt or missing storage", async () => {
    const f = await import("@/lib/favorites");
    expect(f.loadFavorites()).toEqual([]); // no localStorage at all
    await withStorage(() => {
      store.set("kharot.favorites.v1", "{not json");
      expect(f.loadFavorites()).toEqual([]);
      store.set("kharot.favorites.v1", JSON.stringify({ a: 1 }));
      expect(f.loadFavorites()).toEqual([]);
      store.set("kharot.favorites.v1", JSON.stringify(["x", 5, null]));
      expect(f.loadFavorites()).toEqual(["x"]);
    });
  });
  it("gives the same key for the same trip and labels it in both languages", async () => {
    const f = await import("@/lib/favorites");
    const a = f.favoriteKey({ legs: preset, gaps: [10], passenger: "adult", trips: 1 });
    expect(a).toBe(f.favoriteKey({ legs: preset, gaps: [10], passenger: "adult", trips: 1 }));
    expect(a).not.toBe(f.favoriteKey({ legs: preset, gaps: [10], passenger: "adult", trips: 2 }));
    expect(f.favoriteLabel(a, "en")!.label).toMatch(/Rangsit.*Sutthisan/);
    expect(f.favoriteLabel(a, "th")!.label).toContain("รังสิต");
  });
  it("hides a favourite whose stations no longer exist", async () => {
    const f = await import("@/lib/favorites");
    expect(f.favoriteLabel("r=gone.X1~gone.X2", "en")).toBeNull();
  });
});
