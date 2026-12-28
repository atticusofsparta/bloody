---
title: Images and drawing
description: Resize and convert images, turn SVG into pixels and draw with shaders, without a graphics card.
icon: image
---

After this page you can make a thumbnail, convert between formats, render an SVG and compare two pictures.

## Make a thumbnail

```add
image
```

`image` reads PNG, JPEG, GIF, WebP, BMP, QOI and PPM. Every picture becomes the same thing: a width, a
height and four bytes per pixel.

```blood title="thumb.blood" deps=image
/// A PNG that fits in a square of `side` pixels.
pub fn thumbnail(bytes: [u8], side: u32) -> Vec<u8> fails { image.Error } {
    let source = image.decode(bytes, image.Caps.default())?
    let longest = if source.w > source.h { source.w } else { source.h }
    if longest <= side { return image.png_encode(source)? }
    let width = std.num.max<u32>(source.w * side / longest, 1)
    let height = std.num.max<u32>(source.h * side / longest, 1)
    image.png_encode(image.resample(source, width, height, .Lanczos)?)?
}

test "the shape stays the same" {
    let wide = image.Image { w: 40, h: 20, pixels: [200 for _ in 0..3200] }
    let png = thumbnail(image.png_encode(wide)?, 10)?
    let small = image.decode(png, image.Caps.default())?
    assert small.w == 10 && small.h == 5
}
```

`Caps` limits how large a picture may be, so a small file cannot claim a gigantic one.
`image.inspect` reads the size without unpacking.

## Choose a format to write

| Function | Good for |
| --- | --- |
| `png_encode` | drawings, screenshots and anything that must stay exact |
| `jpeg_encode_420` | photos, with a quality from 1 to 100 |
| `webp_encode` | the same as PNG, for the web. It is always exact |
| `gif_encode` | one frame with at most 256 colors |

JPEG has no transparency. Put the picture on a color first with `image.flatten_rgba(picture, 0xffffff)`,
or clear parts turn into whatever color was hidden behind them.

The library does not turn a photo by its EXIF data. A picture from a phone can come out on its side.

## Render an SVG

```add
svg
```

```blood title="icon.blood" deps=image,svg
/// Renders an SVG as a PNG of `size` by `size` pixels.
pub fn icon(source: str, size: u64) -> Vec<u8> fails { svg.Error, image.Error } {
    let drawn = svg.render(source, size, size)?
    image.png_encode(image.Image {
        w: drawn.width.to_u32(),
        h: drawn.height.to_u32(),
        pixels: move drawn.pixels,
    })?
}

test "a red square" {
    let red = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'>"
    red.push("<rect width='4' height='4' fill='#f00'/></svg>")
    let png = icon(red, 4)?
    let back = image.decode(png, image.Caps.default())?
    assert back.w == 4
    assert back.pixels[0] == 255 && back.pixels[1] == 0 && back.pixels[3] == 255
}
```

It covers what icons and simple drawings use: paths, shapes, strokes, groups and linear gradients. Text,
radial gradients, dashed lines, masks, filters and style sheets are missing.

## Compare two pictures

Use `image.diff` to test anything that draws:

```blood title="same.blood" deps=image
pub fn looks_same(expected: image.Image, actual: image.Image) -> bool
    fails { image.Error }
{
    let report = image.diff(expected, actual, image.DiffOptions.within(2))?
    report.passed()
}

test "a small difference is allowed" {
    let a = image.Image { w: 2, h: 2, pixels: [100 for _ in 0..16] }
    let b = image.Image { w: 2, h: 2, pixels: [101 for _ in 0..16] }
    let c = image.Image { w: 2, h: 2, pixels: [140 for _ in 0..16] }
    assert looks_same(a, b)?
    assert !looks_same(a, c)?
}
```

Both pictures must have the same size.

## Draw with a shader

```add
shader
```

`shader` loads a fragment shader written in WGSL, the shader language of the web, and draws it on the
processor. That suits pictures made once and tests. In a window, give the same source to the graphics
card.

```blood title="glow.blood" deps=shader
const GLOW: str =
    "fn shade(uv: vec2f, px: vec2f) -> vec4f { return vec4f(uv.x, 0.0, 0.0, 1.0); }"

test "it gets brighter to the right" {
    let glow = shader.load_source("glow", GLOW)?
    let pixels: Vec<u8> = []
    glow.render_cpu(shader.default_values(glow.schema), 8, 1, 0.0, mut pixels)?
    assert pixels.len() == 32
    assert pixels[0] < pixels[28]
}
```

A shader can have settings, in a WGSL `struct Params`. Comments above the fields say what each one is, so
a program can build a control for it:

```wgsl title="tinted.wgsl"
struct Params {
  // @color default(#ff0000)
  tint: vec3f,
}

fn shade(uv: vec2f, px: vec2f) -> vec4f {
  return vec4f(params.tint * uv.x, 1.0);
}
```
