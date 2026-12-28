# Capturing frame times and draw calls in Unity

Written against Unity 2021 LTS and later, in C#, using `Time.unscaledDeltaTime` and
`ProfilerRecorder` from `Unity.Profiling`. It was not compiled or run in an editor. Read the
project's editor version from `ProjectSettings/ProjectVersion.txt` first. `ProfilerRecorder` does
not exist in versions older than 2020.2.

## What is sampled, every frame, in `Update`

| Value | Source | Used for |
| --- | --- | --- |
| Frame time | `Time.unscaledDeltaTime`, in seconds | the frame-time file |
| Draw calls | a `ProfilerRecorder` on the Render category counter `"Draw Calls Count"` | `--draw-calls` |
| Triangles | a `ProfilerRecorder` on the Render category counter `"Triangles Count"` | `--triangles` |

Why `unscaledDeltaTime` and not `deltaTime`: `Time.timeScale` changes `deltaTime`. Hit stop and slow
motion would shrink the sample.

## The probe

Add this component to one object in the baseline scene. Set both lengths from the project's agreed
warm-up and capture time. They have no default on purpose.

```csharp
// FrameProbe.cs, written against Unity 2021 LTS and later. Test code: keep it out of release builds.
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Unity.Profiling;
using UnityEngine;

public class FrameProbe : MonoBehaviour
{
    public float warmupSeconds;
    public float captureSeconds;

    readonly List<float> frameMs = new List<float>();
    ProfilerRecorder drawCalls;
    ProfilerRecorder triangles;
    long drawCallsTotal;
    long trianglesTotal;
    float elapsed;
    bool done;

    void OnEnable()
    {
        drawCalls = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count");
        triangles = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Triangles Count");
    }

    void OnDisable()
    {
        drawCalls.Dispose();
        triangles.Dispose();
    }

    void Update()
    {
        if (done) return;
        elapsed += Time.unscaledDeltaTime;
        if (elapsed < warmupSeconds) return;
        if (elapsed >= warmupSeconds + captureSeconds) { Save(); return; }
        frameMs.Add(Time.unscaledDeltaTime * 1000f);
        drawCallsTotal += drawCalls.LastValue;
        trianglesTotal += triangles.LastValue;
    }

    void Save()
    {
        done = true;
        if (frameMs.Count == 0)
        {
            Debug.LogError("FrameProbe: nothing captured; set warmupSeconds and captureSeconds");
            return;
        }
        string path = Path.Combine(Application.persistentDataPath, "frame-ms.txt");
        // Invariant culture: always a decimal point, whatever the machine's locale. The recording step asks for that format.
        File.WriteAllLines(path, frameMs.ConvertAll(v => v.ToString("F3", CultureInfo.InvariantCulture)));
        Debug.Log($"FrameProbe: {frameMs.Count} frames, mean draw calls {drawCallsTotal / frameMs.Count}, "
            + $"mean triangles {trianglesTotal / frameMs.Count}, counters valid {drawCalls.Valid}/{triangles.Valid}, file {path}");
    }
}
```

The log line gives the file path, the mean draw calls and triangles per frame, and whether each
counter was valid.

## Run a capture

1. Make a player build for the target device and run the baseline scene at the baseline resolution.
2. Drive the route as the baseline describes it, from the moment the scene starts. The probe skips
   the warm-up, samples for the capture length and writes the file by itself.
3. Record with the command in SKILL.md step 8. Pass the logged path as `--frame-ms-file` and the
   logged means as `--draw-calls` and `--triangles`.
4. Put vsync and any frame cap into `--notes`: `QualitySettings.vSyncCount` and
   `Application.targetFrameRate`. Keep both, and the quality level, the same in every run.

## Confirm against the installed version

| Check | Expected |
| --- | --- |
| The script compiles in the project | no compiler errors |
| `counters valid` in the log line | `True/True`. `False` means that counter name is not available in this Unity version or build type. |
| `frames` in the log line | close to `captureSeconds` times the frame rate |
| Disable one visible renderer and capture again | mean draw calls fall. If the count stays the same or reads 0, do not quote it. |
| The file | one number per line with a decimal point, also on a system whose locale uses a decimal comma |

If a counter is invalid or reads 0 in a player build, make a Development Build and look up the
counter names in the Rendering Profiler module documentation of the installed version.

## Limits

- Play mode in the editor carries the editor's own load. A number reported for the target device
  comes from a player build on that device.
- Unity reports batches and SetPass calls as well as draw calls. Which of them tracks cost best
  depends on the render pipeline and its batching. This file records draw calls only.
- The frame gap is CPU, GPU and waiting for the display together. It does not say which one is slow.
- If the gamedev plugin is installed, load `gamedev:performance-optimization` for profiling inside
  Unity. If it is not installed, name the skill to the user as a suggestion and continue.
