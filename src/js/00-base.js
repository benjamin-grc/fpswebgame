const $ = id => document.getElementById(id),
  T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const {sin, cos, abs, min, max, PI, random, floor, sqrt, hypot, exp, atan2, tan} = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = t => t * t * (3 - 2 * t),
  rnd = (a = 1, b) => (b === undefined ? random() * a : a + random() * (b - a)),
  sr = () => random() * 2 - 1,
  damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt)),
  deg = PI / 180;
let seed = 7;
const R = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  R0 = R;
const C = h => new T.Color(h).convertSRGBToLinear();
