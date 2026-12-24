const TAU = Math.PI * 2;

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const forms = [
  { colors: ['#edc59d', '#ffc97c', '#a3f2df', '#eef6ed'], ratio: .72, tilt: -.27, arms: 3, twist: 5.7, scatter: .05 },
  { colors: ['#8ab5e5', '#5387bc', '#e8f4ff', '#a9dcd8'], ratio: .55, tilt: -.36, arms: 2, twist: 6.8, scatter: .065 },
  { colors: ['#c7a2ff', '#a67deb', '#ffc9eb', '#f7e1ff'], ratio: .73, tilt: .28, arms: 3, twist: 4.2, scatter: .14 },
  { colors: ['#bdbdcc', '#7392aa', '#e1e4e9', '#b6bcc2'], ratio: .8, tilt: -.5, arms: 2, twist: 3.2, scatter: .15 },
];

function haze(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function galaxySprite(form, seed) {
  const plate = document.createElement('canvas');
  plate.width = plate.height = 640;
  const ctx = plate.getContext('2d');
  const random = seeded(seed);
  const cloud = () => random() + random() + random() - 1.5;
  const sin = Math.sin(form.tilt);
  const cos = Math.cos(form.tilt);
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < 24500; i++) {
    const extent = random() ** 1.14;
    const arm = i % form.arms * TAU / form.arms;
    const angle = arm + form.twist * extent + cloud() * (form.scatter * 6 + extent * .62);
    const px = Math.cos(angle) * extent * 278 + cloud() * 22;
    const py = (Math.sin(angle) * extent * 278 + cloud() * 26) * form.ratio;
    const x = 320 + px * cos - py * sin;
    const y = 320 + px * sin + py * cos;
    const light = random();
    const color = extent < .18 ? 3 : Math.floor(random() * 4);
    ctx.fillStyle = form.colors[color];
    ctx.globalAlpha = (.1 + .67 * light ** 3) * (1 - .76 * extent);
    const size = .45 + 1.35 * light ** 6;
    ctx.fillRect(x, y, size, size);
    if (i % 61 === 0 && extent < .84) {
      ctx.globalAlpha = .10 * (1 - extent);
      haze(ctx, x, y, 12 + random() * 26, form.colors[color]);
    }
  }

  ctx.globalAlpha = .3;
  haze(ctx, 320, 320, 110, form.colors[0]);
  ctx.globalAlpha = .56;
  haze(ctx, 320, 320, 22, form.colors[3]);
  return plate;
}

export function makeSky(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const backdrop = document.createElement('canvas');
  const bg = backdrop.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = forms.map((form, index) => galaxySprite(form, 741 + index * 973));
  let scene = 'home';
  let active = 0;
  let width, height, ratio, frame;
  let emphasis = [1, 0, 0, 0];
  let previous = 0;

  function paintBackdrop() {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    bg.setTransform(ratio, 0, 0, ratio, 0, 0);
    bg.fillStyle = '#070d17';
    bg.fillRect(0, 0, width, height);
    haze(bg, width * .85, height * .27, width * .84, '#152237');
    haze(bg, 0, height * .87, Math.max(width * .45, 210), '#17223a');
    const random = seeded(5486);
    for (let i = 0; i < Math.min(1800, 560 + width * .69); i++) {
      const x = random() * width;
      const y = random() * height;
      const intensity = random();
      bg.globalAlpha = .12 + intensity ** 3 * .53;
      bg.fillStyle = random() > .28 ? '#c8e0ff' : '#f0d3b2';
      const size = .55 + 1.65 * intensity ** 6;
      bg.fillRect(x, y, size, size);
      if (intensity > .992) {
        bg.globalAlpha = .30;
        haze(bg, x, y, 9, '#a5cefa');
      }
    }
    bg.globalAlpha = 1;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    paintBackdrop();
    queue();
  }

  function draw(timestamp) {
    frame = null;
    const duration = Math.min(46, timestamp - previous || 16);
    previous = timestamp;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const narrow = width < 700;
    const still = motion.matches;
    const time = still ? 0 : timestamp / 1000;
    const desired = emphasis.map((_, i) => Number(i === active));
    emphasis = emphasis.map((value, i) => still ? desired[i] : value + (desired[i] - value) * Math.min(1, duration / 130));

    if (scene === 'atlas') {
      const graph = document.querySelector('.atlas-map')?.getBoundingClientRect();
      if (graph) {
        const centers = [[.16, .58], [.39, .30], [.64, .56], [.86, .35]];
        const points = centers.map(([x, y]) => [graph.left + x * graph.width, graph.top + y * graph.height]);
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        points.slice(1).forEach(([x, y], i) => {
          const [lastX, lastY] = points[i];
          const distance = x - lastX;
          ctx.bezierCurveTo(lastX + distance * .48, lastY, x - distance * .42, y, x, y);
        });
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#aebdde4d';
        ctx.stroke();
        points.forEach(([x, y], i) => {
          const span = Math.min(graph.width * (narrow ? .38 : .33), graph.height * .96, 430);
          const size = span * (i === 3 ? .62 : 1) * (1 + .10 * emphasis[i]);
          drawGalaxy(i, x, y, size, time, i === 3 ? .57 : .83 + .17 * emphasis[i]);
        });
      }
    } else {
      const hero = scene === 'home';
      const size = Math.min(width * (narrow ? 1.14 : .69), height * (narrow ? .82 : 1.2));
      drawGalaxy(active, width * (narrow ? .62 : .73), height * (narrow ? .31 : .49), size, time, hero ? .91 : .24);
    }
    if (!still) queue();
  }

  function drawGalaxy(index, x, y, size, time, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * .17 + index) * .06);
    ctx.globalAlpha = opacity;
    ctx.drawImage(sprites[index], -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function queue() {
    if (frame == null && !document.hidden) frame = requestAnimationFrame(draw);
  }

  addEventListener('resize', resize);
  addEventListener('scroll', () => { if (scene === 'atlas') queue(); }, { passive: true });
  document.addEventListener('visibilitychange', queue);
  motion.addEventListener('change', queue);
  resize();
  return (nextScene, nextActive) => {
    scene = nextScene;
    active = nextActive;
    queue();
  };
}
