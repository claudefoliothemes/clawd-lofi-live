// PRIVATE: Clawd is Anthropic's mascot, so this theme is never part of the public themes repo. It
// goes out only as an unofficial fan theme in its own repo, on the community list, under Paul's
// name.
// Clawd Lofi Live. A small room on a rainy night in pixel art. One Clawd works at a desk in
// headphones, nodding to the beat, with a lamp, a laptop, and a mug that steams. Another has sunk
// into a beanbag beside a record player with a book, and a third is asleep on the window seat under
// a blanket. Rain runs down a big window over a city, the record turns, notes drift up from it, the
// speaker thumps, and string lights glow along the wall. A pointer warms the lamps near it, and a
// press sends up a burst of notes and gets a wave from everyone awake.
// Two small buffers and a picture. "room" holds still and is drawn once, "life" adds what moves,
// both one texel to a square of the grid; the picture enlarges them and adds the lamplight.
import { abs, buffer, clamp, floor, fract, max, min, picture, pointers, range, shader, sin, size, smoothstep, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const ROWS = 160
const WIDE = 480
const FLOOR = 32
// Where things stand, as shares of the window's width: beside the chat, not behind it.
const PLAYER_AT = 0.196
const BAG_AT = 0.302
const WINDOW_AT = 0.58
const DESK_AT = 0.9
// The song's pace, in beats a second.
const BEAT = 1.25

const wireAt = (gx: number, cols: number) => {
  const t = fract(gx / (cols / 6)) - 0.5
  return 143 + 30 * t * t
}

const room: Buffer = buffer({ size: [WIDE, ROWS], once: true, filter: 'nearest' }, (p): vec4 => {
  const cols = (size.x / size.y) * ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  let r = 0
  let g = 0
  let b = 0
  // How much of what is here is glass, for the rain: 1 on the panes.
  let glass = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
    glass = on ? 0 : glass
  }

  // The wall, papered in faint stripes, a rail, and paneling under it; boards on the floor.
  const isStripe = fract(gx / 12) < 0.5
  r = isStripe ? 0.2 : 0.185
  g = isStripe ? 0.15 : 0.137
  b = isStripe ? 0.27 : 0.25
  put(gy < 62, 0.16, 0.105, 0.17)
  put(gy < 62 && fract(gx / 16) < 0.07, 0.11, 0.07, 0.12)
  put(gy >= 60 && gy < 63, 0.29, 0.19, 0.24)
  put(gy < FLOOR, 0.27, 0.165, 0.15)
  put(gy < FLOOR && (fract(gy / 8) < 0.13 || (fract((gx + floor(gy / 8) * 23) / 47) < 0.025)), 0.19, 0.11, 0.11)
  put(gy >= FLOOR && gy < FLOOR + 3, 0.23, 0.15, 0.2)

  // The window: a wide frame of twelve panes, a city in the rain behind it, and a seat under it.
  const wx = gx - floor(cols * WINDOW_AT)
  const isFrame = abs(wx) < 49 && gy >= 62 && gy < 134
  const isGlass = abs(wx) < 46 && gy >= 65 && gy < 131
  put(isFrame, 0.42, 0.28, 0.27)
  const sky = floor((gy - 65) / 11)
  put(isGlass, 0.075 + 0.008 * (6 - sky), 0.1 + 0.013 * (6 - sky), 0.22 + 0.022 * (6 - sky))
  const tower = floor((wx + 100) / 11)
  const inTower = wx + 100 - tower * 11
  const top = 84 + floor(34 * hash(tower, 7))
  put(isGlass && inTower < 10 && gy < top, 0.055, 0.075, 0.17)
  const lamp = hash(tower * 5 + floor(inTower / 3), floor(gy / 4))
  put(isGlass && inTower < 9 && gy < top - 2 && fract(inTower / 3) > 0.3 && fract(gy / 4) > 0.4 && lamp > 0.6, lamp > 0.88 ? 0.55 : 0.95, lamp > 0.88 ? 0.8 : 0.72, lamp > 0.88 ? 0.95 : 0.4)
  glass = isGlass ? 1 : glass
  put(isGlass && (abs(abs(wx) - 16) < 1 || abs(gy - 97) < 1), 0.42, 0.28, 0.27)
  put(isFrame && gy === 133, 0.56, 0.39, 0.36)
  const curtain = abs(wx) >= 47 && abs(wx) < 62 && gy >= 66 && gy < 139
  put(curtain, fract(wx / 5) < 0.5 ? 0.36 : 0.29, fract(wx / 5) < 0.5 ? 0.2 : 0.155, fract(wx / 5) < 0.5 ? 0.42 : 0.35)
  put(abs(wx) < 65 && gy >= 138 && gy < 141, 0.5, 0.36, 0.3)
  put(abs(wx) < 54 && gy >= FLOOR && gy < 55, 0.31, 0.2, 0.2)
  put(abs(wx) < 54 && gy >= FLOOR + 3 && gy < 52 && fract((wx + 54) / 27) > 0.06, 0.25, 0.155, 0.17)
  put(abs(wx) < 55 && gy >= 55 && gy < 61, 0.5, 0.33, 0.44)
  put(abs(wx) < 55 && gy === 60, 0.62, 0.43, 0.54)

  // On the left: a cabinet for the record player, records leaning under it, and a plant on top.
  const px = gx - floor(cols * PLAYER_AT)
  put(abs(px) < 21 && gy >= FLOOR + 3 && gy < 62, 0.45, 0.28, 0.2)
  put(abs(px) < 19 && gy >= FLOOR + 5 && gy < 58, 0.17, 0.1, 0.11)
  const sleeve = floor((px + 19) / 2)
  put(abs(px) < 19 && px > -19 && gy >= FLOOR + 5 && gy < 54 - floor(3 * hash(sleeve, 3)), 0.3 + 0.6 * hash(sleeve, 11), 0.25 + 0.45 * hash(sleeve, 12), 0.32 + 0.5 * hash(sleeve, 13))
  put(abs(px) < 19 && gy >= FLOOR + 5 && gy < 58 && abs(px) < 1, 0.45, 0.28, 0.2)
  put((abs(px + 18) < 2 || abs(px - 17) < 2) && gy >= FLOOR && gy < FLOOR + 4, 0.3, 0.18, 0.14)
  put(abs(px) < 22 && gy >= 60 && gy < 63, 0.56, 0.36, 0.26)
  put(px >= -19 && px < 9 && gy >= 63 && gy < 69, 0.74, 0.45, 0.3)
  put(px >= -19 && px < 9 && gy >= 67 && gy < 69, 0.88, 0.6, 0.42)

  // A rug, and the beanbag on it.
  const rug = gx - floor(cols * 0.26)
  put(gy >= 12 && gy < 24 && abs(rug) < 46 - abs(gy - 18) * 0.8, 0.5, 0.24, 0.32)
  put(gy >= 14 && gy < 22 && abs(rug) < 42 && fract((rug + gy) / 8) < 0.3, 0.72, 0.42, 0.42)
  const bx = gx - floor(cols * BAG_AT)
  const by = gy - 22
  const bag = (bx * bx) / 560 + ((by - 10) * (by - 10)) / 200
  put(bag < 1 && gy >= 22, 0.26, 0.44, 0.56)
  put(bag < 1 && gy >= 22 && bx < -8 && by < 14, 0.2, 0.35, 0.47)
  put(bag < 1 && bag > 0.82 && by > 12, 0.38, 0.58, 0.68)

  // A shelf over the desk: books, a cassette, and a round clock beside it.
  const dx = gx - floor(cols * DESK_AT)
  put(abs(dx) < 25 && gy >= 110 && gy < 113, 0.5, 0.32, 0.23)
  const book = floor((dx + 25) / 3)
  const tall = 8 + floor(6 * hash(book, 21))
  put(dx > -24 && dx < 6 && gy >= 113 && gy < 113 + tall && fract((dx + 25) / 3) > 0.02, 0.35 + 0.55 * hash(book, 31), 0.28 + 0.4 * hash(book, 32), 0.32 + 0.45 * hash(book, 33))
  put(dx > -24 && dx < 6 && gy === 113 + 3 && hash(book, 40) > 0.5 && fract((dx + 25) / 3) > 0.02, 0.95, 0.85, 0.6)
  put(dx >= 9 && dx < 22 && gy >= 113 && gy < 121, 0.9, 0.82, 0.68)
  put(dx >= 10 && dx < 21 && gy >= 116 && gy < 120, 0.86, 0.42, 0.42)
  put((abs(dx - 13) < 1.5 || abs(dx - 18) < 1.5) && gy >= 117 && gy < 119, 0.12, 0.08, 0.12)

  // The desk, with drawers on the right.
  put(abs(dx) < 27 && gy >= FLOOR && gy < 58, 0.34, 0.205, 0.165)
  put(dx >= -24 && dx < 8 && gy >= FLOOR && gy < 53, 0.13, 0.08, 0.1)
  put(dx >= 10 && dx < 25 && gy >= FLOOR + 2 && gy < 54 && fract((gy - FLOOR) / 8) > 0.13, 0.42, 0.26, 0.2)
  put(dx >= 16 && dx < 19 && gy >= FLOOR + 2 && gy < 54 && floor(fract((gy - FLOOR) / 8) * 8) === 4, 0.85, 0.66, 0.36)

  // A poster of a ringed planet on the left wall, and a plant that hangs from a hook.
  const ox = gx - floor(cols * 0.215)
  put(abs(ox) < 14 && gy >= 88 && gy < 124, 0.1, 0.12, 0.26)
  put((abs(ox) === 13 && gy >= 88 && gy < 124) || (abs(ox) < 14 && (gy === 88 || gy === 123)), 0.78, 0.66, 0.6)
  const oy = gy - 107
  put(ox * ox + oy * oy < 42, 0.98, 0.66, 0.42)
  put(ox * ox + oy * oy < 42 && oy < -1, 0.88, 0.5, 0.4)
  put(abs(oy - ox * 0.35) < 1 && abs(ox) < 11 && (ox * ox + oy * oy > 42 || oy < 0), 0.95, 0.9, 0.75)
  put(abs(ox) < 12 && gy > 90 && gy < 122 && hash(gx, gy) > 0.97, 0.9, 0.92, 1)
  return vec4(r, g, b, glass)
})

