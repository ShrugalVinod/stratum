let ok: boolean | null = null;

/** Can this browser draw 3D graphics? Asked once; the test context is given back straight away. */
export function hasWebGL2(): boolean {
  if (ok == null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      ok = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** Shown in place of a map or 3D view when the browser can't draw it: what is missing, and where the same facts are in text. */
export function NoWebGL({ what }: { what: string }) {
  return (
    <div class="no-gl" role="status">
      <p class="label red">{what} can't be drawn here</p>
      <p>
        This browser has 3D graphics (WebGL) switched off. Everything else on the site works. To see it, use an up-to-date browser or turn on
        “hardware acceleration” in its settings.
      </p>
      <p>
        The same story without graphics: <a href="/results">Results</a> · <a href="/examples">Two real flights</a> · <a href="/report">Report card</a>
      </p>
    </div>
  );
}
