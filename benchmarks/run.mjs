import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const out = path.resolve('./dist/films');
const folder = path.resolve(process.env.BYSECTION_LAB || './dist');
fs.mkdirSync(folder, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const actions = ['plan', 'iso', 'orbit'];
const names = { bs: 'BySection', konva: 'Konva', pixi: 'PixiJS', three: 'Three.js', babylon: 'Babylon.js' };
const versions = JSON.parse(fs.readFileSync('../package.json')).devDependencies;
const packages = {
  bs: JSON.parse(fs.readFileSync('../node_modules/@e-fl/bysection/package.json')).version,
  konva: versions.konva,
  pixi: versions['pixi.js'],
  three: versions.three,
  babylon: versions['@babylonjs/core'],
};
const engines = (id) => (id === 'orbit' ? ['bs', 'three', 'babylon'] : ['bs', 'konva', 'pixi']);
const bundles = {};
for (const key in names) {
  const only = {
    konva: 'konva',
    'pixi.js': 'pixi',
    three: 'three',
    '@babylonjs/core/Maths/math.vector.js': 'babylon',
    '@e-fl/bysection/views/spatial/model': 'bs',
  };
  const contents = fs
    .readFileSync('adapter.js', 'utf8')
    .split('\n')
    .filter((l) => {
      const pkg = l.match(/^import .* from '(.+)'/)?.[1];
      return !only[pkg] || only[pkg] === key;
    })
    .join('\n');
  const result = await build({
    stdin: { contents, resolveDir: process.cwd() },
    define: { ENGINE: JSON.stringify(key) },
    bundle: true,
    minify: true,
    write: false,
    platform: 'browser',
  });
  bundles[key] = result.outputFiles[0].text;
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const exercise = async (id, key, fn) => {
  const page = await browser.newPage({ viewport: { width: 800, height: 520 }, deviceScaleFactor: 1 });
  try {
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('http://localhost/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body style="margin:0;background-color:#101d30;background-image:radial-gradient(#243953 1px,transparent 1px);background-size:24px 24px"><div id="app"></div></body>',
      }),
    );
    await page.goto('http://localhost/');
    await page.addScriptTag({ content: bundles[key] });
    await page.evaluate((id) => window.start(id), id);
    await fn(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
};
const median = (vs) => {
  const a = vs.toSorted((a, b) => a - b);
  return (a[2] + a[3]) / 2;
};
const measure = async () => {
  const result = { browser: browser.version(), versions: packages, tests: {} };
  for (const id of actions) {
    const test = (result.tests[id] = {}),
      ks = engines(id),
      expected = [];
    for (let n = 0; n < 6; n++)
      for (let k = 0; k < ks.length; k++) {
        const key = ks[(n + k) % 3];
        const row = (test[key] ??= { name: names[key], times: [], heap: [] });
        await exercise(id, key, async (page) => {
          const dev = await page.context().newCDPSession(page);
          const samples = await page.evaluate(() => measure());
          const elapsed = samples.reduce((a, b) => a + b) / samples.length;
          await dev.send('HeapProfiler.collectGarbage');
          const heap = (await dev.send('Runtime.getHeapUsage')).usedSize / 1048576;
          row.times.push(elapsed);
          row.heap.push(heap);
          if (!n) {
            row.hits = 0;
            row.total = 0;
            for (let j = 0; j < 3; j++) {
              const points = await page.evaluate((t) => show(t), [0, 0.274, 0.682][j]);
              if (id === 'orbit') {
                if (!expected[j]) expected[j] = points;
                for (const [i, [x, y]] of points.entries())
                  if (Math.hypot(x - expected[j][i][0], y - expected[j][i][1]) < 0.01) row.hits++;
              } else {
                const shot = await page.screenshot();
                row.hits += await page.evaluate(
                  async ({ points, data }) => {
                    const img = await createImageBitmap(
                      await (await fetch('data:image/png;base64,' + data)).blob(),
                    );
                    const c = document.createElement('canvas');
                    c.width = 800;
                    c.height = 520;
                    const ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const pixels = ctx.getImageData(0, 0, 800, 520).data;
                    return points.filter(([x, y]) => {
                      const p = (800 * y + x) * 4;
                      return pixels[p] + pixels[p + 1] + pixels[p + 2] > 240;
                    }).length;
                  },
                  { points, data: shot.toString('base64') },
                );
              }
              row.total += points.length;
            }
            if (row.hits !== row.total) throw Error(id + ' ' + key + ' ' + row.hits + '/' + row.total);
          }
          console.log(id, n, key, elapsed.toFixed(3), heap.toFixed(2));
        });
        if (n === 5) {
          row.ms = median(row.times);
          row.mib = median(row.heap);
        }
        fs.writeFileSync(path.join(folder, 'progress.json'), JSON.stringify(result, null, 2));
      }
  }
  const raw = JSON.stringify(result, null, 2) + '\n';
  fs.writeFileSync(path.resolve('./dist/spatial-results.json'), raw);
  fs.writeFileSync(path.join(out, 'spatial-results.json'), raw);
};
const capture = async () => {
  for (const id of actions) {
    const args = ['-hide_banner', '-loglevel', 'error', '-y'];
    for (const key of engines(id)) {
      const dir = path.join(folder, id + '-' + key);
      fs.mkdirSync(dir, { recursive: true });
      await exercise(id, key, async (page) => {
        for (let j = 0; j < 96; j++) {
          await page.evaluate((t) => show(t), j / 96);
          await page.screenshot({ type: 'jpeg', quality: 93, path: path.join(dir, j + '.jpg') });
        }
      });
      args.push('-framerate', '12', '-i', path.join(dir, '%d.jpg'));
      console.log('captured', id, key);
    }
    const file = path.join(out, id + '.webm');
    execFileSync('ffmpeg', [
      ...args,
      '-filter_complex',
      'hstack=inputs=3,scale=1800:390',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libvpx-vp9',
      '-deadline',
      'realtime',
      '-cpu-used',
      '5',
      '-crf',
      '21',
      '-b:v',
      '0',
      file,
    ]);
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-ss',
      '1',
      '-i',
      file,
      '-frames:v',
      '1',
      path.join(out, id + '.jpg'),
    ]);
  }
};
try {
  if (!process.argv.includes('--capture')) await measure();
  if (!process.argv.includes('--measure')) await capture();
} finally {
  await browser.close();
}
