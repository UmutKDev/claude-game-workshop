// NOT COMPILED IN UNITY, NOT RUN. Written from the sources of Timeline 1.8.13 and Cinemachine 3.1, checked against hand-written stubs only.
// Writes what a director in the open scene plays: tracks, clips with start and seconds, what is bound, signals. It changes nothing.
// A clip's "id" is its display name, which BuildScene sets to the plan's id: that is how times go back into the plan.
using System;
using System.Linq;
using Unity.Cinemachine;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Playables;
using UnityEngine.Timeline;
using Object = UnityEngine.Object;
public static class ExportScene {
    [Serializable] class Clip { public string id, asset; public double start, seconds, blend; }
    [Serializable] class Signal { public string id; public double start; }
    [Serializable] class Track { public string name, type, bound; public bool muted; public Clip[] clips; public Signal[] signals; }
    [Serializable] class Export { public string id, wrap, clock; public double seconds; public Track[] tracks; }
    static string Name(Object thing) => thing ? thing.name : ""; // empty: nothing bound, or the object is gone
    public static string Run(string id, string outPath) {
        var director = EditorSceneManager.GetActiveScene().GetRootGameObjects().SelectMany(root => root.GetComponentsInChildren<PlayableDirector>(true)).First(d => d.name == "Cutscene " + id);
        var timeline = (TimelineAsset)director.playableAsset;
        string Shown(Object asset) => asset switch {
            CinemachineShot shot => Name(shot.VirtualCamera.Resolve(director)),
            AnimationPlayableAsset motion => Name(motion.clip),
            AudioPlayableAsset sound => Name(sound.clip),
            _ => "" };
        var export = new Export {
            id = id, seconds = Math.Round(timeline.duration, 3), wrap = director.extrapolationMode.ToString(), clock = director.timeUpdateMode.ToString(),
            tracks = timeline.GetOutputTracks().Select(track => new Track {
                name = track.name, type = track.GetType().Name, muted = track.mutedInHierarchy, bound = Name(director.GetGenericBinding(track)),
                clips = track.GetClips().OrderBy(clip => clip.start).Select(clip => new Clip {
                    id = clip.displayName, asset = Shown(clip.asset), start = Math.Round(clip.start, 3), seconds = Math.Round(clip.duration, 3), blend = Math.Round(Math.Max(0, clip.blendInDuration), 3) }).ToArray(),
                signals = track.GetMarkers().OfType<SignalEmitter>().Select(signal => new Signal { id = Name(signal.asset), start = Math.Round(signal.time, 3) }).ToArray() }).ToArray() };
        System.IO.File.WriteAllText(outPath, JsonUtility.ToJson(export, true));
        return outPath; } }
