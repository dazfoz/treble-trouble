import { settings } from '../store/store';
interface Bit { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number }
let cv: HTMLCanvasElement | null = null, bits: Bit[] = [], raf = 0, last = 0;
export const setCanvas = (c: HTMLCanvasElement | null) => { cv = c; if (!c) { cancelAnimationFrame(raf); raf = 0; bits = []; } };
const calm = () => settings.value.motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function burst(count: number, colour: string) {
  if (!cv || calm()) return;
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const cs = [colour, '#ffc23d', '#fff4dc', '#ff6f59', '#35c9a5', '#ff8fc0'];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : 0;
    bits.push({
      x: side * innerWidth, y: innerHeight * 0.75, vx: (side ? -1 : 1) * (150 + Math.random() * 650), vy: -500 - Math.random() * 650,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, w: 8 + Math.random() * 12, h: 6 + Math.random() * 8,
      c: cs[i % cs.length], life: 3.2,
    });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const c = cv?.getContext('2d');
  if (!c || !cv) { raf = 0; return; }
  const dpr = cv.width / innerWidth;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 40);
  for (const b of bits) {
    b.vy += 1100 * dt; b.vx *= 1 - 0.9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
    c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, Math.cos(b.r * 1.7)); c.fillStyle = b.c;
    c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
  }
  raf = bits.length ? requestAnimationFrame(frame) : 0;
}
export function shake() {
  if (calm()) return;
  document.getElementById('app')?.animate(
    [0, -9, 8, -6, 5, -2, 0].map(x => ({ transform: `translate(${x}px, ${-x / 2}px)` })), { duration: 380 });
}
