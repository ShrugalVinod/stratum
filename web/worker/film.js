// The film as one seekable video. Workers static assets are limited to 25 MB a file, so each
// version is stored as 2 MB parts (public/film/<name>.<nnn>) and joined here, answering byte ranges.
import { FILM } from "./film-manifest.js";

export const PART = 2_000_000;
const MAX_PARTS = 24; // per answer (the player asks again for the rest)

/** "bytes=a-b" → [start, end] inside a file of `size` bytes; null = no range, undefined = not satisfiable */
export function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? undefined : [start, end];
}

/** the answer for one request; `getPart(name, n)` gives the bytes of part n as a Uint8Array */
export function film(name, req, getPart) {
  const size = FILM[name];
  if (!size) return new Response("not found", { status: 404 });
  const headers = { "content-type": "video/mp4", "accept-ranges": "bytes", "cache-control": "public, max-age=31536000, immutable" };
  const range = parseRange(req.headers.get("range"), size);
  if (range === undefined) return new Response(null, { status: 416, headers: { ...headers, "content-range": `bytes */${size}` } });
  const start = range ? range[0] : 0;
  const end = range ? Math.min(range[1], (Math.floor(start / PART) + MAX_PARTS) * PART - 1) : size - 1;
  headers["content-length"] = String(end - start + 1);
  if (range) headers["content-range"] = `bytes ${start}-${end}/${size}`;
  if (req.method === "HEAD") return new Response(null, { status: range ? 206 : 200, headers });
  let pos = start;
  const body = new ReadableStream({
    async pull(c) {
      try {
        const n = Math.floor(pos / PART);
        const bytes = await getPart(name, n);
        const cut = bytes.subarray(pos - n * PART, Math.min(bytes.length, end + 1 - n * PART));
        pos += cut.length;
        if (cut.length) c.enqueue(cut);
        if (pos > end || !cut.length) c.close();
      } catch (e) {
        c.error(e);
      }
    },
  });
  return new Response(body, { status: range ? 206 : 200, headers });
}

export const partName = (name, n) => `${name}.${String(n).padStart(3, "0")}`;
