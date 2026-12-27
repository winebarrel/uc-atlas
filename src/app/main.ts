import {
  A,
  E,
  F,
  L,
  O,
  T,
  alive,
  byId,
  cur,
  fac,
  pos,
  type Event,
  type Place,
  type Point,
  type State,
} from './data.ts';
type Box = [number, number, number, number];
interface Drawn {
  o: Place;
  s: State;
  x: number;
  y: number;
  col: string;
  r: number;
}
type Hit = Drawn & { b?: Box };

const $ = (i: string) => document.getElementById(i)!;
const input = (i: string) => $(i) as HTMLInputElement;
const pressed = (i: string, on: boolean) => $(i).setAttribute('aria-pressed', String(on));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let t = T(79, 12),
  v = { x: 8, y: 0, s: 3, r: 0, k: 0.72 },
  sel: string | null = 'solomon',
  playing = 0,
  hits: Hit[] = [],
  rotM = false,
  moved = false;
const cv = $('cv') as HTMLCanvasElement,
  c = cv.getContext('2d')!;
let W = 1,
  H = 1;
const pad = (y: number) => String(y).padStart(4, '0');
const pr = ([x, y]: Point): Point => {
  x -= v.x;
  y -= v.y;
  const a = Math.cos(v.r),
    b = Math.sin(v.r);
  return [W / 2 + (x * a - y * b) * v.s, H / 2 - (x * b + y * a) * v.s * v.k];
};
const un = (px: number, py: number): Point => {
  const X = (px - W / 2) / v.s,
    Y = -(py - H / 2) / v.s / v.k,
    a = Math.cos(v.r),
    b = Math.sin(v.r);
  return [X * a + Y * b + v.x, -X * b + Y * a + v.y];
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 260 }, () => [rnd(), rnd(), rnd()]);
const SH = Array.from({ length: 14 }, (_, i) => [(i * 2.4) % 6.283, 2.2 + rnd() * 3.2, rnd() * 3]);
let raf = 0;
const draw = () => {
  raf = raf || requestAnimationFrame(paint);
};
function ball([x, y]: Point, r: number, a: string, b: string) {
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  return { x, y, r };
}
function paint() {
  raf = 0;
  const d = devicePixelRatio || 1;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.fillStyle = '#17122a';
  c.fillRect(0, 0, W, H);
  for (const [a, b, z] of stars) {
    const m = 0.15 + z * 0.35,
      X = (((a * W - v.x * m * v.s * 0.3) % W) + W) % W,
      Y = (((b * H + v.y * m * v.s * 0.3) % H) + H) % H;
    c.globalAlpha = 0.25 + z * 0.6;
    c.fillStyle = '#e6dcff';
    c.fillRect(X, Y, z > 0.85 ? 2 : 1.2, z > 0.85 ? 2 : 1.2);
  }
  c.globalAlpha = 1;
  const poly = (f: (u: number) => Point, n = 120) => {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const q = pr(f(i / n));
      i ? c.lineTo(...q) : c.moveTo(...q);
    }
  };
  c.lineWidth = 1.2;
  c.strokeStyle = '#6a5b98';
  poly((u) => [100 * Math.cos(u * 6.2832), 100 * Math.sin(u * 6.2832)]);
  c.stroke();
  c.strokeStyle = '#3b315d';
  c.lineWidth = 1;
  for (const k of ['L4', 'L5']) {
    poly(
      (u) =>
        u < 0.5
          ? [L[k][0] * u * 2, L[k][1] * u * 2]
          : [L[k][0] + (100 - L[k][0]) * (u * 2 - 1), L[k][1] * (2 - u * 2)],
      2,
    );
    c.stroke();
  }
  poly((u) => [-100 + 217 * u, 0], 1);
  c.stroke();
  const boxes: Box[] = [[0, 0, 340, 84]],
    F1 = (s: number, b: boolean) =>
      `${b ? 700 : 400} ${s}px "Zen Kaku Gothic New","Hiragino Sans",sans-serif`;
  const hitB = (b: Box) => boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
  const label = (
    txt: string,
    x: number,
    y: number,
    r: number,
    col: string,
    sz: number,
    bold = false,
    force = false,
  ): Box | undefined => {
    c.font = F1(sz, bold);
    const w = c.measureText(txt).width,
      g = r + 6;
    for (const [a, b] of [
      [x + g, y],
      [x - g - w, y],
      [x - w / 2, y - g - sz * 0.6],
      [x - w / 2, y + g + sz * 0.6],
      [x + g, y - sz * 1.2],
      [x + g, y + sz * 1.2],
      [x - g - w, y - sz * 1.2],
      [x - g - w, y + sz * 1.2],
      [x - w / 2, y - g - sz * 2],
      [x - w / 2, y + g + sz * 2],
      ...(x + w / 2 > W - 6
        ? [
            [W - w - 6, y - g - sz * 2],
            [W - w - 6, y + g + sz * 2],
          ]
        : []),
    ]) {
      const B: Box = [a - 2, b - sz * 0.62, a + w + 2, b + sz * 0.62];
      if (!force && (hitB(B) || B[0] < 4 || B[2] > W - 4)) continue;
      boxes.push(B);
      c.textBaseline = 'middle';
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = '#17122a';
      c.strokeText(txt, a, b);
      c.fillStyle = col;
      c.fillText(txt, a, b);
      return B;
    }
  };
  for (const k in L) {
    const [x, y] = pr(L[k]);
    c.setLineDash([3, 5]);
    c.strokeStyle = '#5a4c86';
    poly((u) => [L[k][0] + 13 * Math.cos(u * 6.2832), L[k][1] + 13 * Math.sin(u * 6.2832)], 48);
    if (k > 'L2') {
      c.stroke();
    }
    c.setLineDash([]);
    c.strokeStyle = '#8f80ba';
    c.beginPath();
    c.moveTo(x - 4, y);
    c.lineTo(x + 4, y);
    c.moveTo(x, y - 4);
    c.lineTo(x, y + 4);
    c.stroke();
  }
  for (const [m, a, b, q, n] of A)
    if (m == t) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy),
        mx = (a[0] + b[0]) / 2 - (dy / l) * q * 2,
        my = (a[1] + b[1]) / 2 + (dx / l) * q * 2,
        f = (u: number): Point => [
          (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0],
          (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1],
        ],
        U = (u: number) => f(u * 0.93);
      c.strokeStyle = '#ff6b5e';
      c.lineWidth = 2.5;
      c.setLineDash([8, 6]);
      poly(U, 40);
      c.stroke();
      c.setLineDash([]);
      const e = pr(U(1)),
        z = pr(U(0.96)),
        g = Math.atan2(e[1] - z[1], e[0] - z[0]);
      c.fillStyle = '#ff6b5e';
      c.beginPath();
      c.moveTo(e[0] + 8 * Math.cos(g), e[1] + 8 * Math.sin(g));
      for (const s of [2.5, -2.5]) c.lineTo(e[0] + 9 * Math.cos(g + s), e[1] + 9 * Math.sin(g + s));
      c.fill();
      const M = pr(f(0.5));
      label(n, M[0], M[1], 4, '#ff9288', 14, true);
    }
  const eb = ball(pr([0, 0]), Math.max(13, 5 * v.s), '#8fd0ff', '#1d3f8f'),
    mb = ball(pr([100, 0]), Math.max(6, 2.3 * v.s), '#f4f0ff', '#79709a');
  for (const b of [eb, mb]) boxes.push([b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r]);
  hits = [];
  const vis = O.filter((o) => alive(o, t) && (!o.par || v.s > 9 || o.id == sel)).map((o): Drawn => {
    const s = cur(o, t),
      [x, y] = pr(pos(o, t));
    return {
      o,
      s,
      x,
      y,
      col: F[fac(o, t)][1],
      r:
        o.k == 'side'
          ? Math.max(9, Math.min(5.5 * v.s, 150))
          : o.k == 'city'
            ? 5
            : o.k == 'col'
              ? 6
              : Math.max(7, Math.min(1.5 * v.s, 30)),
    };
  });
  for (const q of vis) {
    const { o, s, x, y, col } = q,
      ru = fac(o, t) == 'ruin';
    c.strokeStyle = c.fillStyle = col;
    c.lineCap = 'round';
    if (o.k == 'side') {
      const n = v.s < 5 ? 7 : 14,
        l = Math.max(3, 0.55 * v.s);
      c.lineWidth = Math.max(2, Math.min(0.22 * v.s, 8));
      c.globalAlpha = ru ? 0.75 : 1;
      for (let i = 0; i < n; i++) {
        const [a, m, w] = SH[i],
          R = (m * q.r) / 5.5,
          X = x + R * Math.cos(a),
          Y = y + R * Math.sin(a) * Math.max(0.5, v.k),
          g = ru ? w * 2 : 0.5,
          e = ru ? l * 0.45 : l * 0.8;
        c.beginPath();
        c.moveTo(X - e * Math.cos(g), Y - e * Math.sin(g));
        c.lineTo(X + e * Math.cos(g), Y + e * Math.sin(g));
        c.stroke();
      }
      c.globalAlpha = 1;
    } else if (o.k == 'fort') {
      c.beginPath();
      [1, 0.82, 1.05, 0.75, 0.95, 0.7, 0.98, 0.8].forEach((m, i) => {
        const a = i * 0.785 + o.id.length;
        c.lineTo(x + q.r * m * Math.cos(a) * 1.15, y + q.r * m * Math.sin(a) * 0.85);
      });
      c.closePath();
      c.fill();
    } else if (o.k == 'laser') {
      const a = q.r * 1.3;
      c.lineWidth = q.r * 0.75;
      c.lineCap = 'butt';
      c.beginPath();
      c.moveTo(x - a, y + a * 0.4);
      c.lineTo(x + a, y - a * 0.4);
      c.stroke();
    } else if (o.k == 'city') {
      c.fillRect(x - 4, y - 4, 8, 8);
      c.strokeStyle = '#17122a';
      c.lineWidth = 1.5;
      c.strokeRect(x - 4, y - 4, 8, 8);
    } else {
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(x - 5, y + 2);
      c.lineTo(x + 5, y - 2);
      c.stroke();
    }
    if (o.id == sel) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, q.r + 7, 0, 7);
      c.stroke();
    }
    if (o.far && t < o.far) {
      const e = pr([-12, 106]),
        z = pr([0, 0]),
        g = Math.atan2(e[1] - z[1], e[0] - z[0]);
      c.strokeStyle = col;
      c.setLineDash([4, 5]);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + 14 * Math.cos(g), y + 14 * Math.sin(g));
      c.lineTo(x + 46 * Math.cos(g), y + 46 * Math.sin(g));
      c.stroke();
      c.setLineDash([]);
    }
    if (o.k != 'side') boxes.push([x - q.r, y - q.r, x + q.r, y + q.r]);
  }
  const ord = { side: 1, fort: 2, laser: 2, city: 3, col: 4 };
  vis.sort((a, b) => Number(b.o.id == sel) - Number(a.o.id == sel) || ord[a.o.k] - ord[b.o.k]);
  label('地球', eb.x, eb.y, eb.r, '#fff', 16, true, true);
  for (const q of vis) {
    const b = label(
      q.s[1] + (q.s[4] ? '（推定）' : ''),
      q.x,
      q.y,
      q.o.k == 'side' ? Math.min(q.r, 70) : q.r,
      q.col,
      q.o.k == 'col' || q.o.k == 'city' ? 13 : 15,
      q.o.k != 'col' && q.o.k != 'city',
      q.o.id == sel,
    );
    hits.push({ ...q, b });
  }
  label('月', mb.x, mb.y, mb.r, '#fff', 15, true);
  for (const k in L) {
    const [x, y] = pr(L[k]);
    label(k, x, y, 3, '#a598cc', 13);
  }
}
function side() {
  const o = byId(sel),
    on = o && alive(o, t);
  let H = '<h2>拠点を選択</h2><p class="dim">地図か一覧から選ぶと、説明と変遷を表示します。</p>';
  if (o) {
    const s = cur(o, t),
      par = o.par ? byId(o.par) : undefined;
    H =
      `<h2>${esc(on ? s[1] : cur(o, o.end ? Math.min(Math.max(t, o.s[0][0]), o.end - 1) : o.s[0][0])[1])}</h2>` +
      (on
        ? `<p style="color:${F[fac(o, t)][1]}">${F[fac(o, t)][0]}${par ? `　<span class="dim">${esc(cur(par, t)[1])}</span>` : ''}${s[4] ? '　<span class="dim">推定を含む</span>' : ''}</p><p>${esc(s[3])}</p>`
        : `<p class="dim">U.C.${pad((t / 12) | 0)}年${(t % 12) + 1}月の地図には表示されません。</p>`) +
      (o.s.length > 1
        ? `<ul id="hist">${o.s.map((q) => `<li class="${on && q == s ? 'on' : ''}"><b>${pad((q[0] / 12) | 0)}.${(q[0] % 12) + 1}</b><span>${esc(q[1])}、${F[q[2] || 'fed'][0]}</span></li>`).join('')}</ul>`
        : '');
  }
  $('sel').innerHTML = H;
  let i = E.findIndex((e) => e.t >= t);
  if (i < 0) i = E.length;
  const a = Math.max(0, Math.min(i - 2, E.length - 5));
  $('ev').innerHTML = E.slice(a, a + 5)
    .map(
      (e, j) =>
        `<button data-e="${a + j}" class="${e.t == t ? 'now' : ''}"><b>${pad(e.y)}.${e.m}</b><span>${e.n}</span></button>`,
    )
    .join('');
  $('list').innerHTML = O.filter((o) => alive(o, t))
    .map(
      (o) =>
        `<button data-o="${o.id}"><i style="background:${F[fac(o, t)][1]}"></i><span>${esc(cur(o, t)[1])}</span><em>${F[fac(o, t)][0]}</em></button>`,
    )
    .join('');
}
const setT = (q: number) => {
  t = Math.max(T(58), Math.min(T(153, 12), q));
  const y = (t / 12) | 0,
    m = (t % 12) + 1;
  input('yr').value = String(y);
  input('mo').value = String(m);
  $('now').innerHTML = `<small>U.C.</small> ${pad(y)} <small>${m}月</small>`;
  side();
  draw();
  save();
};
const save = () => {
  try {
    sessionStorage.setItem('uc-atlas', JSON.stringify({ t, v, sel }));
  } catch {}
};
const fit = () => {
  v.x = 27;
  v.y = 0;
  v.r = 0;
  v.s = Math.min(W / 302, H / (230 * v.k));
};
const focus = (o: Place) => {
  sel = o.id;
  if (alive(o, t)) {
    const p = pos(o, t);
    v.x = p[0];
    v.y = p[1];
    v.s = Math.max(v.s, o.par ? 14 : 7);
  }
  side();
  draw();
  save();
};
const zoom = (f: number, x = W / 2, y = H / 2) => {
  const a = un(x, y);
  v.s = Math.max(0.8, Math.min(60, v.s * f));
  const b = un(x, y);
  v.x += a[0] - b[0];
  v.y += a[1] - b[1];
  draw();
  save();
};
const clamp = () => {
  v.x = Math.max(-160, Math.min(160, v.x));
  v.y = Math.max(-160, Math.min(160, v.y));
};
const P = new Map<number, Point>();
let down: Point = [0, 0];
const XY = (e: MouseEvent): Point => {
  const r = cv.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  P.set(e.pointerId, XY(e));
  if (P.size == 1) {
    down = XY(e);
    moved = false;
  } else moved = true;
  cv.classList.add('drag');
});
cv.addEventListener('pointermove', (e) => {
  const n = XY(e);
  if (!P.has(e.pointerId)) {
    cv.style.cursor = pick(n) ? 'pointer' : '';
    return;
  }
  const o = P.get(e.pointerId)!;
  if (P.size == 2) {
    const q = [...P].find((z) => z[0] != e.pointerId)![1],
      d0 = Math.hypot(o[0] - q[0], o[1] - q[1]),
      d1 = Math.hypot(n[0] - q[0], n[1] - q[1]);
    if (d0 > 5) zoom(d1 / d0, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2);
  } else {
    if (Math.hypot(n[0] - down[0], n[1] - down[1]) > 4) moved = true;
    if (moved) {
      if (rotM || e.buttons & 2 || e.shiftKey) {
        v.r += (n[0] - o[0]) * 0.006;
        v.k = Math.max(0.2, Math.min(1, v.k + (n[1] - o[1]) * 0.004));
        pressed('top', v.k == 1);
      } else {
        const a = un(...o),
          b = un(...n);
        v.x += a[0] - b[0];
        v.y += a[1] - b[1];
        clamp();
      }
      draw();
    }
  }
  P.set(e.pointerId, n);
});
const up = (e: PointerEvent) => {
  if (!P.delete(e.pointerId)) return;
  if (!P.size) {
    cv.classList.remove('drag');
    if (!moved && e.type == 'pointerup') {
      const q = pick(XY(e));
      sel = q ? q.o.id : null;
      side();
      draw();
    }
    save();
  }
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
function pick([x, y]: Point): Hit | null {
  let best: Hit | null = null,
    bd = 1e9;
  for (const q of hits) {
    const d = Math.hypot(x - q.x, y - q.y),
      inB = q.b && x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3],
      k = inB ? 0 : d - (q.o.k == 'col' ? 8 : 0);
    if ((inB || d < Math.max(14, q.r)) && k < bd) {
      bd = k;
      best = q;
    }
  }
  return best;
}
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0016)), ...XY(e));
  },
  { passive: false },
);
cv.addEventListener('keydown', (e) => {
  const d = 40 / v.s,
    m = (
      { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] } as Record<string, Point>
    )[e.key];
  if (m) {
    e.preventDefault();
    v.x += m[0];
    v.y += m[1];
    clamp();
    draw();
  } else if (e.key == '+' || e.key == '=') zoom(1.25);
  else if (e.key == '-') zoom(0.8);
});
$('zi').onclick = () => zoom(1.4);
$('zo').onclick = () => zoom(1 / 1.4);
$('home').onclick = () => {
  fit();
  draw();
  save();
};
$('rot').onclick = () => {
  rotM = !rotM;
  pressed('rot', rotM);
};
$('top').onclick = () => {
  v.k = v.k == 1 ? 0.72 : 1;
  pressed('top', v.k == 1);
  draw();
  save();
};
$('jump').innerHTML = [...Object.keys(L), '月']
  .map((k) => `<button class="wide" data-l="${k}">${k}</button>`)
  .join('');
