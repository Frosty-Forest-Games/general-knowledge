// Size rules for every picture and sound, in one place. Used by fetch-media.ts (new downloads),
// shrink-media.ts (applies the rules to files already downloaded) and validate-data.ts (warns
// about anything over its limit). Chosen with the owner in December 2026 so that all 197
// countries fit in GitHub Pages' 1 GB: tests showed quality 75 / 1000 px gave files a third
// bigger with no visible difference on an iPhone, and 240 px thumbnails looked soft in the
// 150 px picture strips.

/** Longest side in pixels, and WebP quality, for each kind of picture. */
export const RULES = {
  large: { px: 960, quality: 58 }, // photos and paintings on the page and in the full-screen viewer
  portrait: { px: 400, quality: 70 }, // people's portraits (artists, writers…)
  thumb: { px: 320, quality: 60 }, // small version for list rows and picture strips
  arms: { px: 640, quality: 90 }, // detailed coat-of-arms drawings turned into WebP
  leader: { width: 240, height: 300, quality: 70 }, // leaders' portraits, cropped to the face
} as const

/** Drawings (SVG) bigger than this are turned into WebP. */
export const SVG_MAX_BYTES = 150_000

/** Sounds: AAC in .m4a, one channel (every iPhone plays it). */
export const SOUND = {
  music: '48k', // anthems
  speech: '40k', // single words
  maxMusicBytes: 1_200_000, // the longest anthems are about 900 KB
  maxSpeechBytes: 60_000,
} as const

/** The rule for a picture, from where it sits in a data file (e.g. ["people", "artists", "0", "portrait"]). */
export function ruleFor(path: string[], isArms = false): { px: number; quality: number } {
  if (isArms) return RULES.arms
  if (path.includes('leaders')) return { px: RULES.leader.height, quality: RULES.leader.quality }
  if (path.includes('portrait')) return RULES.portrait
  return RULES.large
}
