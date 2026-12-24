import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'clawd-lofi-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'clawd-lofi-live', plugin: 'clawd-lofi-live', glass: { blur: 0, tint: '#120c1c', opacity: 0.4 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
