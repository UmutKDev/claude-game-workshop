// The stage 5 values: everything about how a hit feels that can be tried. They are not rules, so
// they do not live in `tuning` (design/owner-answers.md, 28). Every value is a start value and
// untried: change one at a time and replay the same hit (capture point P2 of design/levels.md).
// Times are seconds of tick time, lengths are metres. Pure data.
export const FEEL = Object.freeze({
  accent: 0xfff3d0, // the hit accent of design/art-bible.md: the arc, the flash and the sparks, and nothing else
  // Hit stop, by what was struck. At 60 ticks a second these are 3, 4 and 6 frames that run no step.
  hitStop: Object.freeze({ husk: 3 / 60, keeper: 4 / 60, final: 6 / 60 }),
  // Slow motion on the final blow: the steps run at `scale` for `seconds`, after that blow's hit stop.
  slow: Object.freeze({ scale: 0.3, seconds: 0.7 }),
  flash: 0.1, // the struck body stays in the accent colour this long
  arc: Object.freeze({
    samples: 32, // the pool: tip positions the strip is drawn through
    seconds: 0.14, // a sample narrows to nothing over this long, so the arc is gone long before the recovery ends
    width: 0.35, // of the strip at its newest sample, across the road
    opacity: 0.75,
    angle: 0.12, // radians of staff turn between two samples
    spread: 0.008, // a sample counts as this much older than the next: the strip tapers to its start and shrinks towards the tip
  }),
  sparks: Object.freeze({
    pool: 48,
    count: 14, // thrown by one hit
    size: 0.11,
    speed: Object.freeze([8, 13]), // along the hit's direction, metres a second: faster than the runner, so they fly away from it
    spread: 3, // across the road, either way
    lift: 4, // upwards, at most
    gravity: 12,
    life: Object.freeze([0.18, 0.34]),
  }),
  // Camera shake: the offset swings at `hertz` and dies away over `seconds`. Sizes by what was struck.
  shake: Object.freeze({ seconds: 0.2, hertz: 17, husk: 0.05, keeper: 0.1, final: 0.18 }),
})
