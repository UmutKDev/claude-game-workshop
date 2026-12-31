# Duskway media

Stills and clips of the worked example in [examples/duskway/](../../../examples/duskway/README.md), made on 2027-01-01, after the movement of the figures was repaired, from frames the game sent in record mode: seed 7341, the scripted demo, one MacBook Pro, Chromium 156 without a window. The models in them are CC0, by Kay Lousberg.

- `title.jpg`: the title screen with its menu, a screenshot of the page at 1280x720.
- `stages.gif`: the comparison frame (step 1025, the hit on husk 7) at stages 1 to 8, 1.3 s each, 800x450.
- `stages.jpg`: the same eight stills as one sheet.
- `final-blow.webp`: the final blow on the keeper at stage 6 (left) and at stage 8 (right), 80 frames at 20 a second.
- `run.webp`: three stretches of the finished run, one in each region, 244 frames at 20 a second: a group of husks, the first archer and its bolts, and the keeper with its shield.

The clips are animated WebP. A textured world under a moving camera changes in every pixel, and as a GIF the run would be several times as large.

## Remake them

Run everything from `examples/duskway/`, in bash or zsh. `F` is a folder outside the project for the recorded sets. The last block needs FFmpeg with libwebp on PATH.

```bash
python3 -m http.server 8770 --bind 127.0.0.1            # terminal 1
F=~/duskway-frames; node tools/capture-server.mjs --out "$F" --port 8766    # terminal 2
```

Open each address below. The page title becomes `recorded <set> <frames>` when its set is written. At stages 7 and 8 the sixth frame is used: the hit stop and the flash are over and the trail is still there.

```
http://localhost:8770/?stage=1&record=cap-1&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=1%20Blockout
http://localhost:8770/?stage=2&record=cap-2&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=2%20Light%20and%20grounding
http://localhost:8770/?stage=3&record=cap-3&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=3%20Surface
http://localhost:8770/?stage=4&record=cap-4&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=4%20Characters%20and%20animation
http://localhost:8770/?stage=5&record=cap-5&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=5%20World
http://localhost:8770/?stage=6&record=cap-6&post=http://127.0.0.1:8766&fromStep=1025&frames=1&caption=6%20Atmosphere
http://localhost:8770/?stage=7&record=cap-7&post=http://127.0.0.1:8766&fromStep=1025&frames=10&caption=7%20Hit%20feel%20and%20sound
http://localhost:8770/?stage=8&record=cap-8&post=http://127.0.0.1:8766&fromStep=1025&frames=10&caption=8%20Finishing
http://localhost:8770/?stage=6&record=fin-6&post=http://127.0.0.1:8766&capture=640x360&fromStep=4036&frames=80&every=2&caption=Stage%206:%20no%20hit%20feel
http://localhost:8770/?stage=8&record=fin-8&post=http://127.0.0.1:8766&capture=640x360&fromStep=4036&frames=80&every=2&caption=Stage%208:%20hit%20feel%20and%20finishing
http://localhost:8770/?stage=8&record=run-a&post=http://127.0.0.1:8766&capture=960x540&fromStep=940&frames=60&every=3
http://localhost:8770/?stage=8&record=run-b&post=http://127.0.0.1:8766&capture=960x540&fromStep=1560&frames=74&every=3
http://localhost:8770/?stage=8&record=run-c&post=http://127.0.0.1:8766&capture=960x540&fromStep=3890&frames=110&every=3
```

```bash
F=~/duskway-frames; OUT=../../docs/media/duskway
node tools/make-media.mjs hold  "$OUT/stages.gif" "$F"/cap-{1,2,3,4,5,6}/0000.png "$F"/cap-{7,8}/0005.png --seconds 1.3
node tools/make-media.mjs sheet "$OUT/stages.jpg" "$F"/cap-{1,2,3,4,5,6}/0000.png "$F"/cap-{7,8}/0005.png
node tools/make-media.mjs side  "$F/fin-6" "$F/fin-8" "$OUT/final-blow.webp" --fps 20 --width 960 --quality 55
node tools/make-media.mjs clip  "$F/run-a" "$F/run-b" "$F/run-c" "$OUT/run.webp" --fps 20 --width 640 --quality 45
node tools/make-media.mjs report "$OUT"/title.jpg "$OUT"/stages.gif "$OUT"/stages.jpg "$OUT"/final-blow.webp "$OUT"/run.webp --max-file-mb 4
```
