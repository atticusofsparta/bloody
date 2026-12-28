// @shader name("Card") tags(dither)
// @about("The picture other sites show for a link: the site's name over the horizon.")
struct Params {
  // How many pixels one cell is.
  // @range(1, 20) step(1) default(6) unit("px") label("Cell")
  cell: f32,
  // The height of a small letter, in pixels.
  // @range(20, 400) step(1) default(106) unit("px") label("Size")
  size: f32,
}

const GROUND = vec3f(0.03137, 0.03137, 0.03137);
// Half the width of a stroke, where a small letter is 1 high.
const W = 0.094;
const CAP = 1.36;

fn ramp(i: i32) -> vec3f {
  if (i <= 0) { return GROUND; }
  if (i == 1) { return vec3f(0.1137, 0.0157, 0.0275); }
  if (i == 2) { return vec3f(0.2902, 0.0157, 0.0627); }
  if (i == 3) { return vec3f(0.5608, 0.0392, 0.1098); }
  if (i == 4) { return vec3f(0.8275, 0.0, 0.1216); }
  if (i == 5) { return vec3f(1.0, 0.2314, 0.2549); }
  if (i == 6) { return vec3f(1.0, 0.5412, 0.4784); }
  return vec3f(1.0, 0.8902, 0.8627);
}

// Distances to strokes, below zero inside. y grows upwards from the line the letters stand on.
fn bar(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let ab = b - a;
  let h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - a - ab * h) - W;
}

fn stem(p: vec2f, x: f32, low: f32, high: f32) -> f32 {
  return max(abs(p.x - x) - W, max(low - p.y, p.y - high));
}

fn oval(p: vec2f, r: vec2f) -> f32 {
  let k = length(p / r);
  // the middle, where the distance below has no value
  if (k < 0.1) { return 1.0; }
  return abs((k - 1.0) * k / max(length(p / (r * r)), 0.0001)) - W;
}

fn round_letter(p: vec2f) -> f32 {
  return oval(p - vec2f(0.51, 0.5), vec2f(0.412, 0.412));
}

fn letter_b(p: vec2f) -> f32 {
  let mid = 0.72;
  let top = CAP - W;
  var d = stem(p, W + 0.03, 0.0, CAP);
  let r1 = (top - mid) * 0.5;
  let r2 = (mid - W) * 0.5;
  d = min(d, max(abs(p.y - top) - W, max(-p.x + 0.06, p.x - 0.55)));
  d = min(d, max(abs(p.y - mid) - W, max(-p.x + 0.06, p.x - 0.58)));
  d = min(d, max(abs(p.y - W) - W, max(-p.x + 0.06, p.x - 0.58)));
  d = min(d, max(oval(p - vec2f(0.55, mid + r1), vec2f(r1 * 1.05, r1)), 0.53 - p.x));
  return min(d, max(oval(p - vec2f(0.58, W + r2), vec2f(r2 * 1.12, r2)), 0.56 - p.x));
}

fn letter_d(p: vec2f) -> f32 {
  return min(oval(p - vec2f(0.5, 0.5), vec2f(0.405, 0.412)), stem(p, 0.905, 0.0, CAP));
}

fn letter_y(p: vec2f) -> f32 {
  let left = max(bar(p, vec2f(0.055, 1.1), vec2f(0.452, 0.06)), p.y - 1.0);
  let right = max(bar(p, vec2f(0.86, 1.1), vec2f(0.4, -0.16)), p.y - 1.0);
  // the tail leaves the right arm along its own direction
  let q = p - vec2f(0.212, -0.091);
  let turn = max(oval(q, vec2f(0.2, 0.2)), max(-q.x - 0.01, q.y + 0.367 * q.x));
  let end = max(abs(q.y + 0.2) - W, max(q.x, -q.x - 0.15));
  return min(min(left, right), min(turn, end));
}

fn letter_c(p: vec2f) -> f32 {
  let q = p - vec2f(0.5, 0.5);
  let mouth = max(abs(q.y) - (q.x * 0.62), -q.x);
  return max(oval(q, vec2f(0.402, 0.412)), -mouth);
}

fn letter_s(p: vec2f) -> f32 {
  let r = vec2f(0.292, 0.2025);
  let u = p - vec2f(0.43, 0.7);
  let v = p - vec2f(0.45, 0.295);
  // the upper bowl leaves out its lower right, the lower bowl its upper left
  let up = max(oval(u, r), min(u.x * 0.55 - u.y - 0.02, u.x - 0.03));
  let down = max(oval(v, r + vec2f(0.012, 0.0)), min(v.y - v.x * 0.55 - 0.02, -v.x - 0.03));
  return min(up, down);
}

// The name, set letter by letter; each step is a letter's width.
fn name(p0: vec2f) -> f32 {
  var p = p0;
  var d = letter_b(p);
  p.x -= 1.07;
  d = min(d, stem(p, W + 0.03, 0.0, CAP));
  p.x -= 0.37;
  d = min(d, round_letter(p));
  p.x -= 1.09;
  d = min(d, round_letter(p));
  p.x -= 1.09;
  d = min(d, letter_d(p));
  p.x -= 1.12;
  d = min(d, letter_y(p));
  p.x -= 1.0;
  d = min(d, letter_d(p));
  p.x -= 1.16;
  d = min(d, round_letter(p));
  p.x -= 1.09;
  d = min(d, letter_c(p));
  p.x -= 1.0;
  return min(d, letter_s(p));
}

fn sky(c: vec2f, size: vec2f) -> vec3f {
  let x = c.x - 0.5 * size.x;
  let d = 0.73 * size.y + x * x / 1040.0 - c.y;
  let side = exp(-(x * x) / 8100.0);
  let drift = gnoise(vec2f(c.x * 0.02, 0.0)) * 0.3 + gnoise(vec2f(c.x * 0.07, 9.0)) * 0.12;
  let h = 34.0 * (0.35 + 0.65 * side) * (1.0 + drift);
  var level = 0.0;
  if (d >= 0.0) {
    let q = d / h;
    level = (5.4 * exp(-q * 3.1) + 1.7 * exp(-q * 17.0) + 1.15 * side * exp(-q * 1.1) * (1.0 - smoothstep(1.1, 2.3, q))) * (0.10 + 0.90 * side);
  } else {
    level = 0.55 * exp(d / 7.0) * side;
  }
  let base = floor(level);
  let idx = i32(base) + i32(step(bayer8(c), level - base));
  let r = hash32(c + vec2f(17.0, 91.0));
  // no star touches the name
  let calm = abs(c.x / size.x - 0.5) < 0.46 && abs(c.y / size.y - 0.365) < 0.185;
  if (d > 3.0 && idx < 4 && !calm && r.x < 0.003) { return mix(ramp(idx), vec3f(1.0, 0.90, 0.87), 0.25 + 0.6 * r.z); }
  return ramp(clamp(idx, 0, 7));
}

fn shade(uv: vec2f, px: vec2f) -> vec4f {
  let col = sky(floor(px / params.cell), floor(frame.resolution / params.cell));
  // 9.74 is the width of the name where a small letter is 1 high
  let origin = vec2f((frame.resolution.x - 9.74 * params.size) * 0.5, 0.45 * frame.resolution.y);
  let p = vec2f(px.x - origin.x, origin.y - px.y) / params.size;
  if (p.x < -0.1 || p.x > 9.9 || p.y < -0.6 || p.y > 1.5) { return vec4f(col, 1.0); }
  let ink = clamp(0.5 - name(p) * params.size, 0.0, 1.0);
  return vec4f(mix(col, vec3f(1.0), ink), 1.0);
}
