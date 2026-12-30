// Screen colours. The normal theme is dark blue. The high contrast theme uses
// pure black, white and yellow, for bright outdoor light.
// No imports on purpose, so the test can load it in Node.

const NORMAL = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
  warn: 0xffb74d,
  row: 0x18213a,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

const HIGH_CONTRAST = {
  bg: 0x000000,
  white: 0xffffff,
  grey: 0xf0f0f0,
  accent: 0xffff00,
  warn: 0xffa000,
  row: 0x202020,
  button: 0x303030,
  buttonPress: 0x606060,
}

export function themeColors(settings) {
  return settings && settings.contrast === true ? HIGH_CONTRAST : NORMAL
}
