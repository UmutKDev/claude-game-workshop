# Rhythm game

The player presses exactly when the music asks for it. It stays good because the presses seem to play the song and become more exact each time.

**Ask once:** Should the player hit exact notes that come towards a line, or play another kind of game in which everything happens on the beat? Without
an answer: four lanes with falling notes and one song of 60 to 90 seconds at a steady tempo, made for the game or under a free licence.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Falling notes in lanes | 4 to 7 lanes, one key each; notes slide to a line; the clearest rules and the easiest to build | Dance Dance Revolution, beatmania IIDX, Guitar Hero, osu!mania, Friday Night Funkin' |
| Notes at places on the screen | the right place and the right time; a shrinking ring shows the moment | osu!, Cytus, Deemo |
| One button, learn the beat | listening instead of reading; every level is one musical idea | Rhythm Heaven, Rhythm Doctor |
| Runner moved by music | obstacles stand on the beat; roughly right is enough | Rhythm Quest, Bit.Trip Runner |
| Another genre on the beat | the challenge is tactics; the beat only sets the pace | Crypt of the NecroDancer, Metal: Hellsinger |

## The first version

- **Has:** one song with a steady, known tempo, a list of about 60 seconds of notes made by hand, four lanes, each press judged good, fine or missed and
  early or late, combo and score, a result with the average deviation in milliseconds, one number for the delay of the sound, restart. Other kinds
  keep the song, the judging and the restart and put their own form of a note in place of the lanes (below).
- **Leaves out:** a tool for making notes, notes made by itself from any song, held notes and slides, a second difficulty, a song shop, video.
- **Is good when:** a script that presses at the exact times gets a perfect score, and a person who can clap to the song does well without any setting.
- **The whole small game:** three songs of different tempo and mood, made for the game or free, each in two difficulties. Finishing one opens the next, and
  each brings something new for the hands: the first plain presses, the second held notes, the third two notes at once, and only the third can be lost. A
  picture that moves with the music, a setting for the delay, a result with a grade and a best score.

## Order of building

It can be played after step 6; until then a note on every beat of a drum loop is enough. **Places on the screen:** the ring shrinks by the formula of
step 4. **One button:** the cue is heard, the picture may be small. **Runner:** obstacles stand where step 4 puts notes. **Another genre on the beat:**
every beat is a note, any press counts for the nearest one, and steps 6, 9 and 10 become enemies that move in patterns of beats.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | A song that may be used, with one steady tempo | music worth hearing twenty times | the project does not say under which licence the song is used, or nobody can name its tempo | Own music, a free licence, or a plain drum loop to begin with. Write the licence down now: everything after this hangs on the song. |
| 2 | One clock: where is the song now (song time) | notes glide evenly and stay with the music to the last bar | log song time minus the position of the sound for 3 minutes: the average of the last ten seconds is over 20 ms away from that of the first ten, or song time steps back or often stands still | Start the music at a set moment about 1 second ahead. Take the time from the sound and never add up frame times. It moves in steps: smooth it over 15 values; a correction when it is over 50 ms off is only the net for a stall (Rhythm Quest). |
| 3 | Tempo and first beat (BPM, offset) | a click laid over the song sits on the drum | with the song's own tempo list, a click on every beat is off in at least one section | Beats per minute and the time of the first beat. Fits at the start and not at the end: tempo wrong. Off by the same amount all along: first beat wrong. Measure the file that ships; compressed ones may begin with silence. |
| 4 | Notes placed by calculation and not by movement | after a stutter the notes are where the music is | hold the game up for 200 ms in the middle: the notes lag behind the music afterwards | Place = line + (time of the note - song time) x speed, new in each frame. Speed = way of the note / time it is visible. Note times are data, in beats or milliseconds. |
| 5 | Judging a press, with flash and sound (timing window) | fair, tells early from late, feels like playing the instrument | a script presses with known deviations and gets another grade than planned; or with the music off a hit cannot be told from a miss | Take the time of the press itself; at 60 frames a second a frame sees it up to 16.7 ms late. Nearest open note in that lane; one press takes one note. Missed after the widest window. Show early or late; misses dull the instrument. |
| 6 | A minute of notes made by hand (chart) | my hands do what I hear | listen without the picture: there are notes that belong to no sound | Follow one instrument in each part, strong sounds on the strong hand, the same phrase in the same pattern. Mostly whole beats for beginners, half beats later. Leave rests. The first song asks for its first note before second 6 and stays in two of the four lanes for about 15 seconds. A good minute takes several hours for each difficulty (both own judgement). |
| 7 | An end that asks for another try (result) | I see how good I was and want to beat it | the song is over and the player cannot tell whether this run was better than the last | Grade and what was missing to the next one, accuracy, best result, how many early and how many late (this also shows a wrong delay). Restart within a second. The first song cannot be lost. Where one can be: a life bar, with the numbers below. |
| 8 | The delay of this device (latency calibration) | it fits with these earphones and this television | with wireless earphones no setting makes sound, picture and press fit | Two values: sound against picture, press against sound. First ask whether a flash and a plain click match. Only if not: about 10 silent taps, drop the extremes, take the middle. Changeable by hand. A start value for each platform, not zero. |
| 9 | A second kind of note, mostly the held one | something new for the hands | in the last third of the game the hands do nothing they did not do in the first minute | One kind at a time, with its own rule for letting go early, shown and judged like the others. |
| 10 | A second difficulty and a tool for notes (chart editor) | a song for beginners and for practised hands | moving one note and hearing it takes more than about five seconds, or both difficulties hold the same notes | Record taps while the song plays and snap them to quarter beats; that is enough at first. Easy means fewer notes and wider windows, and not only slower ones. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Windows for a first version | 50, 100 and 150 ms to each side of the note; 20 to 30 ms more on phones | own judgement, the middle of the next two rows |
| Windows of two public games | 45, 90, 135, 160 ms each side; 22.5, 45, 90, 135, 180 ms, and a held note may be let go for 250 ms | Friday Night Funkin' and StepMania, code read |
| Windows from easy to hard (setting 0, 5, 10) | each side: best 80, 50, 20 ms; middle 140, 100, 60; lowest 200, 150, 100 | osu!, published formulas |
| Beat only as the pace | first try 100 ms at 120 beats a minute, too strict in fights; in the end every press counts for some beat | Crypt of the NecroDancer, article by its maker |
| Note visible before its moment | 1,800 ms at the lowest setting, 1,200 in the middle, 600 at 9 of 10, 450 at the highest | osu!, published formula |
| Notes at about 180 beats a minute | easy: every beat or every second one; normal: mostly every beat; hard: mostly half beats, some quarters | osu!, rules of its community |
| Life bar | starts at half; best hit +1.5 percent, good +0.75, bad 0, weakest -1, miss or empty press -4, holding +6 a second. On easy take -2: with -4, whoever hits two of three notes "good" is out after 30 s at two notes a second | Friday Night Funkin', code read; the value for easy and the 30 s are own judgement and own calculation |

