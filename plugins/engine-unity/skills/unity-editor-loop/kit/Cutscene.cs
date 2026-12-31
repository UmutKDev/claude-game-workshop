// NOT COMPILED IN UNITY, NOT RUN. Checked against hand-written stubs only. The order of calls for enter() and finish(), Input System 1.20.
// The project-wide actions need a map "Cutscene" with the action "Skip" (interaction Hold), and the director needs the wrap mode Hold.
using System;
using System.Linq;
using Unity.Cinemachine;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Playables;
public sealed class Cutscene : MonoBehaviour {
    public PlayableDirector director;
    public GameObject hud;
    InputActionMap play, scene;
    Action lasting;
    bool running, hudWasOn;
    static Cutscene returning; // the scene whose controls still come back. Shared: a second scene that follows at once ends that wait
    void Awake() {
        (play, scene) = (InputSystem.actions.FindActionMap("Player"), InputSystem.actions.FindActionMap("Cutscene"));
        scene.Disable(); // project-wide maps are all on from the start, and the skip key does nothing in play
    }
    public void Enter(Action setWhatLasts) {
        if (running) return;
        (running, returning, lasting, hudWasOn) = (true, null, setWhatLasts, hud.activeSelf);
        play.Disable(); // cancels what is held down
        scene.Enable();
        hud.SetActive(false);
        director.time = 0;
        director.Play();
    }
    void Update() {
        if (running && (scene.FindAction("Skip").WasPerformedThisFrame() || director.time >= director.duration - 0.001)) Finish();
        if (returning != this) return;
        foreach (var action in play.actions.Where(action => !action.enabled && !action.controls.Any(control => control.device is not Pointer && control.IsPressed()))) action.Enable(); // a key held through the end counts once it was let go; a mouse position always reads as pressed
        if (play.actions.All(action => action.enabled)) returning = null;
    }
    void OnDestroy() { // a retry or a load during the scene: the action maps outlive this object
        if (running) scene.Disable();
        if (running || returning == this) { returning = null; play.Enable(); }
    }
    public void Finish() { // never from a signal or inside director.stopped: the graph is still writing then
        if (!running) return;
        (running, returning) = (false, this);
        director.Stop(); // 1. no jump and no Evaluate() before it. Sound, animation, activation and camera are let go here
        scene.Disable(); // 2. what Enter() took
        hud.SetActive(hudWasOn);
        lasting(); // 3. places, poses, doors, the save: after Stop(), so nothing of the scene is written over it
        CinemachineCore.ResetCameraState(); // the play camera starts at its target and does not swing over
    }
}
