// Luck Depot's NotebookPencil.Trace, rendered once as scalable CSS masks.
// The two edges of each stroke follow the pressure of the pencil.
(() => {
  function pencil(seed, weight, vertical = false) {
    const length = 420;
    const size = vertical ? "20 430" : "430 20";
    const { sin, cos, PI } = Math;

    function trace(from, to, offset, width, opacity) {
      const steps = Math.ceil(length * (to - from) / 4);
      const top = [], bottom = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = from + (to - from) * t;
        const x = length * u;
        // Stable fine grain in place of Unity's Perlin noise.
        const grain = .32 * sin(x * .37 + seed + offset) + .18 * sin(x * .67 - seed);
        const y = 10 + offset + .95 * sin(x * .031 + seed) + .44 * sin(x * .089 - seed)
          + 2.2 * sin(7 * u + seed) + .82 * sin(x * .051 + seed)
          + 2.1 * grain - offset * cos(t * 5 + seed) * .8;
        const pressure = (.4 + .6 * sin(PI * t)) * (1 + .17 * sin(x * .16))
          * (.98 + .35 * sin(19 * t + seed) + .48 * grain);
        const half = width * pressure / 2;
        top.push(`${x.toFixed(1)},${(y - half).toFixed(1)}`);
        bottom.push(`${x.toFixed(1)},${(y + half).toFixed(1)}`);
      }
      return `<polygon opacity="${opacity}" points="${top.concat(bottom.reverse()).join(" ")}"/>`;
    }

    const strokes = trace(0, 1, 0, weight, 1)
      + trace(.07 + .05 * sin(seed), .72 + .17 * cos(seed), -3.2, weight * .66, .68)
      + trace(.81, 1.018, 2.2, weight * .56, .68);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size}" preserveAspectRatio="none">
      <g transform="${vertical ? "translate(20) rotate(90)" : ""}">${strokes}</g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  const style = document.documentElement.style;
  style.setProperty("--pencil-rule", pencil(1.3, 2.5));
  style.setProperty("--pencil-underline", pencil(3.8, 3.2));
  style.setProperty("--pencil-edge", pencil(2.4, 2.5, true));
})();