$('jump').onclick = (e) => {
  const k = (e.target as HTMLElement).dataset.l;
  if (k) {
    const p = L[k] || [100, 0];
    v.x = p[0];
    v.y = p[1];
    v.s = Math.min(W, H) / (k == '月' ? 22 : 42);
    draw();
    save();
  }
};
const stop = () => {
  clearInterval(playing);
  playing = 0;
  $('play').textContent = '再生';
};
$('yr').oninput = () => {
  stop();
  setT(T(+input('yr').value, (t % 12) + 1));
};
$('mo').oninput = () => {
  stop();
  setT(T((t / 12) | 0, +input('mo').value));
};
const go = (e?: Event) => {
  if (e) {
    stop();
    sel = e.o;
    setT(e.t);
  }
};
$('prev').onclick = () => go(E.filter((e) => e.t < t).pop());
$('next').onclick = () => go(E.find((e) => e.t > t));
$('play').onclick = () => {
  if (playing) return stop();
  if (t >= T(153, 12)) setT(T(58));
  $('play').textContent = '停止';
  playing = window.setInterval(() => {
    setT(t + 1);
    if (t >= T(153, 12)) stop();
  }, 140);
};
$('ev').onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-e]');
  if (b) go(E[Number(b.dataset.e)]);
};
$('list').onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-o]');
  if (b) focus(byId(b.dataset.o!)!);
};
$('ticks').innerHTML = [...new Set(E.map((e) => e.y))]
  .map((y) => `<i style="left:${((y - 58) / 95) * 100}%"></i>`)
  .join('');
let first = true;
const size = () => {
  const r = $('map').getBoundingClientRect(),
    d = devicePixelRatio || 1;
  W = r.width;
  H = r.height;
  cv.width = W * d;
  cv.height = H * d;
  if (first && W > 10) {
    first = false;
    fit();
  }
  draw();
};
const ro = new ResizeObserver(size);
ro.observe($('map'));
document.fonts?.ready.then(draw);
// 再読み込みしても、見ていた年月と視点に戻す
let d: { t: number; v: typeof v; sel: string | null } | null = null;
try {
  d = JSON.parse(sessionStorage.getItem('uc-atlas') || 'null');
} catch {}
if (d) {
  v = d.v;
  sel = d.sel;
  first = false;
}
setT(d?.t ?? t);
