// My numbers' fireworks (W549, Nic's words in W549): a short canvas burst over the page, no library. Loaded with a
// dynamic import only when there is a new paid sale to celebrate, so a visit with nothing to celebrate never fetches it.
// Never called under prefers-reduced-motion (the page shows a still burst instead). Resolves when the show ends.
const COLORS = ['#C84B31', '#E8A33D', '#2F6B3A', '#3A6EA5', '#F2C14E', '#ffffff'];

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string };

export function fireworks(canvas: HTMLCanvasElement, ms = 2600): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  const parts: P[] = [];
  const burst = (x: number, y: number) => {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    const n = 70;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const s = 2 + Math.random() * 3.4;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 50 + Math.random() * 30, c: Math.random() < 0.25 ? '#ffffff' : c });
    }
  };
  const start = performance.now();
  let next = 0, shots = 0;
  return new Promise((done) => {
    const frame = (t: number) => {
      const el = t - start;
      if (el >= next && el < ms - 900) {
        burst(w * (0.2 + Math.random() * 0.6), h * (0.15 + Math.random() * 0.35));
        shots++; next = el + (shots < 3 ? 260 : 420);
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++; p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.vy *= 0.985;
        if (p.life > p.max) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - p.life / p.max;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (el < ms || parts.length) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, w, h); done(); }
    };
    requestAnimationFrame(frame);
  });
}
