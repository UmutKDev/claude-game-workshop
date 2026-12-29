// The stage 7 values: everything about how a hit feels that can be tried. They are not rules, so
// they do not live in `tuning` (design/owner-answers.md, 28). Every value is a start value and
// untried: change one at a time and replay the same hit (capture point P2 of design/levels.md).
// Times are seconds of tick time, lengths are metres. Pure data.
export const FEEL = Object.freeze({
  accent: 0xfff3d0, // the hit accent of design/art-bible.md: the arc, the flash and the sparks, and nothing else
  // Hit stop, by what was struck or what struck the runner. At 60 ticks a second these are 2 to 7 frames that run no step.
  hitStop: Object.freeze({ husk: 3 / 60, stalker: 3 / 60, archer: 3 / 60, keeper: 5 / 60, final: 7 / 60, bolt: 2 / 60, blocked: 3 / 60, hurt: 5 / 60 }),
  // Slow motion on the final blow: the steps run at `scale` for `seconds`, after that blow's hit stop.
  slow: Object.freeze({ scale: 0.3, seconds: 0.7 }),
  flash: 0.08, // the struck body is one flat colour this long
  flashColour: 0xf0d49c, // the accent, darker: below the threshold of the bloom, so the keeper does not burn out the frame
  arc: Object.freeze({
    samples: 32, // the pool: tip positions the strip is drawn through
    seconds: 0.14, // a sample narrows to nothing over this long, so the arc is gone long before the recovery ends
    width: 0.35, // of the strip at its newest sample, across the road
    opacity: 0.75,
    angle: 0.12, // radians of staff turn between two samples
    spread: 0.008, // a sample counts as this much older than the next: the strip tapers to its start and shrinks towards the tip
  }),
  // The slash of the rigged warden (slash.js): from `inner` to `outer` metres in front of the hand.
  slash: Object.freeze({
    samples: 40,
    seconds: 0.2,
    inner: 1.0,
    outer: 3.2, // from the hand, which is a little ahead of the runner: the rule strikes at 3.4 m
    angle: 0.1, // radians between two samples
    spread: 0.004,
    tip: 6, // samples over which the leading end runs out
    colour: Object.freeze([1.15, 0.78, 0.34]), // light added to what is behind it; above 1 so that it glows in stage 8
  }),
  sparks: Object.freeze({
    pool: 48,
    count: 14, // thrown by one hit
    size: 0.26, // of the soft spot: the bright middle is about a third of it
    speed: Object.freeze([8, 13]), // along the hit's direction, metres a second: faster than the runner, so they fly away from it
    spread: 3, // across the road, either way
    lift: 4, // upwards, at most
    gravity: 12,
    life: Object.freeze([0.18, 0.34]),
  }),
  // Dust: under each foot, where the dead get up and where they fall. Soft grey puffs that hang.
  dust: Object.freeze({ pool: 72, size: 1.5, colour: 0xd8c4b4, opacity: 0.42, speed: Object.freeze([-0.6, 0.8]), spread: 1.1, lift: 1.3, gravity: 1.1, life: Object.freeze([0.4, 0.85]), foot: 3, rise: 10, fall: 14 }),
  // Bones that fly off a felled enemy, bounce and lie still for a moment: `floor` is the road at 0.25 m and half a bone.
  bones: Object.freeze({ pool: 20, size: 0.55, count: 4, last: 12, speed: Object.freeze([3, 9]), spread: 3.4, lift: 6, gravity: 17, life: Object.freeze([0.9, 1.5]), floor: 0.31 }),
  // Camera shake: the offset swings at `hertz` and dies away over `seconds`. Sizes by what was struck.
  shake: Object.freeze({ seconds: 0.2, hertz: 17, husk: 0.05, stalker: 0.06, archer: 0.05, keeper: 0.12, final: 0.2, bolt: 0.035, blocked: 0.08, hurt: 0.16 }),
})
