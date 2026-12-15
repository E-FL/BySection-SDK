import Konva from 'konva';
import { Application, Sprite, Texture } from 'pixi.js';
import { Matrix4, Vector3 as ThreePoint } from 'three';
import { Matrix, Vector3 as BabylonPoint } from '@babylonjs/core/Maths/math.vector.js';
import { projectScene } from '@e-fl/bysection/views/spatial/model';
import { drawImages } from '@e-fl/bysection/scene';
import { stamps, moveStamps, width, height, orbitAt, plot, constellation } from '../site/scenes';
const mount = document.getElementById('app');
const canvas = () => {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  mount.appendChild(c);
  return c;
};
async function images(iso) {
  const items = stamps(iso);
  let render;
  if (ENGINE === 'konva') {
    Konva.autoDrawEnabled = false;
    const stage = new Konva.Stage({ container: mount, width, height, listening: false });
    const layer = new Konva.Layer({ listening: false });
    stage.add(layer);
    const sprites = items.map(({ image, width, height }) => {
      const s = new Konva.Image({
        image,
        width,
        height,
        offsetX: width / 2,
        offsetY: height / 2,
        listening: false,
      });
      layer.add(s);
      return s;
    });
    render = () => {
      for (let i = 0; i < sprites.length; i++) sprites[i].position({ x: items[i].x, y: items[i].y });
      layer.draw();
    };
  } else if (ENGINE === 'pixi') {
    const app = new Application();
    await app.init({
      width,
      height,
      preference: 'webgl',
      autoStart: false,
      backgroundAlpha: 0,
      resolution: 1,
      antialias: false,
    });
    mount.appendChild(app.canvas);
    const sprites = items.map(({ image, width, height }) => {
      const s = new Sprite(Texture.from(image));
      s.anchor.set(0.5);
      s.width = width;
      s.height = height;
      app.stage.addChild(s);
      return s;
    });
    render = () => {
      for (let i = 0; i < sprites.length; i++) sprites[i].position.set(items[i].x, items[i].y);
      app.render();
    };
  } else {
    const ctx = canvas().getContext('2d');
    render = () => drawImages(ctx, items);
  }
  return {
    step(t) {
      moveStamps(items, iso, t);
      render();
    },
    points: () => items.map((o) => [o.x, o.y]),
  };
}
function other(points, c) {
  const cy = Math.cos(c.yaw),
    sy = Math.sin(c.yaw),
    cp = Math.cos(c.pitch),
    sp = Math.sin(c.pitch);
  const mat = [cy, sy * sp, -sy * cp, 0, 0, cp, sp, 0, sy, -cy * sp, cy * cp, 0, 0, 0, 0, 1];
  const m = ENGINE === 'three' ? new Matrix4().fromArray(mat) : Matrix.FromArray(mat);
  const f = Math.min(width * 0.43, height * 0.43) * c.zoom;
  const max = Math.max(1, ...points.map((p) => p.degree));
  return points
    .map((p) => {
      const v =
        ENGINE === 'three'
          ? new ThreePoint(p.x, p.y, p.z).applyMatrix4(m)
          : BabylonPoint.TransformCoordinates(new BabylonPoint(p.x, p.y, p.z), m);
      const scale = 3.1 / (3.1 - v.z);
      const size = (7 + 10 * Math.sqrt(p.degree / max)) * scale * Math.sqrt(c.zoom);
      return {
        ...p,
        screenX: width / 2 + v.x * scale * f,
        screenY: height / 2 + v.y * scale * f,
        depth: v.z,
        scale,
        radius: Math.max(4, Math.min(size, 32)),
      };
    })
    .sort((a, b) => a.depth - b.depth);
}
function orbit() {
  const points = constellation(),
    ctx = canvas().getContext('2d');
  let projection = [];
  return {
    step(t) {
      const cam = orbitAt(t);
      projection = ENGINE === 'bs' ? projectScene(points, width, height, cam) : other(points, cam);
    },
    paint() {
      plot(ctx, projection);
    },
    points: () =>
      projection
        .slice()
        .sort((a, b) => +a.id - +b.id)
        .map((p) => [p.screenX, p.screenY]),
  };
}
window.start = async (id) => {
  const scene = id === 'orbit' ? orbit() : await images(id === 'iso');
  window.show = (t) => {
    scene.step(t);
    scene.paint?.();
    return scene.points();
  };
  window.measure = async () => {
    const frame = () => new Promise(requestAnimationFrame);
    for (let i = 0; i < 18; i++) {
      scene.step(i / 18);
      scene.paint?.();
      await frame();
    }
    let times = [];
    for (let i = 0; i < 90; i++) {
      await frame();
      const start = performance.now();
      scene.step(i / 90);
      times.push(performance.now() - start);
      scene.paint?.();
    }
    return times;
  };
  window.show(0);
};