const life: Buffer = buffer({ size: [WIDE, ROWS], filter: 'nearest' }, (p): vec4 => {
  const cols = (size.x / size.y) * ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  const still = room.at(vec2(gx, gy))
  let r = still.x
  let g = still.y
  let b = still.z
  let shine = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
  }
  const box = (x0: number, y0: number, x1: number, y1: number) => gx >= x0 && gx < x1 && gy >= y0 && gy < y1
  let wave = 0
  for (const finger of pointers) {
    wave = max(wave, finger.down * clamp(1.6 - finger.age, 0, 1))
  }
  const beat = time * BEAT
  const nod = fract(beat) < 0.42 ? 1 : 0

  // Rain on the glass: streaks far off, and drops that slide down the panes.
  if (still.w > 0.5) {
    const lane = floor((gx + floor(gy * 0.2)) / 3)
    const fall = gy / 26 + time * (1.5 + 0.7 * hash(lane, 2))
    const isStreak = hash(lane + 3, floor(fall)) > 0.55 && fract(fall) < 0.24 && fract((gx + floor(gy * 0.2)) / 3) < 0.34
    put(isStreak, r + 0.12, g + 0.15, b + 0.2)
    const bead = floor(gx / 7)
    const run = gy / 60 + time * (0.1 + 0.12 * hash(bead, 5)) + 0.04 * sin(gy * 0.5)
    const has = hash(bead + 8, floor(run))
    const spot = gx - bead * 7 - floor(5 * has)
    const at = fract(run)
    put(has > 0.35 && spot === 0 && at < 0.3 && at > 0.02, r + 0.09, g + 0.12, b + 0.17)
    put(has > 0.35 && spot >= 0 && spot < 2 && at < 0.05, 0.62, 0.76, 0.92)
  }

  // String lights along the top of the wall, warm, each breathing in its own time.
  const wire = wireAt(gx, cols)
  put(abs(gy - wire) < 0.7, 0.1, 0.075, 0.13)
  const bulb = floor(gx / 8)
  const isBulb = fract(gx / 8) < 0.25 && gy < wire && gy > wire - 3.2
  const glow = 0.74 + 0.26 * sin(time * 1.1 + bulb * 1.7)
  put(isBulb, glow, 0.78 * glow, 0.42 * glow)
  shine = isBulb ? glow : shine

  // One Clawd at twice the grid, about the middle of its feet.
  const clawd = (ox: number, oy: number, arms: number, seed: number, sleepy: number, phones: number) => {
    const cx = floor(ox / 2)
    const cy = floor(oy / 2)
    if (cx >= -8 && cx < 8 && cy >= 0 && cy < 12) {
      const isBody = cy >= 2 && cy < 8 && cx >= -5 && cx < 5
      const leftAt = arms > 0.5 && arms < 1.5 ? 6 : 4
      const isArm = cx < 0 ? cx >= -7 && (cy === leftAt || cy === leftAt + 1) : cx < 7 && (cy === 4 || cy === 5)
      put(phones < 0.5 && cy < 2 && (cx === -4 || cx === -2 || cx === 1 || cx === 3), 0.77, 0.39, 0.25)
      put(isBody || isArm, 0.85, 0.47, 0.34)
      const isShut = sleepy > 0.5 || fract(time / 4.7 + seed) < 0.035
      put(isBody && (cy === 5 || (cy === 6 && !isShut)) && (cx === -3 || cx === 2), 0.08, 0.06, 0.12)
      put(sleepy > 0.5 && isBody && cy === 5 && (cx === -4 || cx === 3), 0.08, 0.06, 0.12)
      // Headphones: a band over the head and a cup on each side.
      put(phones > 0.5 && cy === 8 && cx >= -5 && cx < 5, 0.55, 0.42, 0.95)
      put(phones > 0.5 && (cx === -6 || cx === 5) && cy >= 4 && cy < 9, 0.55, 0.42, 0.95)
      put(phones > 0.5 && (cx === -6 || cx === 5) && cy >= 5 && cy < 7, 0.8, 0.72, 1)
    }
  }

  // Asleep on the window seat, under a blanket that rises and falls.
  const s1 = floor(cols * WINDOW_AT) - 24
  const breath = sin(time * 1.3) > 0 ? 1 : 0
  clawd(gx - s1, gy - 59, 0, 0.2, 1, 0)
  put(box(s1 - 13, 61, s1 + 15, 67 + breath), fract((gx + gy) / 6) < 0.5 ? 0.36 : 0.28, fract((gx + gy) / 6) < 0.5 ? 0.62 : 0.5, fract((gx + gy) / 6) < 0.5 ? 0.6 : 0.52)
  for (const k of range(2)) {
    const t = fract(time * 0.22 + k * 0.5)
    const zx = gx - s1 - 14 - floor(9 * t)
    const zy = gy - 80 - floor(15 * t)
    const big = k < 0.5 ? 5 : 4
    put(t < 0.9 && zx >= 0 && zx < big && zy >= 0 && zy < big && (zy === 0 || zy === big - 1 || zx === zy), 0.86, 0.84, 1)
  }

  // The record player: a record that turns, an arm, and beside it a speaker that thumps.
  const px = gx - floor(cols * PLAYER_AT)
  const disc = px + 7
  put(abs(disc) < 11 && gy >= 69 && gy < 71, 0.07, 0.06, 0.1)
  put(abs(disc) < 11 && gy >= 69 && gy < 71 && fract(disc / 11 + time * 0.55) < 0.16, 0.3, 0.28, 0.4)
  put(abs(disc) < 3 && gy >= 69 && gy < 71, 0.95, 0.5, 0.36)
  put((px === 5 && gy >= 69 && gy < 76) || (gy === 75 && px <= 5 && px > -2) || (px === -2 && gy >= 71 && gy < 75), 0.75, 0.75, 0.82)
  put(box(gx - px + 11, 63, gx - px + 22, 83), 0.2, 0.13, 0.16)
  const thump = 1 - fract(beat)
  const cone = (px - 16) * (px - 16) + (gy - 69) * (gy - 69)
  put(cone < 17 + 6 * thump, 0.42, 0.36, 0.5)
  put(cone < 8 + 5 * thump, 0.12, 0.1, 0.16)
  put((px - 16) * (px - 16) + (gy - 78) * (gy - 78) < 6, 0.5, 0.44, 0.58)

  // Notes that drift up from the record, and a burst of them on a press.
  const note = (nx: number, ny: number, hue: number, isOn: boolean) => {
    const u = gx - nx
    const v = gy - ny
    const isInk = isOn && ((u >= 0 && u < 3 && v >= 0 && v < 2) || (u === 2 && v >= 0 && v < 8) || (u >= 2 && u < 5 && v >= 6 && v < 8))
    put(isInk, hue < 1 ? 1 : hue < 2 ? 0.55 : 0.75, hue < 1 ? 0.76 : hue < 2 ? 0.9 : 0.68, hue < 1 ? 0.42 : hue < 2 ? 0.95 : 1)
    shine = isInk ? 0.6 : shine
  }
  for (const k of range(4)) {
    const t = fract(time * 0.13 + k * 0.25)
    note(floor(cols * PLAYER_AT) - 10 + floor(22 * t + 4 * sin(t * 9 + k * 2)), 78 + floor(52 * t), k < 2 ? 0 : k < 3 ? 1 : 2, t < 0.94)
  }
  for (const finger of pointers) {
    if (finger.down > 0.5 && finger.age < 1.3) {
      const t = finger.age
      for (const k of range(5)) {
        note(floor((finger.at.x / size.y) * ROWS) + floor((k - 2) * 15 * t) - 2, floor((finger.at.y / size.y) * ROWS) + floor(34 * t - 9 * t * t - abs(k - 2) * 5 * t), k < 2 ? 0 : k < 4 ? 1 : 2, true)
      }
    }
  }

  // In the beanbag, reading: the eyes go along the lines and a page turns now and then.
  const c2 = floor(cols * BAG_AT)
  clawd(gx - c2, gy - 32 - (wave > 0 ? floor(3 * abs(sin(time * 7))) : 0), wave > 0.05 ? 1 : 0, 0.5, 0, 0)
  put(box(c2 - 10, 32, c2 + 10, 41) && !(wave > 0.05 && gx < c2), 0.72, 0.28, 0.32)
  put(box(c2 - 9, 33, c2 + 9, 40) && wave <= 0.05, 0.96, 0.92, 0.84)
  put(box(c2 - 1, 32, c2 + 1, 41) && wave <= 0.05, 0.6, 0.22, 0.28)
  put(box(c2 - 7, 35, c2 - 2, 36) || box(c2 - 7, 37, c2 - 3, 38) || box(c2 + 2, 35, c2 + 7, 36) || box(c2 + 2, 37, c2 + 6, 38), wave > 0.05 ? r : 0.66, wave > 0.05 ? g : 0.6, wave > 0.05 ? b : 0.6)
  const turn = fract(time / 9)
  put(turn < 0.07 && wave <= 0.05 && box(c2 + 8 - floor(turn * 230), 34, c2 + 10 - floor(turn * 230), 45), 1, 0.97, 0.9)

  // At the desk, behind its laptop: nodding along, typing, and a mug that steams.
  const d = floor(cols * DESK_AT)
  const dx = gx - d
  clawd(dx + 5, gy - 57 + nod, wave > 0.05 ? 1 : 0, 0.8, 0, 1)
  put(abs(dx) < 29 && gy >= 56 && gy < 60, 0.56, 0.36, 0.26)
  put(abs(dx) < 29 && gy === 59, 0.68, 0.46, 0.33)
  const tap = fract(time * 5) < 0.5 ? 1 : 0
  // The laptop, its back to us, with a small light on the lid, and two hands that tap behind it.
  put(wave <= 0.05 && (box(d - 14, 64 + tap, d - 11, 68 + tap) || box(d + 1, 65 - tap, d + 4, 69 - tap)), 0.77, 0.4, 0.27)
  put(box(d - 13, 60, d + 3, 67), 0.42, 0.45, 0.58)
  put(box(d - 13, 66, d + 3, 67), 0.6, 0.64, 0.78)
  put(box(d - 6, 63, d - 4, 65), 0.75, 0.92, 1)
  // The mug, on the right of the laptop.
  put(box(d + 9, 60, d + 15, 67) || (box(d + 15, 61, d + 17, 66) && !box(d + 15, 62, d + 16, 65)), 0.36, 0.66, 0.68)
  put(box(d + 9, 63, d + 15, 64), 0.9, 0.94, 0.9)
  for (const k of range(2)) {
    const t = fract(time * 0.35 + k * 0.5)
    const sx = d + 11 + k * 2 + floor(1.8 * sin(t * 7 + k * 3))
    const sy = 68 + floor(13 * t)
    put(gx === sx && gy >= sy && gy < sy + 3 && t < 0.85, 0.72, 0.68, 0.76)
  }
  // The lamp: a base, a bent neck, and a shade with the bulb under it.
  put(box(d + 18, 60, d + 26, 62) || box(d + 21, 62, d + 23, 92) || box(d + 14, 91, d + 23, 93), 0.86, 0.62, 0.3)
  const shade = dx - 12
  const isShade = gy >= 87 && gy < 96 && abs(shade) < 3 + (96 - gy) * 0.62
  put(isShade, 0.96, 0.72, 0.36)
  put(gy >= 85 && gy < 87 && abs(shade) < 6, 1, 0.95, 0.74)
  shine = gy >= 85 && gy < 87 && abs(shade) < 6 ? 1 : shine
  return vec4(r, g, b, shine)
})

