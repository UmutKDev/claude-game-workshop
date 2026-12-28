# Duskway media

Stills and clips of the worked example in [examples/duskway/](../../../examples/duskway/README.md), made on 2026-12-28 from frames the game sent in record mode: seed 7341, the scripted demo, one macOS laptop, a Chromium-based browser pane. Nothing here comes from outside the repository.

- `stages.gif`: the comparison frame (step 1487, the hit on husk 11) at stages 1 to 6, 1.3 s each, 800x450.
- `stages.jpg`: the same six stills as one sheet, 1499x564.
- `final-blow.gif`: the final blow on the keeper at stage 4 (left) and at stage 5 (right), 33 frames at 15 a second, 800x224.
- `run.gif`: a stretch of the finished run at stage 6, 92 frames at 15 a second, 480x270, 64 colours.

## Remake them

Run everything from `examples/duskway/`, in bash or zsh. `F` is a folder outside the project for the recorded sets: set it in every terminal that uses it. The last block needs FFmpeg on PATH.

```bash
python3 -m http.server 8770 --bind 127.0.0.1            # terminal 1
F=~/duskway-frames; node tools/capture-server.mjs --out "$F" --port 8766    # terminal 2
```

Open each address below. The page title becomes `recorded <set> <frames>` when its set is written. A still is 1280x720. At stages 5 and 6 four frames are recorded and the third is used: the hit stop holds step 1487, so the pose is the one of stages 1 to 4 and the sparks are two ticks old.

```
http://localhost:8770/?stage=1&record=cap-1&post=http://127.0.0.1:8766&fromStep=1487&frames=1&caption=1%20Blockout
http://localhost:8770/?stage=2&record=cap-2&post=http://127.0.0.1:8766&fromStep=1487&frames=1&caption=2%20Light%20and%20grounding
http://localhost:8770/?stage=3&record=cap-3&post=http://127.0.0.1:8766&fromStep=1487&frames=1&caption=3%20Surface
http://localhost:8770/?stage=4&record=cap-4&post=http://127.0.0.1:8766&fromStep=1487&frames=1&caption=4%20Atmosphere
http://localhost:8770/?stage=5&record=cap-5&post=http://127.0.0.1:8766&fromStep=1487&frames=4&caption=5%20Hit%20feel%20and%20sound
http://localhost:8770/?stage=6&record=cap-6&post=http://127.0.0.1:8766&fromStep=1487&frames=4&caption=6%20Finishing
http://localhost:8770/?stage=4&record=fin-4&post=http://127.0.0.1:8766&capture=640x360&fromStep=2529&frames=66&every=2&caption=Stage%204:%20rules%20only
http://localhost:8770/?stage=5&record=fin-5&post=http://127.0.0.1:8766&capture=640x360&fromStep=2529&frames=66&every=2&caption=Stage%205:%20hit%20feel
http://localhost:8770/?stage=6&record=run-6&post=http://127.0.0.1:8766&capture=640x360&fromStep=690&frames=120&every=4
```

The final blow keeps every second recorded frame, and the run keeps frames 0004 to 0095:

```bash
F=~/duskway-frames
mkdir "$F/fin-4h" "$F/fin-5h" "$F/run-6s"
for i in $(seq 0 32); do for s in 4 5; do cp "$F/fin-$s/$(printf %04d $((i * 2))).png" "$F/fin-${s}h/$(printf %04d $i).png"; done; done
for i in $(seq 0 91); do cp "$F/run-6/$(printf %04d $((i + 4))).png" "$F/run-6s/$(printf %04d $i).png"; done

OUT=../../docs/media/duskway
node tools/make-media.mjs hold  "$OUT/stages.gif" "$F"/cap-{1,2,3,4}/0000.png "$F"/cap-{5,6}/0002.png --seconds 1.3
node tools/make-media.mjs sheet "$OUT/stages.jpg" "$F"/cap-{1,2,3,4}/0000.png "$F"/cap-{5,6}/0002.png --width 1500
node tools/make-media.mjs side  "$F/fin-4h" "$F/fin-5h" "$OUT/final-blow.gif" --fps 15
node tools/make-media.mjs gif   "$F/run-6s" "$OUT/run.gif" --fps 15 --width 480 --colors 64
node tools/make-media.mjs report "$OUT/stages.gif" "$OUT/stages.jpg" "$OUT/final-blow.gif" "$OUT/run.gif"
```

`report` prints 4.33 MB for the four files and exits 0: each is under 2.5 MB and the total is under 8 MB.

What was checked: on 2026-12-29 the nine addresses were loaded again on the same machine and browser, the last block was run on the new sets with another output folder, and it gave these four files byte for byte.
