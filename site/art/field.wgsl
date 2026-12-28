// @shader name("Field") tags(dither, animated)
// @about("A field of red cells that thins from solid into single drifting cells.")
struct Params {
  // @angle default(0) label("Direction")
  angle: f32,
  // @range(-0.5, 1.5) step(0.01) default(0.1) label("Start")
  start: f32,
  // @range(0.05, 2) step(0.01) default(0.7) label("Reach")
  reach: f32,
  // @range(0, 1) step(0.01) default(0.35) label("Drift")
  drift: f32,
  // @range(0, 0.1) step(0.001) default(0.02) label("Strays")
  strays: f32,
  // @range(0, 0.01) step(0.0001) default(0.0008) label("Embers")
  embers: f32,
  // @range(0.05, 2) step(0.01) default(1) label("Tail")
  tail: f32,
}

const GROUND = vec3f(0.03137, 0.03137, 0.03137);

fn shade(uv: vec2f, px: vec2f) -> vec4f {
  let c = floor(px);
  let t = floor(frame.time * 3.0) / 3.0;
  let side = min(frame.resolution.x, frame.resolution.y);
  let p = (c - 0.5 * frame.resolution) / side;
  // 0 where the field is solid, 1 where it has thinned out
  let along = dot(p, vec2f(sin(params.angle), cos(params.angle))) + 0.5;
  let warp = gnoise(vec2f(c.x * 0.018 + t * 0.03, c.y * 0.03 - t * 0.05)) * 0.6 + gnoise(vec2f(c.x * 0.06, c.y * 0.05 - t * 0.09)) * 0.2;
  let far = (along - params.start) / params.reach + warp * params.drift;
  let v = clamp(1.0 - far, 0.0, 1.0);

  // two inks over the ground, as in a two-plate print
  let level = v * v * 0.6 + v * 1.4;
  let base = floor(level);
  let idx = i32(base) + i32(step(bayer8(c), level - base));
  var col = GROUND;
  if (idx == 1) { col = vec3f(0.3529, 0.0196, 0.0706); }
  if (idx >= 2) { col = vec3f(0.8275, 0.0, 0.1216); }

  // single cells, some two or three wide, that outlive the field
  let long = 1.0 + floor(hash11(c.y * 3.0 + 5.0) * 1.6) * 2.0;
  let q = vec2f(floor(c.x / long), c.y);
  let r = hash32(q + vec2f(floor(t * 0.5 + hash12(q) * 13.0) * 31.0, 0.0));
  let fall = 1.0 - smoothstep(0.75, 0.75 + params.tail, far);
  let lit = smoothstep(-0.1, 0.55, far) * fall;
  if (r.x < params.strays * lit / long) { col = vec3f(0.8275, 0.0, 0.1216); }
  if (r.y < params.embers * lit) { col = vec3f(1.0, 0.6902, 0.1804); }
  return vec4f(col, 1.0);
}
