/** Layered hills drawn from a palette, so the demo ships no third-party images. */
export function hills(sky: string[], sun: string, ridges: string[], seed = 1): string {
  const W = 1600, H = 1000;
  const paths = ridges.map((c, i) => {
    const base = 430 + (i * 520) / ridges.length, amp = 95 - i * 6;
    const y = (x: number) => base + Math.sin(x / 210 + seed * 1.7 + i * 2.1) * amp * 0.6 + Math.sin(x / 90 + seed + i * 4.3) * amp * 0.16 + Math.sin(x / 480 + i) * amp * 0.7;
    let d = `M0 ${H}L0 ${y(0).toFixed(0)}`;
    for (let x = 20; x <= W; x += 20) d += `L${x} ${y(x).toFixed(1)}`;
    return `<linearGradient id="r${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${ridges[Math.min(i + 1, ridges.length - 1)]}"/></linearGradient><path d="${d}L${W} ${H}Z" fill="url(#r${i})"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${(i / (sky.length - 1)) * 0.7}" stop-color="${c}"/>`).join('')}</linearGradient><radialGradient id="g"><stop offset="0" stop-color="${sun}"/><stop offset=".22" stop-color="${sun}"/><stop offset=".24" stop-color="${sun}" stop-opacity=".45"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/><circle cx="${900 + seed * 90}" cy="330" r="330" fill="url(#g)"/>${paths.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / cover`;
}
export const walls = {
  sunset: hills(['#3b2a72', '#c2517c', '#ff9d6c', '#ffd9a0'], '#fff1c9', ['#e2725b', '#b8456a', '#7a2f6b', '#46245c', '#23173f'], 1),
  ocean: hills(['#7fd0ff', '#bfe8ff', '#f4fbff'], '#ffffff', ['#7cc4e8', '#3f9bd6', '#1f73bd', '#134f96', '#0b2f66'], 2),
  meadow: hills(['#6db7f2', '#cfeaff', '#fff7df'], '#fffbe6', ['#a9cfa0', '#79b56a', '#4a9450', '#2b6f43', '#174a34'], 4),
  night: hills(['#070b1f', '#1b2050', '#4a3f8c'], '#e6e4ff', ['#39367a', '#292a63', '#1b1f4b', '#111534', '#090c20'], 3),
  bloom: hills(['#ff7eb3', '#ffb3a7', '#ffe9c7'], '#fff6e0', ['#ff8f70', '#f0588a', '#a83fc4', '#5b3bd1', '#2b2a9c'], 5),
};
