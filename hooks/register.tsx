import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'clawd-lofi-live'

const { theme, problems } = makeColors({
  label: 'Clawd Lofi Live',
  only: 'dark',
  roles: { accent: '#ee8059', danger: '#ff6b7a', success: '#74d6b0', warning: '#ffc56b', pro: '#b49bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140e20',
        'surface-1': '#1b142a',
        'surface-2': '#221a34',
        'surface-3': '#2a203f',
        'text-primary': '#f7f1ee',
        'text-secondary': '#d9cedb',
        'text-muted': '#aa9db2',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#120c1c', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.5, layers: [{ wave: 'pink', drone: true, gain: 0.22, filter: { type: 'highpass', hz: 1100 }, tremolo: { hz: 0.08, depth: 0.3 } }, { wave: 'pink', scatter: 3, attack: 0.001, release: 0.02, gain: 0.05, filter: { type: 'bandpass', hz: 2400 } }, { wave: 'triangle', notes: ['F3', 'A3', 'C4', 'E4', 'G4'], scatter: 0.12, attack: 0.08, release: 2.4, gain: 0.05, filter: { type: 'lowpass', hz: 900 } }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['A4', 'C5', 'E5'], step: 0.05, attack: 0.004, release: 0.8, gain: 0.11 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['E5', 'A5'], step: 0.06, attack: 0.004, release: 0.4, gain: 0.12 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['F4', 'A4', 'C5', 'E5'], step: 0.11, attack: 0.006, release: 1.6, gain: 0.11 }] }, ask: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['C5', 'G5'], step: 0.2, attack: 0.005, release: 0.9, gain: 0.12 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['F3'], glide: -4, attack: 0.01, release: 0.6, gain: 0.24 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A cozy pixel-art room at night with three orange blocky Clawds: one at a desk in purple headphones, one reading in a blue beanbag, and one asleep on a window seat, with rain on a big window over a city and string lights above" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
