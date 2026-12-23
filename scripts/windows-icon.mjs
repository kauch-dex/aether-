import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'

const png = await sharp('public/icons/icon-512.png').resize(256, 256).png().toBuffer()
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(png.length, 14)
header.writeUInt32LE(22, 18)
await mkdir('build', { recursive: true })
await writeFile('build/icon.ico', Buffer.concat([header, png]))
