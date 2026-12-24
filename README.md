# Clawd Lofi Live

A live pixel-art theme for the Claude Code desktop app: three Clawds in a small room on a rainy night, with a record on.

![Three pixel Clawds in a cozy room at night: one at a desk in purple headphones, one reading in a blue beanbag, and one asleep on a window seat, with rain on a big window over a city](assets/preview.gif)

> **Unofficial fan theme.** Clawd is Anthropic's mascot. This theme is not made by, endorsed by, or affiliated with Anthropic.

## What it does

- **Three Clawds.** One works at a desk in purple headphones, nodding to the beat. One has sunk into a beanbag with a book and turns a page now and then. One is asleep on the window seat under a blanket.
- **A room to work in.** A record that turns, a speaker that thumps, notes that drift up from it, a lamp, a mug that steams, a shelf of books, and string lights that glow along the wall.
- **Rain** runs down a big window over a city at night.
- **Press anywhere** for a burst of notes and a wave from everyone awake.
- **Your pointer** warms the light around it.
- **Sound** is off until you turn it on: rain, soft vinyl crackle, and slow warm chords.
- **Where things sit.** The Clawds at the desk and in the beanbag stay to the sides, clear of the chat, and the art is dimmer behind your words.

Use dark mode.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install clawd-lofi-live --marketplace claudefoliothemes/clawd-lofi-live
```

From a shell:

```
claude plugin install clawd-lofi-live --marketplace claudefoliothemes/clawd-lofi-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/clawd-lofi-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall clawd-lofi-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/shader.ts` | The whole moving scene, drawn by your graphics card |
| `hooks/scene.js` | A simpler picture of it, for machines where shaders do not play |
| `hooks/register.tsx` | Sets the colors, the backdrop, and the sound |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and this drawing; it grants nothing in the Clawd character, which belongs to Anthropic.
