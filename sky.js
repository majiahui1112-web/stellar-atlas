const TAU = Math.PI * 2;
const SPRITE_SIZE = 820;
export const PASSAGE_DURATION = 1900;

const forms = [
  { colors: ['#d88c51', '#f9c589', '#74ddd2', '#fff0ca'], tilt: -.42, ratio: .70, arms: 2, twist: 6.3, spread: .1 },
  { colors: ['#4975b9', '#a1cdff', '#6fe0e6', '#f0f9ff'], tilt: -.51, ratio: .60, arms: 3, twist: 5.5, spread: .11 },
  { colors: ['#8256b4', '#d7a2fc', '#e99bc3', '#fbe4ff'], tilt: .29, ratio: .75, arms: 3, twist: 3.9, spread: .27 },
  { colors: ['#4c566a', '#818d9e', '#69747e', '#c3ccd3'], tilt: -.23, ratio: .78, arms: 2, twist: 4, spread: .27 },
];
const starColors = ['#80bff3', '#ffd595', '#e7f3ff', '#bd9bea'];

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function glow(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function flare(ctx, x, y, size, color) {
  glow(ctx, x, y, size, color);
  ctx.fillStyle = '#f5f6ff';
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.quadraticCurveTo(x, y - .4, x, y - size * .73);
  ctx.quadraticCurveTo(x + .4, y, x + size, y);
  ctx.quadraticCurveTo(x, y + .4, x, y + size * .73);
  ctx.quadraticCurveTo(x - .4, y, x - size, y);
  ctx.fill();
}

function galaxySprite(form, seed) {
  const plate = surface(SPRITE_SIZE);
  const ctx = plate.getContext('2d');
  const random = seeded(seed);
  const blur = () => random() + random() + random() - 1.5;
  const mid = SPRITE_SIZE / 2;
  ctx.translate(mid, mid);
  ctx.rotate(form.tilt);
  ctx.scale(1, form.ratio);
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < 57000; i++) {
    const radius = random() ** .72;
    const arm = (i % form.arms) * TAU / form.arms;
    const spread = form.spread + .22 * radius;
    const angle = arm + form.twist * radius + blur() * 5 * spread;
    const dust = radius * (mid * .83) + blur() * 32;
    const x = Math.cos(angle) * dust + blur() * (16 + 32 * radius);
    const y = Math.sin(angle) * dust + blur() * (18 + 24 * radius);
    const tint = radius < .13 ? 3 : Math.sin(angle + radius * 3) > .35 ? 2 : i % 4 === 0 ? 3 : i % 2;
    const light = random();
    const taper = (1 - radius) ** .83;
    const size = .45 + light ** 8 * 1.9;
    ctx.fillStyle = form.colors[tint];
    ctx.globalAlpha = (.04 + light ** 4 * .44) * taper;
    ctx.fillRect(x, y, size, size);

    if (i % 31 === 0 && radius < .94) {
      ctx.globalAlpha = (.011 + .041 * taper) * (1 + Math.sin(radius * 30 + angle) * .62);
      glow(ctx, x, y, 11 + random() * 46, form.colors[tint]);
    }
    if (i % 1609 === 0 && radius > .22 && light > .46) {
      ctx.globalAlpha = .22 * taper;
      flare(ctx, x, y, 4 + light * 9, form.colors[tint]);
    }
  }

  ctx.globalAlpha = .44;
  glow(ctx, 0, 0, 120, form.colors[1]);
  ctx.globalAlpha = .78;
  glow(ctx, 0, 0, 26, form.colors[3]);
  ctx.globalAlpha = .64;
  flare(ctx, 0, 0, 16, form.colors[3]);
  return plate;
}

function noiseSampler(seed) {
  const random = seeded(seed);
  const cells = Array.from({ length: 64 * 64 }, random);
  const value = (x, y) => cells[(y & 63) * 64 + (x & 63)];
  const blend = (a, b, t) => a + (b - a) * t;
  const soften = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const h = soften(x - left);
    const v = soften(y - top);
    return blend(blend(value(left, top), value(left + 1, top), h),
      blend(value(left, top + 1), value(left + 1, top + 1), h), v);
  };
}

