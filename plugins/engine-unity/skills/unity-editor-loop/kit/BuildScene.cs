// NOT COMPILED IN UNITY, NOT RUN. Written from the sources of Timeline 1.8.13 and Cinemachine 3.1, checked against hand-written stubs only.
// Builds Assets/<id>.playable and its director in the open scene from a scene file. A second run replaces the timeline and keeps the director.
// Not built, no built-in track does it: subtitles, from/to, eyeEnd/aimEnd, a cue without "clip" and "sound" (the answer names those).
// "leaves" and "finish" belong to the game's finish(). The main camera needs a CinemachineBrain.
using System;
using System.Linq;
using Unity.Cinemachine;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Playables;
using UnityEngine.Timeline;
using Object = UnityEngine.Object;
public static class BuildScene {
    [Serializable] class Item { public string id, speaker, audio, who, clip, sound; public double start, seconds, blend; public float fov; public float[] eye, aim; }
    [Serializable] class Plan { public string id; public double seconds; public Item[] shots = { }, lines = { }, cues = { }; }
    public static string Run(string planPath) {
        var plan = JsonUtility.FromJson<Plan>(System.IO.File.ReadAllText(planPath));
        var scene = EditorSceneManager.GetActiveScene();
        T Need<T>(T thing, string what) where T : Object => thing ? thing : throw new Exception($"{plan.id}: there is no {what}");
        T On<T>(string name) where T : Component => scene.GetRootGameObjects().SelectMany(root => root.GetComponentsInChildren<T>(true)).FirstOrDefault(c => c.name == name);
        T Asset<T>(string name) where T : Object => Need(AssetDatabase.FindAssets("t:" + typeof(T).Name).SelectMany(guid => AssetDatabase.LoadAllAssetsAtPath(AssetDatabase.GUIDToAssetPath(guid))).OfType<T>().FirstOrDefault(a => a.name == name), name);
        var brain = Need(Need(Camera.main, "main camera").GetComponent<CinemachineBrain>(), "CinemachineBrain on the main camera"); // without it every shot shows the play camera
        var director = On<PlayableDirector>("Cutscene " + plan.id) ?? new GameObject("Cutscene " + plan.id).AddComponent<PlayableDirector>();
        if (director.playableAsset) foreach (var old in director.playableAsset.outputs) director.ClearGenericBinding(old.sourceObject);
        var timeline = ScriptableObject.CreateInstance<TimelineAsset>();
        AssetDatabase.CreateAsset(timeline, $"Assets/{plan.id}.playable"); // before the first track: tracks are saved only into an asset that is on disk
        (director.playableAsset, director.playOnAwake) = (timeline, false);
        (director.extrapolationMode, director.timeUpdateMode) = (DirectorWrapMode.Hold, DirectorUpdateMode.GameTime); // holds the last frame until finish() calls Stop(); time scale 0 pauses
        T Track<T>(string name, Object bound) where T : TrackAsset, new() {
            var track = timeline.GetRootTracks().OfType<T>().FirstOrDefault(t => t.name == name) ?? timeline.CreateTrack<T>(name);
            director.SetGenericBinding(track, bound);
            if (track is AnimationTrack moved) moved.trackOffset = TrackOffset.ApplySceneOffsets; // the default starts root motion at the world's origin
            return track;
        }
        TimelineClip Put(TimelineClip clip, Item item, double seconds) { // 0: as long as its asset. A clip past the end would lengthen the scene
            (clip.displayName, clip.start, clip.duration) = (item.id, item.start, Math.Min(seconds > 0 ? seconds : clip.duration, plan.seconds - item.start)); return clip; }
        TimelineClip before = null;
        foreach (var shot in plan.shots.OrderBy(shot => shot.start)) {
            var camera = On<CinemachineCamera>("Shot " + shot.id) ?? new GameObject("Shot " + shot.id).AddComponent<CinemachineCamera>();
            if (shot.eye?.Length == 3) camera.transform.position = new Vector3(shot.eye[0], shot.eye[1], shot.eye[2]);
            if (shot.aim?.Length == 3) camera.transform.LookAt(new Vector3(shot.aim[0], shot.aim[1], shot.aim[2]));
            if (shot.fov > 0) camera.Lens.FieldOfView = shot.fov;
            camera.gameObject.SetActive(false); // no candidate during play; the track updates it all the same
            var clip = Put(Track<CinemachineTrack>("Cameras", brain).CreateClip<CinemachineShot>(), shot, shot.seconds);
            ((CinemachineShot)clip.asset).VirtualCamera.exposedName = shot.id; // one name per shot, or all of them show the last camera
            director.SetReferenceValue(shot.id, camera);
            if (before != null && shot.blend > 0) before.duration = Math.Max(before.duration, shot.start + shot.blend - before.start); // the overlap is the blend
            before = clip;
        }
        void Sound(string track, string who, AudioClip clip, Item item) => Put(Track<AudioTrack>(track + who, On<AudioSource>(who)).CreateClip(clip), item, 0);
        foreach (var line in plan.lines.Where(l => !string.IsNullOrEmpty(l.audio))) Sound("Voice ", line.speaker, Need(AssetDatabase.LoadAssetAtPath<AudioClip>(line.audio), line.audio), line);
        foreach (var cue in plan.cues) {
            if (!string.IsNullOrEmpty(cue.sound)) Sound("Sound ", cue.who, Asset<AudioClip>(cue.sound), cue);
            if (!string.IsNullOrEmpty(cue.clip)) Put(Track<AnimationTrack>(cue.who, Need(On<Animator>(cue.who), "Animator on " + cue.who)).CreateClip(Asset<AnimationClip>(cue.clip)), cue, cue.seconds);
        }
        var open = string.Join(", ", plan.cues.Where(cue => string.IsNullOrEmpty(cue.clip) && string.IsNullOrEmpty(cue.sound)).Select(cue => cue.id));
        EditorUtility.SetDirty(timeline); AssetDatabase.SaveAssetIfDirty(timeline); EditorSceneManager.MarkSceneDirty(scene);
        return $"{plan.id}: {timeline.outputTrackCount} tracks, {timeline.duration:0.###} of {plan.seconds} s; the scene is not saved yet{(open == "" ? "" : "; not built, no clip and no sound: " + open)}"; } }
