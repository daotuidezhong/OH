// Render into a fixed pixel grid. Game state and the timer stay in React.
export const spots = [
  [125, 182],
  [216, 181],
  [98, 187],
  [71, 182],
  [44, 184],
  [17, 180],
];
export function createOrchard(scene) {
  const basketLayer = document.createElement("canvas");
  basketLayer.width = 232;
  basketLayer.height = 206;
  function basketPart(draw, x, y) {
    const original = g;
    target(basketLayer);
    g.clearRect(0, 0, 232, 206);
    draw(x, y);
    g = original;
    g.drawImage(basketLayer, x - 34, y - 32, 68, 64, x - 23, y - 17, 46, 44);
  }
  let model,
    harvest,
    tip,
    effects = [],
    since = 0,
    previousMode;
  const { sin, cos, PI, round: R, floor: F, abs, max, min, sqrt, pow } = Math,
    TAU = 2 * PI;
  let g = scene.getContext("2d");
  function target(c) {
    g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
  }
  function sprite(w, h, paint) {
    let prev = g,
      c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    target(c);
    paint();
    g = prev;
    return c;
  }
  function box(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(R(x), R(y), R(w), R(h));
  }
  function dot(x, y, c) {
    box(x, y, 1, 1, c);
  }
  function blob(x, y, rx, ry, c) {
    ry = R(ry);
    if (!ry) {
      box(x - rx, y, 2 * rx + 1, 1, c);
      return;
    }
    for (let i = -ry; i <= ry; i++) {
      let a = F(sqrt(1 - (i * i) / (ry + 0.28) ** 2) * (rx + 0.35));
      box(x - a, y + i, a * 2 + 1, 1, c);
    }
  }
  function line(x, y, X, Y, c, w = 1) {
    let n = max(1, R(max(abs(x - X), abs(y - Y))));
    for (let i = 0; i <= n; i++) box(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, w, w, c);
  }
  function draw(img, x, y) {
    g.drawImage(img, R(x), R(y));
  }
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
    mix = (x, y, a) => x + (y - x) * a,
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
    ease = (x, a, b) => smooth((x - a) / (b - a)),
    rand = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const palette = (s) => s.split(" ").map((x) => "#" + x);
  const leafP = palette("243c25 294928 355c2a 46752d 61902e 83ad35 a1c63c c7d94f e0e976");
  const wood = palette("492c24 653927 864728 ac6034 cb8045 edaa5a ffd88d");
  function leaf(x, y, a, l, w, v = 3, bend = 0) {
    const u = cos(a),
      b = sin(a),
      p = (i, j, k) => dot(x + u * i - b * j, y + b * i + u * j, leafP[clamp(k, 0, 8)]);
    for (let i = 0; i <= l; i += 0.52) {
      let t = i / l,
        h = w * pow(sin(PI * t), 0.84),
        m = bend * sin(t * PI);
      for (let j = -h; j <= h; j += 0.6) {
        let side = j * (u < 0 ? -1 : 1);
        p(i, j + m, side < 0 ? v + 1 : v - 1);
      }
    }
    for (let i = 0; i <= l; i++) {
      let t = i / l,
        h = w * pow(sin(PI * t), 0.84),
        m = bend * sin(t * PI);
      p(i, m - h, v - 1);
      p(i, m + h, v - 2);
      if (t < 0.7 && w > 2) p(i, m, t < 0.48 ? v + 1 : v);
    }
  }
  function branch(points, shade = 0) {
    for (let pass = 0; pass < 5; pass++)
      for (let k = 1; k < points.length; k++) {
        let [x, y, w] = points[k - 1],
          [X, Y, W] = points[k],
          n = max(1, R(Math.hypot(X - x, Y - y) * 1.5));
        for (let i = 0; i <= n; i++) {
          let f = i / n,
            a = R(mix(x, X, f)),
            b = R(mix(y, Y, f)),
            r = mix(w, W, f);
          if (!pass) blob(a, b, r, r, wood[0]);
          if (pass == 1 && r > 1.1) blob(a, b, r - 1, r - 1, wood[1 + shade]);
          if (r > 2) {
            if (pass == 2) blob(a - r * 0.17, b - r * 0.11, r * 0.63, r * 0.62, wood[2 + shade]);
            if (pass == 3) blob(a - r * 0.38, b - r * 0.21, r * 0.36, r * 0.35, wood[3 + shade]);
            if (pass == 4) blob(a - r * 0.55, b - r * 0.29, r * 0.13, r * 0.14, wood[4 + shade]);
          }
        }
      }
  }
  const lawn = sprite(232, 206, () => {
    let r = rand(9001);
    for (let [x, y, w, h, c] of [
      [110, 188, 93, 8, "#f3deb4"],
      [90, 184, 79, 10, "#ddc28b"],
      [161, 186, 53, 6, "#e9cc92"],
      [84, 181, 62, 9, "#89933b"],
      [78, 180, 61, 7, "#b8b84d"],
      [174, 191, 35, 4, "#cfa86a"],
    ])
      blob(x, y, w, h, c);
    for (let i = 0; i < 170; i++) {
      let x = 25 + r() * 122,
        y = 183 + r() * 10 - 7 * sin(x * 0.025);
      box(x, y, 1 + r() * 4, 1, ["#e6bf72", "#f7dc90", "#b89e45", "#98a53f", "#dac958"][F(r() * 5)]);
    }
    for (let i = 0; i < 35; i++) {
      let x = 26 + 122 * r(),
        y = 177 + sin(x * 0.07) * 2 + r() * 6;
      for (let j = 0; j < 5; j++) leaf(x, y, -2.97 + r() * 2.7, 4 + 8 * r(), 1 + r() * 1.3, F(r() * 4) + 3);
    }
  });
  const trunk = sprite(232, 206, () => {
    branch([
      [85, 175, 11],
      [79, 153, 8],
      [86, 127, 7],
      [78, 106, 6],
      [63, 91, 4],
      [39, 79, 2],
    ]);
    branch([
      [87, 142, 7],
      [89, 111, 6],
      [107, 84, 4],
      [104, 48, 3],
      [120, 27, 1],
    ]);
    branch([
      [85, 120, 5],
      [65, 111, 4],
      [47, 110, 2],
      [33, 101, 1],
    ]);
    branch([
      [76, 108, 4],
      [72, 77, 3],
      [83, 51, 1],
    ]);
    branch([
      [86, 145, 6],
      [101, 128, 5],
      [119, 122, 4],
      [132, 108, 3],
      [136, 81, 2],
    ]);
    branch(
      [
        [84, 176, 10],
        [89, 161, 9],
        [85, 143, 8],
        [90, 130, 7],
        [94, 107, 6],
        [114, 91, 5],
        [137, 76, 4],
        [146, 49, 2],
      ],
      1,
    );
    branch(
      [
        [86, 166, 8],
        [78, 174, 7],
        [63, 181, 2],
        [53, 182, 0],
      ],
      1,
    );
    branch([
      [89, 170, 8],
      [98, 177, 6],
      [112, 179, 2],
      [118, 182, 0],
    ]);
    branch(
      [
        [88, 168, 7],
        [84, 180, 5],
        [75, 185, 1],
      ],
      1,
    );
    branch(
      [
        [92, 168, 5],
        [94, 177, 3],
        [99, 182, 1],
      ],
      1,
    );
    for (let [x, y, a, b] of [
      [81, 164, 78, 151],
      [79, 149, 82, 139],
      [83, 136, 84, 130],
      [91, 136, 87, 144],
      [91, 147, 93, 157],
      [88, 151, 90, 162],
      [101, 124, 116, 121],
      [99, 100, 116, 89],
      [72, 175, 64, 179],
      [83, 178, 79, 182],
      [96, 176, 106, 180],
      [74, 110, 60, 108],
    ])
      line(x, y, a, b, wood[1]);
    blob(86, 154, 3, 5, wood[2]);
    blob(86, 154, 2, 3, wood[1]);
    box(85, 152, 1, 2, wood[4]);
    line(84, 134, 82, 146, wood[5]);
    line(84, 160, 81, 168, wood[5]);
    line(99, 100, 111, 90, wood[4]);
  });
  const greens = palette("203e32 285337 346836 46803a 60983b 84b43e accd4a d3e468 fff29c");
  function blade(x, y, a, l, w, v, curve = 0) {
    const u = cos(a),
      b = sin(a),
      side = u < 0 ? -1 : 1;
    let X = R(x + l * u),
      Y = R(y + l * b);
    for (let j = F(min(y, Y) - w - 2); j <= max(y, Y) + w + 2; j++)
      for (let i = F(min(x, X) - w - 2); i <= max(x, X) + w + 2; i++) {
        let h = i - x,
          k = j - y,
          q = (u * h + b * k) / l;
        if (q < 0 || q > 1) continue;
        let s = sin(q * PI),
          f = pow(s, 0.79) * w * (1.13 - 0.28 * q),
          d = (-b * h + u * k) * side - curve * s;
        if (abs(d) > f) continue;
        let light = d < 0 ? 1 : 0;
        if (q < 0.26) light--;
        if (d > f - 0.85 || q < 0.08) light = -1;
        if (d < 0.4 && d > -0.52 && q < 0.72) light = 2;
        if (d < -f + 0.85 && q > 0.32 && q < 0.73 && v >= 5) light = 2;
        dot(i, j, greens[clamp(v + light, 0, 8)]);
      }
  }
  const layers = [
    [56, 75, 31, 24, 1],
    [87, 70, 31, 35, 1],
    [129, 53, 33, 27, 1],
    [114, 93, 25, 18, 1],
    [49, 96, 24, 17, 2],
    [148, 46, 29, 18, 3],
    [176, 56, 18, 13, 3],
    [35, 75, 20, 18, 3],
    [58, 55, 25, 21, 4],
    [77, 82, 21, 14, 3],
    [121, 66, 24, 16, 3],
    [104, 42, 33, 23, 4],
    [133, 32, 20, 14, 4],
    [82, 35, 22, 15, 5],
    [55, 90, 16, 12, 4],
    [110, 90, 16, 11, 3],
    [98, 56, 18, 14, 4],
    [157, 40, 16, 12, 4],
    [117, 25, 16, 11, 5],
    [66, 44, 16, 11, 4],
    [27, 86, 12, 10, 4],
  ];
  const clumps = layers.map(([x, y, w, h, v], i) => {
    let rng = rand(178 * i + 943),
      r = () => rng(),
      tips = [];
    let img = sprite(104, 96, () => {
      let X = 52,
        Y = 48;
      for (let a = 0; a < TAU; a += 0.61) {
        let dx = w * 0.57 * cos(a),
          dy = h * 0.53 * sin(a);
        blob(X + dx, Y + dy, w * (0.29 + 0.09 * r()), h * (0.28 + 0.1 * r()), greens[max(0, v - 3)]);
      }
      blob(X, Y - 2, w * 0.78, h * 0.71, greens[max(1, v - 2)]);
      let sprays = [];
      for (let j = 0; j < (w * h) / 22; j++) {
        let a = 2.4 * j,
          d = sqrt(r()),
          dx = w * d * cos(a),
          dy = h * d * sin(a);
        sprays.push({ dx, dy, a, d, z: -dy / h - (0.45 * dx) / w + r() * 0.4 });
      }
      for (let { dx, dy, a, d, z } of sprays.sort((a, b) => a.z - b.z)) {
        let k = clamp(R(v - 1 + z * 1.6 + r() * 0.85), 1, 6);
        let dir = dx < 0 ? PI : 0,
          angle = dir + (dx < 0 ? -1 : 1) * (0.68 + (dy / h) * 0.94 + r() * 0.51);
        for (let j = -1; j <= 1; j++) {
          let l = 8 + 5 * r(),
            aa = angle + j * 0.89;
          blade(X + dx * 0.84, Y + dy * 0.84, aa, l, l * 0.32, k, 1.1);
        }
      }
      for (let j = 0; j < 5; j++) {
        let a = j * 1.39 + i,
          dx = cos(a) * w * 0.82,
          dy = sin(a) * h * 0.74;
        tips.push([dx, dy, a, 9 + 5 * r(), clamp(R(v + 0.7 - dy / h), 2, 6)]);
      }
    });
    return { x, y, img, tips };
  });
  function wind(t, x, y) {
    const a = t - x * 0.007 + y * 0.002;
    return 0.42 * sin(a * 2.2) + 0.25 * sin(a * 3.9) + 2.5 * pow(max(0, sin(a * 1.26)), 3);
  }
  function crownLayer(i, t, p, kick) {
    const { x, y, img, tips } = clumps[i],
      f = wind(t, x, y),
      b = kick * max(0, (x - 80) / 96);
    const X = R(x + f * (1.25 - y / 133) + b * 0.4),
      Y = R(y + sin(t * 2.2 + i) * 0.5 + f * 0.38 + b);
    draw(img, X - 52, Y - 48);
    for (let [dx, dy, a, l, v] of tips) {
      let twist = sin(t * 3.7 - a + i) * 0.1 + wind(t, x + dx, y + dy) * 0.09 + b * 0.07;
      blade(X + dx, Y + dy, a + twist, l, 3.7, v, 1);
      blade(X + dx, Y + dy, a + 0.91 + twist * 0.76, l * 0.83, 3, v - 1, 0.75);
    }
    if (i >= 7 && i % 2 === 0 && p > 0.012 && p < 0.48) {
      let q = p - (i % 5) * 0.014;
      if (q > 0) {
        g.globalAlpha = 1 - ease(q, 0.28, 0.41);
        blossom(X - 3, Y + 1, q, 0.43, true);
        g.globalAlpha = 1;
      }
    }
  }
  const meadow = sprite(232, 206, () => {
    let r = rand(41);
    for (let i = 0; i < 40; i++) {
      let x = 28 + r() * 112;
      if (x > 60 && x < 111) continue;
      let y = 180 + 6 * r();
      for (let j = 0; j < 3; j++) leaf(x, y, -2.9 + r() * 2.7, 3 + 8 * r(), 0.7 + r(), F(r() * 3) + 4);
    }
    for (let [x, y] of [
      [37, 174],
      [47, 166],
      [125, 174],
      [118, 180],
      [54, 178],
    ]) {
      line(x, y, x - 1, y + 5, leafP[3]);
      blob(x, y, 3, 1, "#fffadf");
      blob(x, y, 1, 3, "#fffadf");
      blob(x, y, 1, 1, "#fba32a");
    }
  });
  // Basket is drawn in two depth planes. Only the far lip goes behind the orange.
  const cane = palette("572e1b 83431f ae5d28 cf8034 e59d44 f6bb5b ffdf89");
  function rim(x, y, front) {
    for (let i = -31; i <= 31; i++) {
      let k = R(5 * sqrt(1 - (i / 31) ** 2)) * (front ? 1 : -1);
      box(x + i, y + k - 2, 1, 6, cane[0]);
      box(x + i, y + k - 1, 1, 4, cane[2]);
      for (let h = -1; h <= 1; h++) dot(x + i, y + k + h, cane[(i + h + 60) % 5 === 0 ? 2 : h < 0 ? 6 : 4]);
    }
  }
  function back(x, y) {
    blob(x, y, 31, 7, cane[0]);
    blob(x, y, 29, 6, "#84451f");
    blob(x, y + 1, 25, 4, "#643419");
    rim(x, y, false);
  }
  function front(x, y) {
    for (let j = 0; j < 23; j++) {
      let b = R(30 - j * 0.31);
      for (let i = -b; i <= b; i++) {
        let v = j + R(5 * sqrt(1 - (i / b) ** 2)),
          m = (i + 90 + (F(j / 4) % 2) * 4) % 8;
        let n = j % 4 === 3 ? 1 : m === 0 ? 2 : m == 1 ? 3 : j % 4 === 0 ? 5 : 4;
        if (i > b * 0.51) n--;
        if (i > 0 && i > b * 0.81) n--;
        if (i < -b * 0.85) n--;
        dot(x + i, y + v, abs(i) == b || j === 22 ? cane[0] : cane[clamp(n, 1, 6)]);
      }
    }
    rim(x, y, true);
    for (let a of [-21, 21]) {
      line(x + a, y + 2, x + a * 0.78, y + 22, cane[1], 3);
      line(x + a + 1, y + 3, x + a * 0.78 + 1, y + 21, cane[5]);
    }
  }
  const fruitColors = [
    palette("2c4821 426520 5b861f 78a42b 9bc232 bfd945 def17c fffdbc"),
    palette("80501a ad6b16 d7a317 eeba20 f9ce29 ffdf57 fff591 ffffe0"),
    palette("81280f b6360b db4b0c f56a0d ff8710 ffae1d ffd456 fffbc4"),
  ];
  const colorCache = new Map();
  function ramp(k) {
    let v = R(clamp(k, 0, 2) * 24);
    if (colorCache.has(v)) return colorCache.get(v);
    let a = v < 24 ? 0 : 1,
      f = v / 24 - a;
    let p = fruitColors[a].map(
      (c, i) =>
        "rgb(" +
        [1, 3, 5]
          .map((j) => R(mix(parseInt(c.slice(j, j + 2), 16), parseInt(fruitColors[a + 1][i].slice(j, j + 2), 16), f)))
          .join(",") +
        ")",
    );
    colorCache.set(v, p);
    return p;
  }
  function orange(cx, cy, r, phase = 1, angle = 0, shine = 0) {
    let rx = R(r),
      ry = R(r * (1.12 - 0.19 * smooth(r / 18))),
      cr = cos(angle),
      sr = sin(angle);
    for (let j = -ry; j <= ry; j++)
      for (let i = -rx; i <= rx; i++) {
        let x = i / (rx + 0.34),
          y = j / (ry + 0.34),
          d = x * x + y * y;
        if (d > 1) continue;
        let u = x * cr + y * sr,
          v = y * cr - x * sr,
          z = sqrt(1 - d),
          s = sin(49 * R(u * rx) + 115 * R(v * ry)) * sin(12 * R(u * rx) + 17 * R(v * ry));
        let k = clamp((phase - 0.6) * 5.65 + 0.32 * v + 0.17 * u + 0.11 * s + 0.09 * sin(u * 10 + v * 5), 0, 2);
        let p = ramp(k),
          L = 0.62 * z - 0.52 * x - 0.57 * y + s * 0.079;
        let index = clamp(F(2.25 + L * 3.5), 1, 5);
        if ((abs(i) + 1) ** 2 / (rx + 0.34) ** 2 + y * y > 1 || x * x + (abs(j) + 1) ** 2 / (ry + 0.34) ** 2 > 1)
          index = y + x < -0.25 ? 3 : 0;
        else if ((x + 0.45) ** 2 * 1.3 + (y + 0.54) ** 2 + s * 0.02 < 0.034) index = 7;
        else if ((x + 0.46) ** 2 + (y + 0.5) ** 2 < 0.115 && s > 0.0) index = 6;
        else if (s > 0.78 && z > 0.5) index++;
        if (shine > 0 && abs(x + y * 0.36 - (-1.6 + shine * 3.2)) < 0.14 && z > 0.45) index += 2;
        dot(cx + i, cy + j, p[min(7, index)]);
      }
  }
  function fruit(cx, cy, r, f, a = 0, gloss = 0) {
    let x = cx + sin(a) * r * 0.9,
      y = cy - cos(a) * r * 0.9;
    orange(cx, cy, r, f, a, gloss);
    let u = cos(a),
      v = sin(a);
    for (let t of [-1, 1])
      line(x, y, x + t * u * r * 0.35 - v * r * 0.11, y + t * v * r * 0.35 + u * r * 0.11, "#4c521c", r > 10 ? 2 : 1);
    if (r >= 6) {
      line(x, y, x + v * 4, y - u * 3, "#653e15", 1);
      leaf(x + v * 3, y - u * 3, a - 0.06, R(r * 0.78), r * 0.2, 5, -1);
    }
  }
  function petal(x, y, a, l, b) {
    let u = cos(a),
      v = sin(a);
    let m = R(l + b) + 1;
    for (let i = -m; i <= m; i++)
      for (let j = -m; j <= m; j++) {
        let along = i * u + j * v,
          side = -i * v + j * u;
        let d = ((along - l * 0.57) / (0.53 * l)) ** 2 + (side / max(0.8, b)) ** 2;
        if (d < 1) dot(x + i, y + j, side > b * 0.28 ? "#ebcf92" : along < 3 ? "#ffdf77" : "#fffef6");
        else if (d < 1 + (0.85 / min(b, l * 0.5)) * 2.2) dot(x + i, y + j, "#946539");
      }
  }
  function blossom(x, y, q, r = 1, focusTime = false) {
    let o = ease(q, 0.052, 0.165);
    if (q < 0.07) {
      let a = R(1 + r * ease(q, 0.002, 0.06) * 5);
      blob(x, y, a, a + 1, "#867c31");
      blob(x, y + 1, a - 1, a, "#fff8df");
      line(x - a, y - 1, x, y + 1, "#80a335");
      line(x, y + 1, x + a, y - 1, "#556c1e");
      return;
    }
    let count = 0;
    for (let i = 0; i < 5; i++) {
      let t = (q - (0.22 + [0.027, 0.0, 0.061, 0.036, 0.012][i])) / (focusTime ? 0.0013 : 0.132),
        a = (i * TAU) / 5 - 1.5,
        l = (6 + 5 * o) * r,
        b = (1.9 + 1.55 * o) * r;
      if (t < 0) {
        petal(x, y, mix(PI / 2, a < -0.8 ? a + TAU : a, o), l, b);
        count++;
      } else if (t < 1) {
        let px = x + cos(a) * l + sin(8 * t + i) * 6 * t + (0.8 - i) * 10 * t,
          py = y + sin(a) * l + 75 * t * t + 13 * t;
        petal(px, py, a + t * 6, 5, max(0.5, b * abs(cos(t * 10))) * (1 - t * 0.75));
      }
    }
    if (count) {
      blob(x, y, R(3 * r), R(3 * r), "#e59120");
      for (let i = 0; i < 7; i++) dot(x + cos((i * TAU) / 7) * 2, y + sin((i * TAU) / 7) * 2, "#ffea60");
    }
  }
  function star(x, y, r) {
    if (r <= 0) return;
    line(x - r, y, x + r, y, "#e69016");
    line(x, y - r, x, y + r, "#e69016");
    if (r > 1) blob(x, y, 1, 1, "#ffbf33");
    dot(x, y, "#fffece");
  }
  function bee(x, y, t) {
    let u = F(t * 16) % 2;
    blob(x - 1, y - 2, 2, 2 + u, "#91704c");
    blob(x - 1, y - 2, 1, 1 + u, "#fffbee");
    blob(x + 2, y - 3, 1 + u, 2, "#e4cc93");
    blob(x + 2, y - 3, 1, 1, "#fffef1");
    blob(x, y, 4, 2, "#613714");
    blob(x, y, 3, 1, "#ffbe21");
    box(x + 1, y - 1, 1, 3, "#512f1c");
    box(x - 3, y - 1, 2, 2, "#512f1c");
    dot(x - 3, y - 1, "#fff2c1");
  }
  const woodwork = sprite(232, 206, () => {
    branch(
      [
        [89, 126, 4],
        [103, 110, 3],
        [110, 105, 2],
        [118, 94, 1],
        [122, 79, 0],
      ],
      1,
    );
    branch(
      [
        [86, 128, 4],
        [68, 108, 2],
        [63, 101, 1],
        [59, 95, 0],
      ],
      1,
    );
    branch(
      [
        [87, 138, 4],
        [87, 126, 5],
        [92, 120, 3],
      ],
      1,
    );
    line(84, 125, 86, 132, wood[4]);
    line(89, 131, 86, 140, wood[2]);
    branch(
      [
        [98, 140, 2],
        [106, 136, 1],
        [116, 137, 0],
      ],
      1,
    );
    leaf(106, 136, -0.56, 13, 3, 4, -1);
    leaf(111, 136, 0.43, 11, 3, 5, 0);
    leaf(113, 102, -0.2, 15, 4, 4, -2);
    leaf(117, 95, -2.76, 14, 4, 3, 2);
    leaf(66, 105, -3.51, 14, 4, 4, -2);
    leaf(63, 100, -1.1, 9, 3, 5, 0);
  });
  function canopy(t, p, kick) {
    draw(lawn, 0, 0);
    for (let i = 0; i < 4; i++) crownLayer(i, t, p, kick);
    draw(trunk, 0, 0);
    for (let i = 4; i < clumps.length; i++) crownLayer(i, t, p, kick);
    draw(woodwork, 0, 0);
    for (let [x, y, d] of [
      [79, 120, -1],
      [108, 109, 1],
      [132, 82, 1],
      [61, 100, -1],
      [101, 63, 1],
      [39, 106, -1],
      [157, 58, 1],
      [92, 29, 1],
      [53, 69, -1],
    ]) {
      let w = wind(t, x, y),
        a = w * 0.086 + sin(t * 3 + x) * 0.09;
      let u = x + d * 10 + w * 0.85,
        v = y + sin(x) * 5 + w * 0.65;
      line(x, y, u, v, wood[1]);
      for (let k = 0; k < 3; k++)
        blade(u, v, (d < 0 ? PI : 0) + d * (-0.59 + k * 0.84 + a), 11 + k * 1.4, 3.9, 4 + (k % 2), 1);
    }
    // Sunlit bark on the west face, with a small recessed knot.
    for (let [x, y, X, Y, v] of [
      [80, 163, 77, 153, 4],
      [76, 151, 81, 137, 5],
      [79, 153, 82, 160, 2],
      [90, 156, 88, 145, 1],
      [87, 129, 95, 115, 4],
      [89, 128, 92, 122, 5],
      [81, 169, 67, 178, 5],
      [82, 174, 77, 181, 4],
      [87, 173, 82, 181, 2],
      [99, 160, 96, 149, 1],
      [95, 171, 104, 177, 4],
      [84, 132, 80, 146, 3],
    ]) {
      line(x, y, X, Y, wood[v]);
    }
    blob(86, 151, 3, 5, wood[2]);
    blob(86, 152, 2, 4, wood[4]);
    blob(86, 151, 2, 3, wood[1]);
    blob(86, 152, 1, 2, wood[2]);
    for (let [x, y] of [
      [81, 139],
      [79, 146],
      [90, 124],
      [103, 108],
      [76, 174],
      [87, 168],
      [56, 184],
      [113, 181],
      [98, 175],
    ]) {
      let a = wind(t, x, y);
      g.globalAlpha = 0.27 + 0.22 * sin(t * 2.3 + x);
      blob(x + a, y, 3, 1, "#ffdc77");
      box(x + 1 + a, y - 3, 2, 1, "#fff299");
    }
    g.globalAlpha = 1;
    for (let j = 0; j < 3; j++) {
      let q = ((t + j * 3.35) % 10) / 4.3;
      if (q >= 1) continue;
      let x = [35, 129, 52][j] + sin(q * 10) * 9 + q * 18,
        y = [93, 84, 102][j];
      g.globalAlpha = 1 - ease(q, 0.86, 1);
      blade(x, mix(y, 177, q), q * 6 + j, 8, 1 + abs(cos(q * 11)) * 2, 5, 0.7);
      g.globalAlpha = 1;
    }
    draw(meadow, 0, 0);
    for (let x of [24, 33, 51, 61, 114, 131, 139]) {
      let a = wind(t, x, 171) * 0.09;
      for (let j = 0; j < 3; j++) blade(x, 183 + sin(x) * 2, -2.53 + j * 0.74 + a, 6 + 4 * cos(j + x), 1.5, 4 + j, 0);
    }
  }
  const bx = 175,
    by = 165,
    ripeRadius = 6;

  const pile = [
    [0, 6],
    [-6, 6],
    [12, 5],
    [-4, -5],
  ];
  function groundFruit(x, y, a) {
    blob(x, y + 6, 7, 2, "#bc894b");
    fruit(x, y, ripeRadius, 1, a);
  }
  const stemLength = (r) => 6 + r * 0.9;
  function branchX(t) {
    const ft = F(t * 30) / 30;
    return 174 + R(sin(ft * 2.7) * 0.97 + sin(ft * 4) * 0.4);
  }
  function tree(t, p, mode, life, collected, hover) {
    target(scene);
    g.clearRect(0, 0, 232, 206);
    let ft = F(t * 30) / 30,
      done = mode === "done",
      drop = mode === "fall",
      ready = mode === "ready";
    canopy(t, p, drop && life > 0.14 ? 4 * sin((life - 0.14) * 19) * Math.exp(-4 * (life - 0.14)) : 0);
    let mass = ease(p, 0.23, 0.93),
      breeze = sin(ft * 2.7) * 0.97 + sin(ft * 4) * 0.4;
    let bend = mass * 9 + breeze,
      angle = 0.02 * sin(ft * 3.2);
    if (ready) {
      let a = F(life * 30) / 30;
      angle =
        0.21 * sin(5.4 * a) * (0.69 + 0.31 * cos(a * 2.7)) +
        0.065 * sin(10.8 * a) +
        0.12 * sin(a * 13) * Math.exp(-a * 2);
      bend += 1.35 * sin(a * 5.4 + 0.8) + 3 * sin(a * 13) * Math.exp(-a * 2);
    }
    if (done) bend = breeze;
    if (drop) {
      let s = life - 0.14;
      bend = s <= 0 ? mix(harvest.bend, 14, smooth(life / 0.14)) : breeze + 14 * cos(s * 20) * Math.exp(-s * 6);
      angle = mix(harvest.angle, -0.16, smooth(life / 0.14));
    }
    let x = branchX(t),
      y = R(81 + bend);
    branch(
      [
        [124, 90, 2],
        [140, 78, 3],
        [153, 72 + bend * 0.22, 2],
        [165, 74 + bend * 0.55, 2],
        [x, y, 1],
      ],
      1,
    );
    leaf(142, 77, -2.2, 13, 4, 4, 2);
    leaf(143, 77, 2.54, 13, 4, 4, -1);
    leaf(154, 73 + bend * 0.22, 2.26 + breeze * 0.07, 16, 4, 5, 1);
    leaf(162, 74 + bend * 0.55, -0.95 + breeze * 0.08, 17, 5, 5, -2);
    leaf(x - 3, y - 2, -0.22 + breeze * 0.08, 20, 5, 5, -3);
    leaf(x - 4, y - 3, 2.78 + breeze * 0.11, 15, 4, 4, 1);
    const r = R(mix(3, ripeRadius, ease(p, 0.231, 0.865))),
      len = stemLength(r);
    let cx = x - sin(angle) * len,
      cy = y + cos(angle) * len;
    let active = p > 0 && !done,
      airborne = drop && life >= 0.14;
    if (active && !airborne) {
      line(x, y, cx + r * 0.88 * sin(angle), cy - r * 0.88 * cos(angle), "#4d541d", 2);
      if (p < 0.418) {
        g.globalAlpha = 1 - ease(p, 0.335, 0.412);
        blossom(x, y + 8, p, 1.18, true);
        g.globalAlpha = 1;
      }
      if (p > 0.24) fruit(cx, cy, r, p, angle, ready ? clamp(((life % 3.6) - 0.09) / 0.6) : 0);
      if (p > 0.079 && p < 0.275) {
        let z = (((p - 0.079) * 1500) % 62) / 6;
        if (z < 1)
          bee(
            x + 11 + 56 * (1 - ease(z, 0, 0.38)) + 54 * ease(z, 0.7, 1) + sin(z * 17) * 3,
            y + 6 - 33 * (1 - ease(z, 0, 0.38)) + 35 * ease(z, 0.7, 1) + 4 * sin(z * 26),
            ft,
          );
      }
    }
    if (ready) {
      for (let i = 0; i < 3; i++) {
        let a = [-2.46, -0.53, 2.35][i],
          phase = (life + i * 0.72) % 2.16;
        star(
          cx + cos(a) * (ripeRadius + 6 + phase * 3),
          cy + sin(a) * (ripeRadius + 6 + phase * 3),
          R(max(0, sin((phase * PI) / 0.66)) * (hover ? 5 : 3)) * (phase < 0.66),
        );
      }
    }
    const item = model,
      spill = drop && harvest.spill;
    let impact = life - (spill ? 0.46 : 0.57),
      kick = drop && impact > 0 ? Math.exp(-impact * 6) * sin(impact * 26) : 0;
    let X = bx + R(kick * 2),
      Y = by + R(kick * 4);
    basketPart(back, X, Y);
    let pre = collected - (drop && !spill && impact >= 0 ? 1 : 0);
    let stack = pile;
    for (const a of item.visitor.basket(pre).slice().sort((a,b) => a.y - b.y)) {
      fruit(X + a.x - 259, Y + a.y - 180, ripeRadius, 1, a.angle);
    }
    const lifted = item.visitor.underRim();
    if (lifted) fruit(lifted.x - 84, lifted.y - 15, ripeRadius, 1, lifted.angle);
    if (airborne && !spill) {
      let [ex, ey] = stack[min(3, pre)],
        dest = X + ex,
        rest = (min(3, pre) - 2) * 0.33;
      let u = clamp((life - 0.14) / 0.43),
        end = Y + ey,
        rot = 0.5;
      if (impact < 0) {
        cx = harvest.launchX + (dest - harvest.launchX) * u - 5 * u * (1 - u);
        cy = harvest.launchY + (end - harvest.launchY) * u * u;
        rot = -0.16 + u * 0.66;
      } else {
        let hop = impact < 0.26 ? impact / 0.26 : (impact - 0.26) / 0.14;
        let h = impact < 0.26 ? 12 : 4;
        cx = dest + 6 * sin(impact * 18) * Math.exp(-impact * 6);
        cy = end - (hop < 1 ? 4 * h * hop * (1 - hop) : 0);
        rot = rest + (0.5 - rest) * cos(impact * 15) * Math.exp(-impact * 5);
      }
      fruit(cx, cy, ripeRadius, 1, rot);
    }
    basketPart(front, X, Y);
    for (const x of item.drops) {
      if (x !== item.visitor.hiddenSlot()?.drop) groundFruit(x, item.visitor.dropY(x), -0.36);
    }
    item.ground.forEach((n, i) => {
      if (n > Number(item.visitor.hiddenSlot() === i)) groundFruit(...spots[i], -0.36);
    });
    if (spill && airborne) {
      const [dx, dy] = spots[harvest.slot],
        dir = Math.sign(dx - bx),
        contact = bx + dir * 9,
        top = 139;
      let a = clamp((life - 0.14) / 0.32),
        q = clamp(impact / 0.52),
        v = clamp((impact - 0.52) / 0.62);
      let x = mix(harvest.launchX, contact, a),
        y = mix(harvest.launchY, top, a * a);
      if (impact >= 0) {
        const landing = dx - dir * min(9, abs(dx - contact) * 0.18);
        x = mix(contact, landing, q) + (dx - landing) * (1 - (1 - v) ** 2);
        y = mix(top, dy, q) - 126 * q * (1 - q);
        if (v > 0) {
          let h = v < 0.58 ? v / 0.58 : (v - 0.58) / 0.42;
          y -= 4 * h * (1 - h) * (v < 0.58 ? 11 : 3);
        }
        blob(x, dy + 6, 4 + R(q * 3), 2, "#c79250");
      }
      let rest = harvest.slot % 2 ? 0.44 : -0.65;
      fruit(x, y, ripeRadius, 1, mix(-0.16, rest + dir * TAU, a * 0.16 + q * 0.62 + v * 0.22));
    }
    effects = effects.filter((e) => t - e.t < 0.56);
    for (let e of effects) {
      const q = clamp((t - e.t) / 0.56);
      g.globalAlpha = 1 - ease(q, 0.5, 1);
      fruit(e.x + sin(q * PI) * (e.j - 1) * 5, e.y - 14 - 34 * q, ripeRadius, 1, q * 0.7);
      g.globalAlpha = 1;
    }
    if (drop && !spill && impact >= 0) {
      for (let i = 0; i < 8; i++) {
        let z = impact - 0.035 * i;
        if (z < 0 || z > 0.65) continue;
        star(
          X + (i % 2 ? 1 : -1) * (16 + z * (18 + i * 2)),
          Y - 10 - 64 * z + 85 * z * z - (i % 3) * 4,
          R((1 - z / 0.65) * 2),
        );
      }
      if (impact > 0.19) {
        let z = clamp((impact - 0.19) / 1.05);
        g.globalAlpha = 1 - ease(z, 0.77, 1);
        let h = 128 - R(12 * ease(z, 0, 0.78));
        fruit(X - 11, h, 6, 1);
        box(X, h, 7, 2, "#8d410e");
        box(X + 3, h - 3, 2, 8, "#8d410e");
        box(X + 12, h - 4, 2, 10, "#8d410e");
        box(X + 10, h - 3, 2, 2, "#8d410e");
        box(X + 10, h + 5, 6, 1, "#8d410e");
        g.globalAlpha = 1;
      }
    }
    return { x: cx, y: cy, bend, angle };
  }
  const font = [
    "01110100011000110001100011000101110",
    "00100011000010000100001000010001110",
    "01110100010000100010001000100011111",
    "11110000010000101110000010000111110",
    "00010001100101010010111110001000010",
    "11111100001000011110000010000111110",
    "01110100001000011110100011000101110",
    "11111000010001000100010000100001000",
    "01110100011000101110100011000101110",
    "01110100011000101111000010000101110",
  ];
  const ink = "#552d19";
  function digits(c, time) {
    c.setAttribute("aria-label", time);
    target(c);
    g.clearRect(0, 0, c.width, c.height);
    [...time].forEach((ch, i) => {
      let x = [0, 36, 74, 94, 130][i];
      if (ch === ":") {
        for (let y of [8, 22]) box(x + 3, y, 7, 7, ink);
        return;
      }
      let pattern = font[+ch];
      for (let j = 0; j < 35; j++) if (pattern[j] === "1") box(x + 6 * (j % 5), F(j / 5) * 5, 7, 5, ink);
    });
  }
  function icon(c, name) {
    if (c.dataset.name === name) return;
    c.dataset.name = name;
    c.width = c.height = 32;
    target(c);
    if (name === "orange") {
      fruit(15, 19, 12, 1, -0.15);
      leaf(15, 6, -0.27, 13, 4, 5, -1);
    }
    if (name === "basket") {
      g.save();
      g.scale(0.47, 0.5);
      back(34, 25);
      front(34, 25);
      g.restore();
    }
    if (name === "bud" || name === "bloom") {
      leaf(14, 24, -2.9, 12, 3, 5, 1);
      leaf(14, 24, -0.32, 14, 4, 5, 2);
      blossom(15, 13, name === "bud" ? 0.064 : 0.18);
    }
    if (name === "leaf") {
      leaf(15, 20, -2.55, 15, 4, 5, 3);
      leaf(15, 20, -0.77, 19, 5, 5, -3);
      line(15, 20, 15, 27, "#648029", 2);
    }
    if (name === "green" || name === "gold" || name === "grow") {
      fruit(15, 18, name === "green" ? 7 : 11, name === "gold" ? 0.793 : 0.49, -0.12);
    }
  }

  function act(action, state, t) {
    if (action === "pick") {
      const len = stemLength(ripeRadius);
      harvest = {
        t,
        stock: state.basket,
        ground: state.ground,
        spill: state.basket >= 4,
        slot: state.ground.indexOf(min(...state.ground)),
        bend: tip?.bend ?? 9,
        angle: tip?.angle ?? 0,
        launchX: branchX(t + 0.14) + sin(0.16) * len,
        launchY: 81 + 14 + cos(0.16) * len,
      };
    } else {
      const n = action === "basket" ? state.basket : 1;
      for (let j = 0; j < n; j++) {
        const [x, y] = action === "basket" ? [bx + pile[j][0], by + pile[j][1]] : spots[action];
        effects.push({ x, y, j, t: t + j * 0.058 });
      }
    }
  }
  function frame(t, state, progress, hover, visitor) {
    const falling = harvest && t - harvest.t < 1.83;
    const mode = falling ? "fall" : state.ripe ? "ready" : "grow";
    if (mode !== previousMode) {
      since = t;
      previousMode = mode;
    }
    const life = falling ? t - harvest.t : t - since;
    const count = falling ? harvest.stock + Number(!harvest.spill && life >= 0.57) : state.basket;
    model = { visitor, drops: state.drops, ground: falling ? harvest.ground : state.ground };
    tip = tree(t, falling || state.ripe ? 1 : progress, mode, life, count, hover);
    return tip;
  }
  return { frame, act, digits, icon, drawOrange(canvas,x,y,angle) { target(canvas); fruit(x,y,ripeRadius,1,angle); } };
}
