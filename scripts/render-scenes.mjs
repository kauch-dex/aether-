// Render the original SVG artwork once. The app serves the resulting WebP
// images, so phones do not have to calculate SVG turbulence while scrolling.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'
import { weatherScene } from '../src/scene.js'

const css = ['src/refinement.css', 'src/design.css'].map(p => readFileSync(p, 'utf8')).join('\n')
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
const output = resolve('src/assets/scenes')
mkdirSync(output, { recursive: true })
for (const kind of ['clear', 'cloud', 'rain', 'storm', 'snow', 'fog']) {
  for (const night of [false, true]) {
    const selectors = new Set([':root', `body[data-weather="${kind}"]`])
    if (night) {
      selectors.add('body[data-night="true"]')
      selectors.add(`body[data-night="true"][data-weather="${kind}"]`)
    }
    const palette = {}
    for (const [, selector, body] of rules) {
      if (!selectors.has(selector.trim())) continue
      for (const [, name, value] of body.matchAll(/(--(?:sky|ridge)-[\w-]+)\s*:\s*([^;]+);/g)) palette[name] = value.trim()
    }
    let svg = weatherScene(kind, night).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    svg = svg.replace(/var\((--[\w-]+)\)/g, (_, name) => {
      if (!palette[name]) throw new Error(`Missing color ${name}`)
      return palette[name]
    })
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1440 } }).render().asPng()
    const webp = await sharp(png).webp({ quality: 90 }).toBuffer()
    writeFileSync(join(output, `${kind}-${night ? 'night' : 'day'}.webp`), webp)
  }
}
console.log('Rendered 12 weather scenes.')
