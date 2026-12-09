import { describe, expect, it } from "vitest";
import { PART, film, parseRange, partName } from "../worker/film.js";
import { FILM } from "../worker/film-manifest.js";

FILM["test-film"] = 5_000_123; // a made-up film, so the joining logic is tested without a real file
const size = FILM["test-film"];
const part = async (_: string, n: number) => new Uint8Array(Math.min(PART, size - n * PART)).fill(n);
const ask = (range?: string) => film("test-film", new Request("http://x/", range ? { headers: { range } } : {}), part);

describe("the film, joined from parts", () => {
  it("reads byte ranges", () => {
    expect(parseRange("bytes=0-1", 10)).toEqual([0, 1]);
    expect(parseRange("bytes=4-", 10)).toEqual([4, 9]);
    expect(parseRange("bytes=-3", 10)).toEqual([7, 9]);
    expect(parseRange(null, 10)).toBeNull();
    expect(parseRange("bytes=12-", 10)).toBeUndefined();
  });
  it("answers a range that crosses two parts", async () => {
    const r = ask(`bytes=${PART - 2}-${PART + 1}`);
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe(`bytes ${PART - 2}-${PART + 1}/${size}`);
    expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([0, 0, 1, 1]);
  });
  it("caps an open range and refuses one past the end", () => {
    expect(Number(ask("bytes=0-").headers.get("content-length"))).toBeLessThanOrEqual(24 * PART);
    expect(ask(`bytes=${size}-`).status).toBe(416);
    expect(film("nope", new Request("http://x/"), part).status).toBe(404);
  });
  it("names parts", () => expect(partName("a", 7)).toBe("a.007"));
});