const night = picture(p => {
  const px = size.y / ROWS
  const cols = size.x / px
  const c = life.at(vec2(min(floor(p.point.x / px), WIDE - 1), min(floor(p.point.y / px), ROWS - 1)))
  const x = p.point.x / px
  const y = p.point.y / px
  // A pointer turns the lamps up a little near itself.
  let near = 0
  for (const finger of pointers) {
    const fx = (p.point.x - finger.at.x) / px
    const fy = (p.point.y - finger.at.y) / px
    near = max(near, clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1)) * (1 - (fx * fx + fy * fy) / 1500))
  }
  // The desk lamp's pool of light, the string lights along the top, and the window's cold glow.
  const lx = x - cols * DESK_AT - 11
  const ly = y - 80
  const lamp = ((0.42 + 0.012 * sin(time * 9)) / (1 + (lx * lx + ly * ly * 0.8) / 1000)) * (1 - 0.4 * clamp((y - 82) / 14, 0, 1))
  const top = 0.3 * clamp((y - 112) / 32, 0, 1)
  const wx = x - cols * WINDOW_AT
  const wy = y - 98
  const cold = 0.16 / (1 + (wx * wx * 0.35 + wy * wy) / 900)
  const warm = lamp + top + near * 0.3
  const lit = 1.02 + warm * 0.85
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.6 * (ex * ex + ey * ey)
  // Quieter behind the chat, so its words stay easy to read.
  const calm = 1 - 0.3 * smoothstep(0.3, 0.38, p.point.x / size.x) * (1 - smoothstep(0.78, 0.86, p.point.x / size.x))
  const glow = c.w > 0.5 ? 1.15 : 1
  return vec4(min((c.x * lit + warm * 0.09 + cold * 0.05) * glow, 1) * frame * calm, min((c.y * (lit - warm * 0.2) + warm * 0.04 + cold * 0.09) * glow, 1) * frame * calm, min((c.z * (lit - warm * 0.42) + cold * 0.2) * glow, 1) * frame * calm, 1)
})

export default shader({ fps: 30, passes: [room, life, night] })
