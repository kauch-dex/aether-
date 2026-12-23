import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

// PNG icons are generated locally so the project has no image-tool dependency.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function chunk(type, data) {
  const name = Buffer.from(type)
  const body = Buffer.concat([name, data])
  let crc = 0xffffffff
  for (const b of body) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8)
  const size = Buffer.alloc(4), end = Buffer.alloc(4)
  size.writeUInt32BE(data.length); end.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([size, body, end])
}
function draw(size, maskable = false) {
  const pixels = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x / size - .5) * 2, v = (y / size - .5) * 2
    const symbolU = maskable ? u / .75 : u, symbolV = maskable ? v / .75 : v
    const sun = Math.hypot(symbolU + .13, symbolV + .13) < .29
    const cloud = ((symbolU + .12) / .38) ** 2 + ((symbolV - .18) / .18) ** 2 < 1 ||
      ((symbolU - .19) / .27) ** 2 + ((symbolV - .11) / .23) ** 2 < 1
    const glow = Math.max(0, 1 - Math.hypot(u + .35, v + .5))
    const rgb = cloud ? [224, 240, 255] : sun ? [255, 203, 113] :
      [20 + 32 * glow, 39 + 65 * glow, 76 + 100 * glow]
    const i = y * (size * 4 + 1) + 1 + x * 4
    pixels[i] = rgb[0]; pixels[i+1] = rgb[1]; pixels[i+2] = rgb[2]; pixels[i+3] = 255
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4)
  header[8] = 8; header[9] = 6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))])
}
mkdirSync('public/icons', { recursive: true })
for (const size of [192, 512]) writeFileSync(`public/icons/icon-${size}.png`, draw(size))
writeFileSync('public/icons/icon-maskable-512.png', draw(512, true))
writeFileSync('public/icons/apple-touch-icon.png', draw(180))