function nebula() {
  const cloud = surface(620, 400);
  const ctx = cloud.getContext('2d');
  const bitmap = ctx.createImageData(cloud.width, cloud.height);
  const noise = noiseSampler(87610);
  const fractal = (x, y) => .55 * noise(x, y) + .25 * noise(x * 2.05 + 17, y * 2.05) +
    .13 * noise(x * 4.13, y * 4.13 + 13) + .07 * noise(x * 9, y * 9);
  for (let y = 0; y < cloud.height; y++) {
    const v = y / (cloud.height - 1);
    for (let x = 0; x < cloud.width; x++) {
      const u = x / (cloud.width - 1);
      const fold = fractal(u * 5 + 11, v * 6 + 16);
      const ridge = fractal(u * 8 + .9 * fold, v * 7 + 3 * fold);
      const ribbon = Math.exp(-((u - .09 - .12 * Math.sin(v * 5.2)) ** 2) / .036);
      const opposite = Math.exp(-((u - .93 + .08 * Math.sin(v * 4.1 + 1)) ** 2) / .028);
      const texture = Math.min(1, Math.max(0, (ridge - .28) * 2.55));
      const dust = texture ** 2.4 * (.86 * ribbon + .52 * opposite);
      const edge = Math.max(0, 1 - Math.abs(.5 - v) * 1.25);
      const offset = (y * cloud.width + x) * 4;
      bitmap.data[offset] = 60 + 35 * fold + 44 * opposite;
      bitmap.data[offset + 1] = 98 + 47 * fold - 10 * opposite;
      bitmap.data[offset + 2] = 148 + 61 * fold;
      bitmap.data[offset + 3] = 190 * edge * dust;
    }
  }
  ctx.putImageData(bitmap, 0, 0);
  return cloud;
}

function makeParticles(count) {
  const random = seeded(2955);
  return Array.from({ length: count }, (_, i) => ({
    angle: i % 5 * TAU / 5 + random() * 1.18,
    radius: .32 + random() ** .55 * .73,
    depth: random(),
    power: random() ** 2,
    color: i % starColors.length,
  }));
}

