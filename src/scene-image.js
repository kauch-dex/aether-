// Each scene is rendered once at build time. Only the selected image is loaded.
const scenes = import.meta.glob('./assets/scenes/*.webp', {
  eager: true, query: '?url', import: 'default'
})

export function weatherScene(kind, night = false) {
  const key = ['clear', 'cloud', 'rain', 'storm', 'snow', 'fog'].includes(kind) ? kind : 'cloud'
  const url = scenes[`./assets/scenes/${key}-${night ? 'night' : 'day'}.webp`]
  return `<img class="sky-scene" src="${url}" alt="" aria-hidden="true" width="1440" height="480" decoding="async" fetchpriority="high" draggable="false">`
}
