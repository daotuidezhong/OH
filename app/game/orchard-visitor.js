// The approved animation uses a 400 x 228 stage. Translate to the clock's
// 232 x 206 grid without rescaling any sprite or moving the clock UI.
const { sin, cos, PI, round: R, abs, min, max, floor: F } = Math;
const cl = (x) => max(0, min(1, x)),
  ease = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  mix = (a, b, u) => a + (b - a) * u,
  E = (x, a, b) => ease((x - a) / (b - a));
const make = (width, height) =>
  Object.assign(document.createElement("canvas"), { width, height });
const LOOK = 1.3;
const BX = 259,
  GY = 200,
  origin = 84;
export function createVisitor(layer, orch, button, id, sheet, send) {
  const ctx = layer.getContext("2d"),
    image = new Image(),
    game = { pet: id },
    art = { [id]: image };
  image.src = sheet;
  let GX,
    src,
    source,
    offsetY = 15,
    targetFloor = 185,
    stop,
    T = 0,
    arrive,
    pet,
    fruit,
    jump,
    status,
    done = false,
    justTaken = false,
    started = false,
    loose = [],
    last,
    cycle,
    leave,
    beat = null,
    lastQ = -Infinity,
    puffs = [];
  const overlay = make(400, 228),
    og = overlay.getContext("2d");
  const unit = 46 / 256;
  // Fruit centres are above the ground. Keep the paws planted while the jaw
  // meets the stem, then follow the front edge of the meadow past the roots.
  const pickupHeight = 4;
  function floorAt(x, q) {
    const localX = x - origin;
    const path = 187 + 4.5 * E(localX, 14, 69) - 3 * E(localX, 121, 165);
    const dock = E(q, -2.4, -0.12) - E(q, 4.65, 8.8);
    return mix(path, targetFloor, dock);
  }

  // Measure the pads once per animation frame from the actual sprite sheet.
  // A raised paw casts a softer shadow than a planted paw.
  const contacts = new Map();
  function pads(row, frame) {
    const key = row * 4 + frame;
    if (contacts.has(key)) return contacts.get(key);
    const bottom = rigs[id][2];
    const swatch = make(256, 24).getContext("2d");
    swatch.drawImage(
      image,
      frame * 256,
      row * 256 + bottom - 17,
      256,
      24,
      0,
      0,
      256,
      24,
    );
    const pixels = swatch.getImageData(0, 0, 256, 24).data;
    const feet = [];
    let start = -1,
      low = 0;
    for (let x = 0; x <= 256; x++) {
      let y = 23;
      while (x < 256 && y >= 0 && pixels[(y * 256 + x) * 4 + 3] < 140) y--;
      if (x < 256 && y >= 0) {
        if (start < 0) start = x;
        low = max(low, y + 1);
      } else if (start >= 0) {
        if (x - start >= 5)
          feet.push({
            x: ((start + x) / 2 - 128) * unit,
            width: (x - start) * unit,
            bottom: bottom - 17 + low,
          });
        start = -1;
        low = 0;
      }
    }
    const base = max(...feet.map((f) => f.bottom), bottom);
    const result = { feet, base };
    contacts.set(key, result);
    return result;
  }

  function drawContact() {
    const { feet, base } = pads(pet.row, pet.frame);
    const air = pet.flee ? max(0, 200 - pet.y) : 0;
    const rise = pet.rig?.rise ?? 0;
    const width = pet.row === 6 ? 7 : pet.row === 5 || pet.row === 7 ? 13 : 17;
    function shade(x, y, w, h, opacity) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = "#48270e";
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, PI * 2);
      ctx.fill();
    }
    const px = R(pet.x),
      mid = px - 7 * rise;
    shade(mid, 200.4, width - 7 * rise, 2.1, 0.19 - air * 0.009);
    shade(mid, 200.2, (width - 7 * rise) * 0.76, 1.22, 0.12 - air * 0.008);
    for (const foot of feet) {
      const lift = (base - foot.bottom) * unit + air;
      const weight = pet.rig && foot.x > 0 ? 1 - rise : 1;
      if (weight <= 0 || lift > 3) continue;
      const x = px + foot.x;
      shade(
        x,
        200.22,
        foot.width * 0.67 + 0.4,
        1.02,
        (0.24 * weight) / (1 + lift),
      );
      shade(
        x,
        200,
        foot.width * 0.5,
        0.52,
        (0.55 * weight) / (1 + lift * lift * 3),
      );
    }
    ctx.globalAlpha = 1;
  }
  const rigs = {
    mitao: [
      83,
      170,
      242,
      177,
      151,
      231,
      158,
      158,
      138,
      205,
      "#f8aa4d",
      "#c67630",
      "#fff0cb",
    ],
    doubao: [
      81,
      144,
      225,
      174,
      124,
      237,
      127,
      151,
      111,
      184,
      "#fffaf0",
      "#d8c0a0",
      "#fffdf9",
    ],
    xueqiu: [
      82,
      136,
      208,
      171,
      113,
      236,
      110,
      151,
      103,
      171,
      "#fffaf5",
      "#d4bfa6",
      "#fffdfa",
    ],
  };
  function rotated(x, y, a, dx, dy) {
    return [x + cos(a) * dx - sin(a) * dy, y + sin(a) * dx + cos(a) * dy];
  }
  function reachPose(q) {
    const [hx, hy, base, nx, ny, mx, my, l, top, belly, coat, shadow, toe] =
      rigs[game.pet];
    const p = (a, b) => E(q, a, b),
      rise = p(0.3, 1.34) - p(3.64, 4.59),
      lean = p(1.49, 2.45) - p(2.8, 3.47);
    const push = p(0.01, 0.29) - p(0.31, 0.62),
      land = p(4.31, 4.62) - p(4.64, 4.92);
    let hipX =
        stop - 4 * (1 - p(0.04, 0.64)) - 12 * p(3.65, 4.54) + (hx - 128) * unit,
      hipY = 200 + (hy - base) * unit;
    const angle = 0.065 * (push + land) - 0.97 * rise + 0.21 * lean;
    const head = -0.405 * rise + 0.73 * lean - 0.08 * push;
    const [ox0, oy0] = rotated(
      hipX,
      hipY,
      angle,
      (nx - hx) * unit,
      (ny - hy) * unit,
    );
    const ox = ox0 + 1.2 * rise,
      oy =
        oy0 +
        1.25 * lean -
        (game.pet === "mitao" ? 1.85 : game.pet === "doubao" ? 0.55 : 1.35) *
          rise;
    const mouth = rotated(ox, oy, head, (mx - nx) * unit, (my - ny) * unit);
    return {
      hx,
      hy,
      base,
      nx,
      ny,
      l,
      top,
      belly,
      coat,
      shadow,
      toe,
      hipX,
      hipY,
      angle,
      head,
      ox,
      oy,
      mouth,
      q,
      rise,
      push,
      land,
      p,
    };
  }
  const posed = make(300, 208),
    pg = posed.getContext("2d");
  function drawBraced(r, dx, dy) {
    pg.setTransform(4, 0, 0, 4, -784, -600);
    pg.clearRect(196, 150, 75, 52);
    pg.imageSmoothingEnabled = true;
    pg.imageSmoothingQuality = "high";
    brace(r, pg);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(posed, 196 + dx, 150 + dy, 75, 52);
  }
  function brace(r, ctx) {
    const {
      hx,
      hy,
      nx,
      ny,
      l,
      top,
      belly,
      coat,
      shadow,
      toe,
      hipX,
      hipY,
      angle,
      head,
      ox,
      oy,
      q,
      rise,
      p,
    } = r;
    const outline = "#442817";
    function piece(x, y, a, cx, cy, path) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.scale(unit, unit);
      ctx.translate(-cx, -cy);
      ctx.clip(new Path2D(path));
      ctx.drawImage(art[game.pet], 0, 1024, 256, 256, 0, 0, 256, 256);
      ctx.restore();
    }
    function oval(x, y, w, h, c, a = 0) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, a, 0, PI * 2);
      ctx.fill();
    }
    function arm(far) {
      let t = far
        ? p(0.27, 1.04) - p(3.72, 4.37)
        : p(0.43, 1.29) - p(3.53, 4.25);
      let [sx, sy] = rotated(
        hipX,
        hipY,
        angle,
        far ? 13.6 : 12.4,
        far ? 1 : 1.2,
      );
      let tx = mix(
          stop - 4 * (1 - p(0.04, 0.64)) - 12 * p(3.65, 4.54) + (far ? 5 : 11),
          far ? 243.5 + (stop - 235) * 0.6 : 238 + (stop - 235) * 0.6,
          t,
        ),
        ty = mix(198.4, far ? 184 : 186, t) - 4.1 * sin(t * PI);
      let ex = mix(sx, tx, 0.46) - 1.9,
        ey = mix(sy, ty, 0.51) + 2.1;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let [c, w] of [
        [outline, 5.1],
        [far ? shadow : coat, 4.1],
      ]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(ex, ey, tx, ty);
        ctx.stroke();
      }
      if (!far) {
        oval(sx, sy, 2.94, 3.26, coat);
        if (game.pet === "mitao") {
          oval(sx + 0.1, sy + 1.3, 1.32, 0.48, "#dc8132", -0.3);
          oval(sx + 0.3, sy + 2.6, 0.98, 0.35, "#e18a37", -0.32);
        }
      }
      oval(tx, ty, 2.8, 2.05, outline);
      oval(tx, ty - 0.15, 2.32, 1.7, far ? "#efd8b7" : toe);
      oval(tx + 0.48, ty + 0.74, 0.18, 0.64, "#bd8c63");
    }
    let tailTop = top - 9;
    piece(
      hipX,
      hipY,
      0.16 * sin(3 * q) - 0.16 * rise,
      hx,
      hy,
      "M0 0H98V" + tailTop + "L90 " + hy + "H0Z",
    );
    let step = p(3.68, 4.48);
    piece(
      hipX,
      hipY,
      0.24 * sin(PI * step),
      hx,
      hy,
      "M0 " + (hy - 13) + "H77V256H0Z",
    );
    piece(
      hipX,
      hipY,
      -0.22 * sin(PI * step),
      hx,
      hy,
      "M76 " + (hy - 13) + "H117V256H76Z",
    );
    arm(true);

    piece(
      hipX,
      hipY,
      angle,
      hx,
      hy,
      "M44 " +
        (top + 22) +
        "L82 " +
        (top - 12) +
        "H" +
        l +
        "L" +
        (nx + 18) +
        " " +
        ny +
        "L" +
        (nx + 5) +
        " " +
        (belly - 17) +
        "L143 " +
        (belly + 8) +
        "H115L73 " +
        (hy + 19) +
        "Z",
    );
    oval(hipX - 1, hipY + 1, 2.5, 2.6, coat);
    let [cx, cy] = rotated(hipX, hipY, angle, 11, -0.3);
    ctx.lineCap = "round";
    for (let [c, w] of [
      [outline, 10.25],
      [coat, 9.5],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ox, oy);
      ctx.stroke();
    }
    oval(cx, cy, 5.25, 5.15, coat, angle);
    arm(false);
    piece(
      ox,
      oy,
      head,
      nx,
      ny,
      "M" +
        (l + 1) +
        " 0H256V" +
        (ny + 25) +
        "H" +
        (nx - 4) +
        "L" +
        (l - 4) +
        " " +
        (ny - 5) +
        "Z",
    );
  }

  function insideRim() {
    return !!(fruit && pet?.rig && pet.q < 3.54);
  }
  const nodParts = {
    mitao: {
      pivot: [157, 153],
      mouth: [231, 158],
      mask: "M153 0H256V165L203 167L176 165L151 146Z",
    },
    doubao: {
      pivot: [154, 131],
      mouth: [238, 128],
      mask: "M150 0H256V140L207 143L171 142L150 121Z",
    },
    xueqiu: {
      pivot: [154, 119],
      mouth: [235, 117],
      mask: "M150 0H256V129L207 133L172 131L150 108Z",
    },
  };
  function nodPose(amount) {
    const {
        pivot: [px, py],
        mouth: [mx, my],
        mask,
      } = nodParts[game.pet],
      base = pads(4, 0).base;
    const dx = mx - px,
      dy = my - py;
    const theta =
      amount *
      (Math.asin((base - py - (7 + pickupHeight) / unit) / Math.hypot(dx, dy)) -
        Math.atan2(dy, dx));
    const [mouthX, mouthY] = rotated(px, py, theta, dx, dy);
    return {
      px,
      py,
      theta,
      base,
      mask,
      mx: (mouthX - 128) * unit,
      my: (mouthY - base) * unit,
    };
  }
  function drawNod(pose) {
    const { px, py, theta, base, mask } = pose;
    ctx.translate(R(pet.x) - 128 * unit, R(pet.y) - base * unit);
    ctx.scale(unit, unit);
    const stamp = () =>
      ctx.drawImage(art[game.pet], 0, 1024, 256, 256, 0, 0, 256, 256);
    ctx.save();
    ctx.clip(new Path2D("M0 0H256V256H0Z" + mask), "evenodd");
    stamp();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      px - 25,
      { mitao: 142, doubao: 112, xueqiu: 104 }[game.pet],
      39,
      35,
    );
    ctx.clip();
    stamp();
    ctx.restore();
    ctx.translate(px, py);
    ctx.rotate(theta);
    ctx.translate(-px, -py);
    ctx.clip(new Path2D(mask));
    ctx.beginPath();
    ctx.rect(149 + 9 * theta, 0, 107, 256);
    ctx.clip();
    stamp();
  }

  function renderPet() {
    let { x, y, row, frame, angle } = pet;
    // Pixel games move sprites in whole pixels of the world grid. Snap the cat
    // and whatever it carries by the same amount so the fruit never slips.
    const dx = R(x) - x,
      dy = R(y) - y;
    const prize = fruit && { ...fruit, x: fruit.x + dx, y: fruit.y + dy };
    // Facing the player, the prize hangs in front of the chest, not behind it.
    const facing = !pet.rig && !pet.nod && row >= 5 && row <= 7;
    ctx.save();
    ctx.scale(3, 3);
    ctx.translate(-origin, -R(offsetY));
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (fruit && !pet.rig && !facing) {
      og.clearRect(0, 0, 400, 228);
      orch.drawOrange(overlay, prize.x, prize.y, prize.angle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(overlay, 0, 0);
      ctx.imageSmoothingEnabled = true;
    }
    if (pet.nod) {
      drawNod(pet.nod);
    } else if (pet.rig) drawBraced(pet.rig, dx, dy);
    else {
      ctx.translate(x + dx, y + dy);
      ctx.rotate(angle);
      ctx.scale(pet.sx ?? 1, pet.sy ?? 1);
      ctx.drawImage(
        art[game.pet],
        frame * 256,
        row * 256,
        256,
        256,
        -23,
        -pads(row, frame).base * unit,
        46,
        46,
      );
    }
    ctx.restore();
    if (fruit && ((pet.rig && !insideRim()) || facing)) {
      og.clearRect(0, 0, 400, 228);
      orch.drawOrange(overlay, prize.x, prize.y, prize.angle);
      ctx.drawImage(overlay, 0, 0);
    }
    ctx.restore();
  }

  const dt = 1 / 120,
    diameter = 12.65,
    gravity = 420;
  let pileBodies = [],
    sourceBody,
    carried,
    activeTime = 0,
    remainder = 0;
  function body(id, x, y, angle = 0) {
    return { id, x, y, vx: 0, vy: 0, angle, omega: 0 };
  }
  function surface(x) {
    return 186.35 - 0.011 * (x - BX) ** 2;
  }
  function impact(a, b, fixed = false) {
    let dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy);
    if (d >= diameter) return;
    let nx = d ? dx / d : 1,
      ny = d ? dy / d : 0,
      w = fixed ? 1 : 0.5;
    let shift = (diameter - d) * w;
    a.x -= nx * shift;
    a.y -= ny * shift;
    if (!fixed) {
      b.x += nx * shift;
      b.y += ny * shift;
    }
    let approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (approach <= 0) return;
    let impulse = approach * w * (approach > 12 ? 1.23 : 1);
    a.vx -= nx * impulse;
    a.vy -= ny * impulse;
    if (!fixed) {
      b.vx += nx * impulse;
      b.vy += ny * impulse;
    }
  }
  function bounds(a, inside) {
    let L = inside ? BX - 14 : 7,
      H = inside ? BX + 14 : 393;
    if (a.x < L) {
      a.x = L;
      a.vx = Math.abs(a.vx) * 0.28;
    }
    if (a.x > H) {
      a.x = H;
      a.vx = -Math.abs(a.vx) * 0.28;
    }
    let floor = inside ? surface(a.x) : GY;
    if (a.y < floor) return;
    let slope = inside ? -0.022 * (a.x - BX) : 0;
    let k = 1 / Math.hypot(1, slope),
      nx = slope * k,
      ny = -k;
    let speed = -(a.vx * nx + a.vy * ny);
    a.y = floor;
    if (speed > 0) {
      let j = speed * (speed > 14 ? 1.32 : 1);
      a.vx += nx * j;
      a.vy += ny * j;
    }
  }
  function solve(list, inside, blocker) {
    for (let a of list) {
      a.vy += gravity * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
    }
    for (let pass = 0; pass < 10; pass++) {
      for (let i = 0; i < list.length; i++) {
        let a = list[i];
        for (let j = i + 1; j < list.length; j++) impact(a, list[j]);
        if (blocker) impact(a, blocker, true);
        bounds(a, inside);
      }
    }
    for (let a of list) {
      let grounded = a.y >= (inside ? surface(a.x) : GY) - 0.06;
      if (grounded) {
        a.vx *= Math.exp(-(inside ? 4.9 : 7) * dt);
        a.omega = a.vx / 6.5;
        if (!inside && abs(a.vx) < 0.4 && abs(a.vy) < 0.4) {
          a.drop = false;
          a.vx = a.vy = a.omega = 0;
        }
      } else a.omega = mix(a.omega, a.vx / 6.5, 0.08);
      a.angle += a.omega * dt;
    }
  }
  function simulate(delta) {
    remainder += delta;
    while (remainder >= dt - 1e-9 && activeTime > 0) {
      remainder -= dt;
      activeTime -= dt;
      let block = null;
      if (held && src === "basket" && lastQ < 4.28 && fruit) {
        block = {
          ...fruit,
          vx: max(-36, min(36, (fruit.x - carried.x) / dt)),
          vy: max(-36, min(36, (fruit.y - carried.y) / dt)),
        };
        carried.x = fruit.x;
        carried.y = fruit.y;
      }
      solve(pileBodies, true, block);
      solve(loose, false);
    }
    if (activeTime <= 0) remainder = 0;
  }

  // Pixel-game pacing. The poses below were authored on one even clock, which
  // plays every move at the same eased speed and reads as a puppet. Replay
  // them the way sprite animators time a gag instead: snap through the
  // in-betweens, hold the key poses, and freeze for a beat on the grab.
  // Each step runs the pose clock q up to a mark at a rate, or holds it.
  function timeline() {
    const steps = [],
      peek = (origin + 58 - stop) / 19;
    // On a long walk in, stop once and glance at the player before the heist.
    if (peek < -1.2) steps.push([peek, 1], ["peek", 0.62]);
    steps.push([0, 1]);
    if (src === "basket")
      steps.push([0.3, 1], [1.34, 2.4], [2.45, 1.3]); // crouch, pop up, lean in
    else steps.push([0.55, 2.5], [2.45, 1.9]); // settle, dip the head
    steps.push(
      ["grab", 0.1], // hit-stop as the jaw closes
      [3.82, 1.5],
      [5.03, 1.75], // back on four paws
      [6.2, 4.6], // whip round...
      // ...face the player with the prize. Quick moves, slow tells: this
      // stop is the player's clearest chance to notice the thief and tap it.
      ["look", LOOK],
      [7.95, 4.6],
      // Tiptoe off: brisk little steps, but slow enough to catch.
      [Infinity, 1.3],
    );
    return steps;
  }
  function clock(t) {
    let q = -arrive,
      at = 0;
    for (const [to, rate] of timeline()) {
      if (typeof to === "string") {
        if (t < at + rate) return { q, beat: to, held: t - at };
        at += rate;
      } else if (to > q) {
        const span = (to - q) / rate;
        if (t < at + span) return { q: q + (t - at) * rate, beat: null };
        at += span;
        q = to;
      }
    }
  }
  // Effects are tiny hand-drawn pixel stamps, stepped like sprite frames.
  function emit(kind, x, y, vx = 0) {
    puffs.push({ kind, x, y, vx, t: T });
  }

  function position() {
    pet = null;
    fruit = null;
    if (status === "flee") {
      // Startle hop in place (stretch), land (squash, dust), then bolt.
      let u = T - jump.t,
        hop = cl(u / 0.2),
        squash = u >= 0.2 && u < 0.29 ? sin((PI * (u - 0.2)) / 0.09) : 0,
        dash = max(0, u - 0.26),
        x = jump.x - 236 * dash;
      offsetY = mix(jump.offsetY, 200 - floorAt(x, -3), E(u, 0, 0.29));
      if (x < origin - 25) {
        status = "safe";
        return;
      }
      if (u >= 0.2 && !jump.landed) {
        jump.landed = true;
        emit("dust", x - 6, 200, -9);
        emit("dust", x + 6, 200, 9);
      }
      if (dash > 0 && dash - (jump.puffed ?? -1) >= 0.09) {
        jump.puffed = dash;
        emit("dust", x + 8, 200, 14);
      }
      const stretch = 0.16 * sin(PI * hop) * (u < 0.2);
      pet = {
        x,
        y: u < 0.2 ? 200 - 8 * sin(PI * hop) : 200 - 2 * abs(sin(dash * PI * 7)),
        flee: true,
        row: [4, 5, 6, 7, 0][R(mix(jump.turn, 1, E(u, 0, 0.2)) * 4)],
        frame: u < 0.2 ? 1 : F(dash * 20) % 4,
        angle: 0,
        sx: 1 - stretch * 0.5 + 0.14 * squash + 0.05 * (dash > 0),
        sy: 1 + stretch - 0.2 * squash,
      };
      return;
    }
    if (done) return;
    const now = clock(T),
      // Key poses advance on twos (12 drawings a second), like hand-made frames.
      pose = clock(F(T * 12) / 12).q;
    let q = now.q,
      B = src === "basket",
      p = (a, b) => E(q, a, b);
    const crossed = (mark) => lastQ < mark && q >= mark;
    beat = now.beat;
    let turn = cl((q - 5.03) / 2.92),
      j = R(turn * 4),
      row = [4, 5, 6, 7, 0][j];
    let rise = B ? p(0.04, 1.15) - p(3.82, 4.89) : 0,
      dip = p(1.23, 2.45) - p(2.94, 3.68);
    let angle = B
      ? -0.69 * rise + (game.pet === "mitao" ? 0.18 : 0.32) * dip
      : 0;
    let x =
      stop -
      (B && q < 0 ? 4 : 0) +
      19 * min(q, 0) -
      (B ? 12 * p(3.65, 4.54) + 4 * p(4.64, 5.15) : 5 * p(3.84, 5.02)) -
      10 * max(0, q - 7.95) -
      2 * sin(PI * turn);
    let y = 200 + -10 * rise + 1.5 * dip - 2 * dip * !B;
    if (!B) y = 200;
    let frame =
      (F(
        q < 0
          ? q * 6
          : q < 3.82
            ? 0
            : q < 5.03
              ? (q - 3.82) * 3.32
              : q < 7.95
                ? turn * 12
                : (q - 7.95) * 7,
      ) +
        12000) %
      4;
    status =
      q < 0
        ? "walk"
        : q < 2.45
          ? "paw"
          : q < 4.85
            ? "take"
            : q < 7.95
              ? "turn"
              : "carry";
    if (beat === "peek") {
      row = 5;
      frame = 1;
    }
    if (beat === "look") frame = 2;
    // A trotting thief bobs a pixel on each passing step.
    if (status === "carry" && frame % 2 === 0) y -= 1;
    if (crossed(7.95)) emit("dust", x + 7, 200, 10);
    if (B && crossed(4.5)) emit("dust", x + 11, 200, 6);
    if (q >= 2.45 && !held) {
      let list = B ? pileBodies : loose,
        index = list.indexOf(sourceBody);
      if (index < 0) {
        done = true;
        status = "safe";
        return;
      }
      carried = list.splice(index, 1)[0];
      carried.startX = carried.x;
      carried.startY = carried.y;
      justTaken = true;
      emit("spark", carried.x, carried.y - 4);
      send({ type: "take", source });
      held = true;
      activeTime = 4.8;
    }
    if (q >= leave) {
      held = false;
      done = true;
      send({ type: "escape" });
      return;
    }
    if (held) {
      let a = [19, 12, 0, -12, -19][j],
        b = (
          game.pet === "mitao"
            ? [-15, -14, -14, -14, -15]
            : game.pet === "doubao"
              ? [-20, -19, -19, -19, -20]
              : [-21, -20, -20, -20, -21]
        )[j];
      b += frame === 0 ? 0 : 0.8;
      let ang = 0.17 * sin((q - 2.45) * 4.8) * p(2.45, 3.2);
      let grip = p(2.45, 3.57);
      fruit = {
        x: mix(
          B ? 245 : GX,
          x + a * cos(angle) - b * sin(angle) - 5 * sin(ang),
          grip,
        ),
        y: mix(
          B ? 176 : GY,
          y +
            a * sin(angle) +
            b * cos(angle) +
            5.6 +
            (244 - pads(row, frame).base) * unit,
          grip,
        ),
        angle: ang,
      };
    }
    let rig = B && q >= 0 && q < 4.64 ? reachPose(pose) : null;
    if (rig) {
      x = stop - 4 * (1 - rig.p(0.04, 0.64)) - 12 * rig.p(3.65, 4.54);
      y = 200 - 10 * rig.rise;
      if (held) {
        let k = p(2.45, 2.86);
        fruit = {
          x: mix(carried.startX, rig.mouth[0], k),
          y: mix(carried.startY, rig.mouth[1] + 7.5, k),
          angle: 0,
        };
      }
    }
    let nod = null;
    if (!B && q >= 0 && q < 3.82) {
      let amount = E(pose, 0.55, 2.45) - E(pose, 2.9, 3.79);
      nod = nodPose(amount);
      if (held) {
        const a = -0.36 * amount;
        fruit = {
          x: x + nod.mx + 3 * amount,
          y: y + nod.my + 5.6 + 1.4 * amount,
          angle: a,
        };
      }
    }
    if (!B && held && q >= 3.82 && q < 4.22) {
      const u = p(3.82, 4.22),
        head = nodPose(0);
      fruit.x = mix(x + head.mx, fruit.x, u);
      fruit.y = mix(y + head.my + 5.6, fruit.y, u);
      fruit.angle *= u;
    }
    offsetY = 200 - floorAt(x, q);
    lastQ = q;
    pet = { x, y, turn, row, q, frame, angle, rise, rig, nod, beatTime: now.held };
  }
  let held = false;
  function fright() {
    if (!pet || done) return;
    jump = { x: pet.x, t: T, turn: pet.turn, offsetY };
    done = true;
    status = "flee";
    if (held) {
      let item = Object.assign(carried, {
        x: max(origin + 6, min(origin + 226, fruit.x)),
        y: fruit.y + 15 - offsetY,
        angle: fruit.angle,
        from: fruit.y,
        t: T,
        drop: true,
        vx: 0,
        vy: 0,
        omega: 0,
      });
      activeTime = 4;
      send({ type: "drop", x: item.x - origin });
      loose.push(item);
      held = false;
      fruit = null;
    }
    position();
  }

  function basket(count) {
    // React commits the inventory change after this animation frame.
    // Keep the three remaining bodies and their velocities through that handoff.
    if (justTaken && src === "basket") return pileBodies;
    if (pileBodies.length !== count) {
      const xs = [[], [0], [-6, 6], [-13, 0, 13], [-13, 0, 13, -4]][count];
      pileBodies = xs.map((x, i) => body(i, BX + x, i === 3 ? 168 : 183));
      for (let i = 0; i < 300; i++) solve(pileBodies, true);
      pileBodies.forEach((a, i) => {
        a.angle = [0, -0.31, 0.47, 0.22][i];
        a.vx = a.vy = a.omega = 0;
      });
      if (src === "basket" && !held) sourceBody = pileBodies[0];
    }
    return pileBodies;
  }
  function begin(state, spots) {
    const options = state.ground.flatMap((n, i) => (n ? [i] : []));
    for (const drop of state.drops) options.push({ drop });
    source =
      state.basket && (!options.length || Math.random() < 0.5)
        ? "basket"
        : options[Math.floor(Math.random() * options.length)];
    if (source == null) return;
    started = true;
    send({ type: "visit" });
    src = source === "basket" ? "basket" : "ground";
    if (src === "basket") {
      sourceBody = basket(state.basket)[0];
      stop = 235 + sourceBody.x - 248;
      targetFloor = 185;
    } else {
      const [x, y] =
        typeof source === "number" ? spots[source] : [source.drop, 185];
      GX = origin + x;
      targetFloor = y + pickupHeight;
      sourceBody = body(0, GX, GY);
      loose = [sourceBody];
      stop = GX - nodPose(1).mx - 3;
    }
    arrive = (stop - origin + 27) / 19;
    leave = 7.95 + (stop - (src === "basket" ? 16 : 5) - origin + 26) / 10;
    lastQ = -Infinity;
  }
  function clear() {
    if (held) send({ type: "cancel" });
    held = started = done = false;
    T = activeTime = remainder = 0;
    pet = fruit = jump = status = source = carried = beat = null;
    loose = [];
    puffs = [];
    button.hidden = true;
    ctx.clearRect(0, 0, layer.width, layer.height);
  }
  function advance(ms, state, spots, falling) {
    justTaken = false;
    const delta = last == null ? 0 : min(0.1, (ms - last) / 1000);
    last = ms;
    if (
      state.phase !== "break" ||
      state.status === "idle" ||
      cycle !== state.totalCycles
    ) {
      if (started) clear();
      cycle = state.totalCycles;
    }
    const left = state.endsAt - Date.now();
    const running =
      state.phase === "break" &&
      state.status === "running" &&
      left > 0 &&
      left <= 300000;
    button.disabled = !running;
    if (!running || document.hidden) return;
    if (
      !started &&
      state.catAt >= 0 &&
      300000 - left >= state.catAt &&
      left > 45000 &&
      !falling &&
      image.naturalWidth
    )
      begin(state, spots);
    if (!started) return;
    if (!held && !done) {
      const available =
        src === "basket"
          ? state.basket
          : typeof source === "number"
            ? state.ground[source]
            : state.drops.includes(source.drop);
      if (!available) {
        if (pet) fright();
        else done = true;
      }
    }
    if (falling && !held && !done) return;
    if (!held && !done && src === "basket" && clock(T).q < 0) {
      const nextStop = 235 + basket(state.basket)[0].x - 248;
      const shift = nextStop - stop;
      stop = nextStop;
      arrive += shift / 19;
      leave += shift / 10;
    }
    for (let remaining = delta; remaining > 1e-8; remaining -= dt) {
      const step = min(dt, remaining);
      T += step;
      position();
      simulate(step);
    }
  }
  function draw() {
    ctx.clearRect(0, 0, layer.width, layer.height);
    button.hidden = !pet || done;
    if (!pet) return;
    button.style.left = ((pet.x - origin) / 232) * 100 + "%";
    button.style.top = ((pet.y - offsetY - 17) / 206) * 100 + "%";
    ctx.save();
    ctx.scale(3, 3);
    ctx.translate(-origin, -R(offsetY));
    drawContact();
    ctx.restore();
    renderPet();
    drawEffects();
  }

  // Effects are drawn straight onto the world pixel grid, one stamp per
  // stepped frame. "o" is the outline, "x" the fill, "w" a highlight.
  const stamps = {
    bang: [".oooo.", "oxxxxo", "oxxxxo", "oxxxxo", ".oxxo.", ".oxxo.", "..oo..", ".oxxo.", ".oxxo.", "..oo.."],
    heart: [".oo.oo.", "owxoxxo", "oxxxxxo", ".oxxxo.", "..oxo..", "...o..."],
    dust: [
      ["xx", "xx"],
      [".x.", "xxx", ".x."],
      [".xx.", "x..x", "x..x", ".xx."],
      ["x...x", ".....", ".....", ".....", "x...x"],
    ],
    spark: [
      [".w.", "wxw", ".w."],
      ["...w...", "...x...", "..xwx..", "wxwwwxw", "..xwx..", "...x...", "...w..."],
      ["...w...", ".......", "...x...", "w.xwx.w", "...x...", ".......", "...w..."],
      ["w.....w", ".......", ".......", "...x...", ".......", ".......", "w.....w"],
    ],
  };
  function stamp(rows, x, y, colors) {
    const left = R(x - rows[0].length / 2),
      top = R(y - rows.length / 2);
    rows.forEach((line, j) => {
      for (let i = 0; i < line.length; i++) {
        if (!colors[line[i]]) continue;
        ctx.fillStyle = colors[line[i]];
        ctx.fillRect(left + i, top + j, 1, 1);
      }
    });
  }
  function drawEffects() {
    puffs = puffs.filter((f) => T - f.t < 0.36);
    const bang = jump && T - jump.t < 0.65,
      look = beat === "look" && pet;
    if (!puffs.length && !bang && !look) return;
    ctx.save();
    ctx.scale(3, 3);
    ctx.translate(-origin, -R(offsetY));
    for (const f of puffs) {
      const step = min(3, F((T - f.t) * 11)),
        age = step / 11;
      stamp(stamps[f.kind][step], f.x + f.vx * age, f.y - 2 - (f.kind === "dust" ? 5 * age : 0), {
        x: f.kind === "dust" ? "#f4e4bd" : "#ffd24a",
        w: "#fffbe6",
      });
    }
    const ink = { o: "#442817", x: "#e0582d", w: "#fff3d6" };
    if (bang) {
      const u = T - jump.t;
      // Pop in two pixels high, settle, then blink out.
      if (u < 0.5 || F(u * 20) % 2)
        stamp(stamps.bang, jump.x + 2, 152 - (u < 0.08 ? 3 : u < 0.16 ? 1 : 0), ink);
    }
    if (look) {
      const k = F(cl(pet.beatTime / LOOK) * 4);
      if (k < 3 || F(T * 20) % 2)
        stamp(stamps.heart, R(pet.x) + 7, R(pet.y) - 37 - k, { ...ink, x: "#ff7d8f" });
    }
    ctx.restore();
  }
  function dropY(x) {
    return (loose.find((a) => a.from && a.x === x + origin)?.y ?? 200) - 15;
  }
  return {
    advance,
    draw,
    basket,
    fright,
    clear,
    dropY,
    hiddenSlot: () => (justTaken && src === "ground" ? source : null),
    underRim: () => (insideRim() ? fruit : null),
  };
}
