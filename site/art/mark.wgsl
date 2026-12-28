// @shader name("Mark") tags(icon)
// @about("The site's mark, an eight by eight letter b with one loose cell, centred on the ground.")
struct Params {
  // How many device pixels one cell of the mark is.
  // @int range(1, 64) default(2) label("Cell")
  cell: f32,
  // @bool default(false) label("Ground")
  ground: u32,
}

fn row(y: i32) -> u32 {
  if (y == 0) { return 0x87u; }
  if (y == 1) { return 0x07u; }
  if (y == 2 || y == 7) { return 0x7fu; }
  return 0xe7u;
}

fn shade(uv: vec2f, px: vec2f) -> vec4f {
  let origin = floor((frame.resolution - vec2f(8.0 * params.cell)) * 0.5);
  let c = floor((px - origin) / params.cell);
  let back = vec4f(vec3f(0.03137), f32(params.ground));
  if (c.x < 0.0 || c.y < 0.0 || c.x > 7.0 || c.y > 7.0) { return back; }
  let bit = (row(i32(c.y)) >> u32(c.x)) & 1u;
  if (bit == 0u) { return back; }
  return vec4f(1.0, 0.2314, 0.2549, 1.0);
}