## What players take for granted

- The delay setting is easy to find and is offered after the first song, not before it. The speed of the notes can be changed, and one part practised.
- Keys can be changed, and several pressed at once are all noticed.
- The music never stutters, whatever the picture does; 60 frames a second or more, 120 where possible.
- Colour alone never carries the meaning.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "Fine at the start, off at the end" | frame times are added up, or the tempo is slightly wrong | the clock of step 2, then the click of step 3 on the last bars |
| All testers are late by the same amount | the delay of device, television or earphones is not counted; wireless ones came 144 to 274 ms late when a developer measured them in 2019 | step 8. Change the start value, not the players; give a hint when the average of a song is off by over 20 ms (own threshold) |
| "The hit sound comes too late" | it answers the press, so the delay of the device is always added, and no setting takes it back | the smallest buffer that does not crackle, or the sound set ahead at the time of the note, or none |
| Hammers all keys and wins | a press without a note costs nothing | it lowers the grade, and the life where there is a life bar, or it locks the lane for a moment |
| "After a pause it is off" | sound and game stop at different moments | stop both with one command, come back 2 to 3 beats earlier (own judgement), start the music at a set moment again |

## Tests

- A script deviates from -200 to +200 ms in steps of 5: the grades equal the plan, the same on both sides.
- Three scripts play the first and the last song on easy: one hammers all lanes, one hits four of five plain notes and lets go of held ones too early, one
  hits everything. The grades rise in this order, and the second one gets to the end of both songs.
- Delay set to +100 ms: a script that presses 100 ms late is perfect. This catches a wrong sign.
- Start one song 20 times and film screen and speaker at 240 pictures a second: the gap between click and flash varies by less than one picture of the
  screen plus 5 ms (about 22 ms at 60 a second, 13 at 120). More means that the start of the music is not fixed.
- A script reads the notes: no two in one lane closer than 80 ms, none before second 2, in the first song one before second 6, notes a second
  printed for every 5 seconds (own thresholds).

## Not at the beginning

- Any song the player brings: finding tempo and good notes by itself is a research subject and mostly gives dull notes.
- Known songs: the rights for a game are bought separately and cost more than the program.
- Songs with changing tempo: then every part of the code has to count in beats.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `game-audio:sfx-ambience-music` for where a song can come from,
`asset-pipeline:license-ledger` for writing down its licence, `gamedev:audio-design` for events on the beat, `gamedev:input-systems` for changing keys,
`game-audio:contact-sync-check` for comparing sound and picture in a recording, `gamedev:save-systems` for best results and the delay value.

## Sources

Rhythm Quest, diary of its developer: [clock](https://rhythmquestgame.com/devlog/04.html), [setting the delay](https://rhythmquestgame.com/devlog/10.html), [its second try](https://rhythmquestgame.com/devlog/80.html).
[A developer of audio tools on delay and presses](https://exceed7.com/native-audio/rhythm-game-crash-course/index.html). osu!: [windows](https://osu.ppy.sh/wiki/en/Beatmap/Overall_difficulty),
[visible time](https://osu.ppy.sh/wiki/en/Beatmap/Approach_rate), [rules for notes](https://osu.ppy.sh/wiki/en/Ranking_criteria/osu!). Code read:
[StepMania](https://github.com/stepmania/stepmania/blob/5_1-new/src/Player.cpp), Friday Night Funkin' [windows](https://github.com/FunkinCrew/Funkin/blob/main/source/funkin/play/scoring/Scoring.hx) and
[life](https://github.com/FunkinCrew/Funkin/blob/main/source/funkin/util/Constants.hx).
[NecroDancer's maker on the beat](https://gamedeveloper.com/audio/game-design-deep-dive-finding-the-beat-in-i-crypt-of-the-necrodancer-i-). [Earphones measured](https://9to5mac.com/2019/12/22/airpods-latency-test/). This
plugin's own judgement: the order, steps 1, 7 and 9, the forks above the table and the "Missing when" column.
