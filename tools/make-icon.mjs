// Draws the circular app icon and writes it for the watch and for the app store.
//   node tools/make-icon.mjs
//
// Shapes are set in a 0..1 box and drawn 4 times bigger, then averaged down,
// so the round edge and the slanted bolt look smooth.

import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const SAMPLES = 4

const SKY_TOP = [0x5c, 0xbb, 0xf5]
const SKY_BOTTOM = [0x12, 0x5f, 0xa8]
const SUN = [0xff, 0xd2, 0x4d]
const CLOUD = [0xf7, 0xfa, 0xff]
const BOLT = [0xff, 0xc8, 0x2e]

const SUN_CENTER = [0.37, 0.35]
const SUN_RADIUS = 0.155
const SUN_RAYS = 8
const RAY_INNER = 0.185
const RAY_OUTER = 0.255
const RAY_HALF_WIDTH = 0.026

const CLOUD_DISCS = [
  [0.42, 0.615, 0.1],
  [0.52, 0.585, 0.145],
  [0.635, 0.62, 0.09],
]
const CLOUD_BASE = [0.38, 0.6, 0.69, 0.7]

const BOLT_POINTS = [
  [0.555, 0.6],
  [0.445, 0.775],
  [0.515, 0.775],
  [0.47, 0.945],
  [0.615, 0.75],
  [0.542, 0.75],
]

function insideSun(x, y) {
  const dx = x - SUN_CENTER[0]
  const dy = y - SUN_CENTER[1]
  if (Math.hypot(dx, dy) <= SUN_RADIUS) return true
  for (const angle of RAY_ANGLES) {
    const along = dx * Math.cos(angle) + dy * Math.sin(angle)
    if (along < RAY_INNER || along > RAY_OUTER) continue
    const across = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle))
    if (across <= RAY_HALF_WIDTH) return true
  }
  return false
}

function insideCloud(x, y) {
  for (const [cx, cy, radius] of CLOUD_DISCS) {
    if (Math.hypot(x - cx, y - cy) <= radius) return true
  }
  return x >= CLOUD_BASE[0] && x <= CLOUD_BASE[2] && y >= CLOUD_BASE[1] && y <= CLOUD_BASE[3]
}

function insideBolt(x, y) {
  let inside = false
  for (let i = 0, j = BOLT_POINTS.length - 1; i < BOLT_POINTS.length; j = i, i += 1) {
    const [xi, yi] = BOLT_POINTS[i]
    const [xj, yj] = BOLT_POINTS[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// A ray that ends under the cloud would show as a floating square, so drop it.
const RAY_ANGLES = []
for (let i = 0; i < SUN_RAYS; i += 1) {
  const angle = ((Math.PI * 2) / SUN_RAYS) * i
  const endX = SUN_CENTER[0] + Math.cos(angle) * RAY_OUTER
  const endY = SUN_CENTER[1] + Math.sin(angle) * RAY_OUTER
  if (!insideCloud(endX, endY)) RAY_ANGLES.push(angle)
}

function skyAt(y) {
  const t = Math.min(1, Math.max(0, y))
  return [
    Math.round(SKY_TOP[0] + (SKY_BOTTOM[0] - SKY_TOP[0]) * t),
    Math.round(SKY_TOP[1] + (SKY_BOTTOM[1] - SKY_TOP[1]) * t),
    Math.round(SKY_TOP[2] + (SKY_BOTTOM[2] - SKY_TOP[2]) * t),
  ]
}

// The cloud is drawn last, so it covers the sun rays and the top of the bolt.
function colorAt(x, y) {
  if (Math.hypot(x - 0.5, y - 0.5) > 0.5) return null
  if (insideSun(x, y)) return SUN
  if (insideBolt(x, y)) return BOLT
  if (insideCloud(x, y)) return CLOUD
  return skyAt(y)
}

function render(size) {
  const wide = size * SAMPLES
  const pixels = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let hits = 0
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SAMPLES; sy += 1) {
        for (let sx = 0; sx < SAMPLES; sx += 1) {
          const color = colorAt((px * SAMPLES + sx + 0.5) / wide, (py * SAMPLES + sy + 0.5) / wide)
          if (!color) continue
          hits += 1
          r += color[0]
          g += color[1]
          b += color[2]
        }
      }
      if (!hits) continue
      const index = (py * size + px) * 4
      pixels[index] = Math.round(r / hits)
      pixels[index + 1] = Math.round(g / hits)
      pixels[index + 2] = Math.round(b / hits)
      pixels[index + 3] = Math.round((hits / (SAMPLES * SAMPLES)) * 255)
    }
  }
  return pixels
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

function png(pixels, width, height) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.writeUInt8(8, 8) // bit depth
  header.writeUInt8(6, 9) // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0
    pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const jobs = [
  ['assets/common.r/icon.png', 480],
  ['assets/common.s/icon.png', 390],
  ['store/icon-240.png', 240],
]

for (const [path, size] of jobs) {
  const folder = path.slice(0, path.lastIndexOf('/'))
  mkdirSync(folder, { recursive: true })
  writeFileSync(path, png(render(size), size, size))
  console.log(`wrote ${path} (${size}x${size})`)
}
