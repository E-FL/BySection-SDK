import { projectAnchor, type WorldAnchor, type ImagePlane } from '@e-fl/bysection/scene';
import type { SpatialPoint } from '@e-fl/bysection/views/spatial/model';
export const width = 800,
  height = 520;
export const shades = ['#41e8c1', '#ffb369', '#83acff', '#ec8baf', '#c1a6ff'];
export const plane = (iso: boolean): ImagePlane => ({
  mode: iso ? 'iso' : 'plan',
  unit: iso ? 31 : 46,
  cx: 400,
  cy: 260,
});
export function route(i: number, t: number): WorldAnchor {
  const x = (i % 14) - 6.5,
    z = Math.floor(i / 14) - 4.5;
  const cycle = Math.sin(t * 2 * Math.PI + (i % 3) * 0.5) * 0.56;
  return (i % 14) % 3 === 1
    ? { x, z: z + cycle * 0.6 }
    : { x: x + cycle * (Math.floor(i / 14) % 2 === 0 ? 1 : -1), z };
}
export function stamp(color: string, iso: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  function shape(path: string, fill: string) {
    const p = new Path2D(path);
    g.fillStyle = fill;
    g.fill(p);
  }
  if (iso) {
    shape('M6 30L48 9L90 30V66L48 87L6 66Z', color);
    shape('M6 30L48 51L90 30V66L48 87L6 66Z', '#081e3e4a');
    shape('M48 51L90 30V66L48 87Z', '#0617304a');
    shape('M22 22L31 17L73 38V52L64 57V43Z', '#fffa');
    shape('M14 48L29 55V64L14 57Z', '#fff9');
  } else {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(9, 10, 78, 76, 9);
    g.fill();
    g.fillStyle = '#17355644';
    g.fillRect(9, 45, 78, 6);
    g.fillStyle = '#ffffffaa';
    g.fillRect(39, 10, 16, 76);
    g.fillRect(61, 60, 18, 13);
  }
  return c;
}
export function stamps(iso: boolean) {
  const sprites = shades.map((c) => stamp(c, iso));
  return Array.from({ length: 140 }, (_, i) => ({
    x: 0,
    y: 0,
    width: iso ? 30 : 35,
    height: iso ? 30 : 35,
    image: sprites[(Math.floor(i / 14) * 2 + i) % 5],
  }));
}
export function moveStamps(items: ReturnType<typeof stamps>, iso: boolean, t: number) {
  const p = plane(iso);
  for (let i = 0; i < items.length; i++) {
    const q = projectAnchor(route(i, t), p);
    items[i].x = Math.round(q.x);
    items[i].y = Math.round(q.y);
  }
}
export function constellation(n = 2400): SpatialPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (2 * (i + 0.5)) / n - 1,
      a = i * 2.3999632297,
      r = Math.sqrt(1 - u * u),
      wave = 1 + 0.06 * Math.cos(a * 6 + u * 3);
    return {
      id: String(i),
      x: r * Math.cos(a) * wave,
      y: u,
      z: r * Math.sin(a) * wave,
      degree: 1 + (i % 5),
      cluster: '',
      node: { id: String(i) } as SpatialPoint['node'],
    };
  });
}
export const orbitAt = (t: number) => ({
  yaw: 2 * Math.PI * t,
  pitch: -0.27 + 0.38 * Math.sin(2 * Math.PI * t),
  zoom: 0.95,
});
export type ScreenPoint = { id: string; screenX: number; screenY: number; depth: number; radius: number };
export function plot(ctx: CanvasRenderingContext2D, points: ScreenPoint[]) {
  ctx.clearRect(0, 0, width, height);
  for (const p of points) {
    ctx.globalAlpha = 0.52 + 0.38 * p.depth;
    ctx.fillStyle = shades[+p.id % 17 < 3 ? 1 : p.depth < 0 ? 2 : 0];
    ctx.beginPath();
    ctx.arc(p.screenX, p.screenY, p.radius * 0.158, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
