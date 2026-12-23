import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

const root = 'android/app/src/main/res'
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const image = await sharp('public/icons/icon-512.png').resize(size, size).png().toBuffer()
  for (const name of ['ic_launcher', 'ic_launcher_round']) await writeFile(`${root}/mipmap-${density}/${name}.png`, image)
  const canvas = Math.round(size * 108 / 48), symbol = Math.round(canvas * .60)
  const inset = Math.floor((canvas - symbol) / 2)
  const foreground = await sharp('public/icons/icon-maskable-512.png').resize(symbol, symbol).png().toBuffer()
  await sharp({ create: { width: canvas, height: canvas, channels: 4, background: '#00000000' } })
    .composite([{ input: foreground, left: inset, top: inset }]).png().toFile(`${root}/mipmap-${density}/ic_launcher_foreground.png`)
}
