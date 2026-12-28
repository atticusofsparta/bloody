// @shader name("Horizon") tags(dither, animated)
// @about("A limb of red light seen from high above, quantised to eight reds on a cell grid.")
struct Params {
  // @xy default(0.62, 0.72) label("Crest")
  crest: vec2f,
  // @range(100, 6000) step(10) default(900) label("Radius")
  radius: f32,
  // @range(4, 200) step(1) default(64) label("Height")
  height: f32,
  // @range(20, 2000) step(1) default(250) label("Spread")
  spread: f32,
  // @range(0, 0.01) step(0.0001) default(0.002) label("Stars")
  stars: f32,
  // Where text lies over the sky: centre and radii of an ellipse with no stars, in 0..1.
  // @vec default(0, 0, 0.001, 0.001) label("Calm")
  calm: vec4f,
}

const GROUND = vec3f(0.03137, 0.03137, 0.03137);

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

fn shade(uv: vec2f, px: vec2f) -> vec4f {
  let c = floor(px);
  let t = floor(frame.time * 4.0) * 0.25;
  let x = c.x - params.crest.x * frame.resolution.x;
  let top = params.crest.y * frame.resolution.y;
  let limb = top + x * x / (2.0 * params.radius);
  let d = limb - c.y;

  let side = exp(-(x * x) / (params.spread * params.spread));
  let drift = gnoise(vec2f(c.x * 0.012 + t * 0.05, t * 0.03)) * 0.3 + gnoise(vec2f(c.x * 0.045 - t * 0.04, 9.0 + t * 0.05)) * 0.12;
  let h = max(params.height * (0.35 + 0.65 * side) * (1.0 + drift), 1.0);

  var level = 0.0;
  if (d >= 0.0) {
    let q = d / h;
    level = (5.4 * exp(-q * 3.1) + 1.7 * exp(-q * 17.0) + 1.15 * side * exp(-q * 1.1) * (1.0 - smoothstep(1.1, 2.3, q))) * (0.10 + 0.90 * side);
  } else {
    level = 0.55 * exp(d / 7.0) * side;
  }
  let base = floor(level);
  let idx = i32(base) + i32(step(bayer8(c), level - base));
  var col = ramp(clamp(idx, 0, 7));

  let density = params.stars * smoothstep(0.85, 1.15, length((uv - params.calm.xy) / params.calm.zw));
  if (d > 3.0 && idx < 4) {
    var s = 0.0;
    for (var j = 0; j < 5; j++) {
      var o = vec2f(0.0);
      if (j == 1) { o = vec2f(1.0, 0.0); }
      if (j == 2) { o = vec2f(-1.0, 0.0); }
      if (j == 3) { o = vec2f(0.0, 1.0); }
      if (j == 4) { o = vec2f(0.0, -1.0); }
      let q = c + o;
      let r = hash32(q + vec2f(17.0, 91.0));
      let big = r.y > 0.86;
      if (r.x < density && (j == 0 || big)) {
        let tw = hash13(vec3f(q, floor(t * 0.7 + r.z * 9.0)));
        let b = 0.25 + 0.6 * r.z + 0.25 * step(0.75, tw) - 0.2 * step(tw, 0.12);
        s = max(s, select(b * 0.32, b, j == 0));
      }
    }
    col = mix(col, vec3f(1.0, 0.90, 0.87), clamp(s, 0.0, 1.0));
  }
  return vec4f(col, 1.0);
}