export function makeSky(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setScene() {}, paintArtwork() {} };
  const backdrop = surface(1);
  const bg = backdrop.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const cloud = nebula();
  const sprites = new Map();
  const stars = makeParticles(1550);
  const sparks = starColors.map(color => {
    const sprite = surface(32);
    const brush = sprite.getContext('2d');
    glow(brush, 16, 16, 16, color);
    return sprite;
  });
  let scene = 'home';
  let active = 0;
  let layout = [];
  let width, height, ratio, frame;
  let previous = 0;
  let enteredAt = performance.now();
  let last = -Infinity;
  let emphasis = [1, 0, 0, 0];

  function sprite(index) {
    if (!sprites.has(index)) sprites.set(index, galaxySprite(forms[index], 741 + index * 973));
    return sprites.get(index);
  }

  function paintBackdrop() {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    bg.setTransform(ratio, 0, 0, ratio, 0, 0);
    bg.fillStyle = '#03060e';
    bg.fillRect(0, 0, width, height);
    glow(bg, width * .53, height * .46, Math.max(width * .57, 250), '#101a2d');
    bg.globalAlpha = .91;
    bg.drawImage(cloud, -width * .065, -height * .15, width * 1.13, height * 1.33);

    const random = seeded(5486);
    for (let i = 0; i < Math.min(2500, 820 + width); i++) {
      const x = random() * width;
      const y = random() * height;
      const light = random();
      const color = starColors[i % starColors.length];
      bg.globalAlpha = .085 + light ** 3 * .61;
      bg.fillStyle = light > .80 ? '#e8f1ff' : color;
      const size = .48 + 1.44 * light ** 7;
      bg.fillRect(x, y, size, size);
      if (light > .994) {
        glow(bg, x, y, 9, color);
        flare(bg, x, y, 3 + random() * 5, color);
      }
    }
    bg.globalAlpha = 1;
  }

  function readLayout() {
    layout = Array.from(document.querySelectorAll('.marker-target'), target => {
      const bounds = target.getBoundingClientRect();
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, size: bounds.width };
    });
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    paintBackdrop();
    if (scene === 'atlas') readLayout();
    queue();
  }

  function drawGalaxy(target, index, x, y, size, angle = 0, opacity = 1) {
    target.save();
    target.translate(x, y);
    target.rotate(angle);
    target.globalAlpha = opacity;
    target.drawImage(sprite(index), -size / 2, -size / 2, size, size);
    target.restore();
  }

  function drawPassage(time, progress, idle = false) {
    const reveal = Math.max(0, (progress - .66) / .34);
    const shift = reveal * reveal * (3 - 2 * reveal);
    const centerX = width * (.50 + Math.sin(progress * Math.PI) * .038 - shift * .30);
    const centerY = height * (idle ? .49 : .49 + shift * .08);
    const span = Math.max(width, height) * .68;
    const opacity = idle ? .47 : Math.min(1, .3 + progress * 2) * Math.min(1, (1 - progress) * 6 + .16);
    const travel = idle ? time * .028 : progress * (.47 + .64 * progress);
    const count = width < 700 ? 1000 : stars.length;

    if (!idle && reveal > 0) {
      const size = Math.min(width * .32, height * .6) * (.38 + .62 * reveal);
      drawGalaxy(ctx, active, centerX, centerY, size, -.16 * (1 - reveal), reveal ** .85);
    }
    ctx.globalCompositeOperation = 'lighter';

    if (!idle) {
      for (let i = 0; i < 7; i++) {
        const depth = ((i / 7 - travel * .62) % 1 + 1) % 1;
        const radius = span * .086 / (.12 + depth);
        const turn = -progress * .8 + depth * 1.45;
        ctx.globalAlpha = Math.sin(depth * Math.PI) * opacity * .62;
        for (const [color, offset] of [['#b17a48', 0], ['#5486b8', Math.PI]]) {
          const start = turn + offset;
          const end = start + 1.77;
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, radius, radius * .73, -.12, start, end);
          ctx.lineWidth = .55 + (1 - depth) * 1.35;
          ctx.strokeStyle = color;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, radius * 1.045, radius * .769, -.12, start + .13, end - .25);
          ctx.lineWidth = .55;
          ctx.setLineDash([1, 4 + radius * .012]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    for (let i = 0; i < count; i++) {
      const star = stars[i];
      const depth = .105 + ((star.depth - travel) % 1 + 1) % 1;
      const radius = span * .21 * star.radius / depth;
      const theta = star.angle + depth * 1.52 - progress * .49;
      const x = centerX + Math.cos(theta) * radius;
      const y = centerY + Math.sin(theta) * radius * .77;
      if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue;
      const near = 1 - depth / 1.105;
      const light = (.13 + star.power * .72) * near * opacity;
      ctx.globalAlpha = light;
      ctx.fillStyle = starColors[star.color];
      const size = .45 + near * star.power * 2.1;
      if (!idle && star.power > .23) {
        const length = Math.min(.29, .036 + progress * .25) * near ** 2;
        ctx.strokeStyle = starColors[star.color];
        ctx.lineWidth = size * .79;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (centerX - x) * length, y + (centerY - y) * length);
        ctx.stroke();
      }
      ctx.fillRect(x, y, size, size);
      if (star.power > .82) {
        const halo = size * 3.6;
        ctx.drawImage(sparks[star.color], x - halo, y - halo, halo * 2, halo * 2);
      }
    }
    ctx.globalAlpha = idle ? .22 : .40 * opacity;
    glow(ctx, centerX, centerY, Math.min(width, height) * .32, '#496da5');
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function atlas(time, age) {
    if (!layout.length) return;
    const arrival = motion.matches ? 1 : Math.min(1, age / 520);
    ctx.save();
    ctx.globalAlpha = arrival;
    ctx.beginPath();
    ctx.moveTo(layout[0].x, layout[0].y);
    layout.slice(1).forEach((point, i) => {
      const from = layout[i];
      const dx = point.x - from.x;
      ctx.bezierCurveTo(from.x + dx * .44, from.y, point.x - dx * .46, point.y, point.x, point.y);
    });
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#b2cbe652';
    ctx.stroke();
    ctx.setLineDash([1, 8]);
    ctx.lineDashOffset = -time * 4;
    ctx.strokeStyle = '#e8e5c996';
    ctx.stroke();
    ctx.restore();

    layout.forEach(({ x, y, size }, i) => {
      const focus = emphasis[i];
      const span = size * (i === 3 ? 1.08 : 1.55) * (1 + .09 * focus);
      drawGalaxy(ctx, i, x, y, span * (.84 + .16 * arrival), Math.sin(time * .14 + i) * .058, arrival * (i === 3 ? .55 + .20 * focus : .76 + .24 * focus));
    });
  }

  function draw(timestamp) {
    frame = null;
    const animated = !motion.matches && (scene === 'home' || scene === 'passage' || scene === 'atlas');
    if (animated && timestamp - last < 25) {
      queue();
      return;
    }
    last = timestamp;
    const span = Math.min(68, timestamp - previous || 16);
    previous = timestamp;
    const age = Math.max(0, timestamp - enteredAt);
    const time = motion.matches ? 0 : timestamp / 1000;
    emphasis = emphasis.map((value, i) => {
      const desired = Number(i === active);
      return motion.matches ? desired : value + (desired - value) * Math.min(1, span / 160);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    if (scene === 'atlas') atlas(time, age);
    if (scene === 'home') {
      const size = Math.min(width * (width < 700 ? 1.38 : .73), height * 1.17);
      drawGalaxy(ctx, 0, width * .5, height * .48, size, Math.sin(time * .15) * .07, .70);
      drawPassage(time, 0, true);
    }
    if (scene === 'passage') drawPassage(time, Math.min(1, age / PASSAGE_DURATION));
    if (animated) queue();
  }

  function queue() {
    if (frame == null && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function paintArtwork() {
    document.querySelectorAll('.scene-art').forEach(art => {
      const bounds = art.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const scale = Math.min(2, devicePixelRatio || 1);
      art.width = Math.round(bounds.width * scale);
      art.height = Math.round(bounds.height * scale);
      const brush = art.getContext('2d');
      const index = Number(art.dataset.art);
      const variant = Number(art.dataset.variant);
      const wide = art.classList.contains('topic-art');
      const { width: w, height: h } = art;
      const x = wide ? w * (w / h > 2.5 ? .75 : .63) : w * .50;
      const y = h * (wide ? .53 : .54);
      const size = wide ? Math.min(w * .94, h * 2.2) : Math.min(w * 1.24, h * 1.37);
      brush.globalAlpha = .63;
      brush.drawImage(cloud, 0, 0, w, h);
      brush.globalAlpha = .25;
      glow(brush, x, y, size * .51, forms[index].colors[0]);
      brush.globalAlpha = 1;
      brush.strokeStyle = forms[index].colors[1] + '60';
      brush.lineWidth = scale;
      for (const fraction of [.30, .37]) {
        brush.setLineDash(fraction < .35 ? [1 * scale, 6 * scale] : [28 * scale, 9 * scale, 4 * scale, 13 * scale]);
        brush.beginPath();
        brush.ellipse(x, y, size * fraction, size * fraction * .7, -.29, .4, TAU - .1);
        brush.stroke();
      }
      drawGalaxy(brush, index, x, y, size * (1 + .07 * variant), variant * .34 - .08, .96);
      const rand = seeded(8769 + index * 26 + variant);
      for (let i = 0; i < 170; i++) {
        brush.globalAlpha = rand() * .62;
        brush.fillStyle = starColors[i % 4];
        const px = rand() * w;
        const py = rand() * h;
        const d = scale * (i % 37 === 0 ? 1.7 : .65);
        brush.fillRect(px, py, d, d);
        if (i % 37 === 0) flare(brush, px, py, scale * (3 + rand() * 5), brush.fillStyle);
      }
      brush.globalAlpha = 1;
    });
  }

  addEventListener('resize', () => { resize(); paintArtwork(); });
  addEventListener('scroll', () => {
    if (scene === 'atlas') { readLayout(); queue(); }
  }, { passive: true });
  document.fonts?.ready.then(() => {
    if (scene === 'atlas') { readLayout(); queue(); }
  });
  document.addEventListener('visibilitychange', queue);
  motion.addEventListener('change', queue);
  resize();

  return {
    setScene(next, index) {
      if (scene !== next) enteredAt = performance.now();
      scene = next;
      active = index;
      if (scene === 'atlas') {
        readLayout();
        layout.forEach((_, i) => sprite(i));
      }
      queue();
    },
    paintArtwork,
  };
}
