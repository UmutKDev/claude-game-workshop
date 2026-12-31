# Makes the way into a scene and the one way out, as a Blueprint actor, and puts it into the level beside the sequence:
# PlayScene() starts it, holding the skip key stops it, On Stop runs Finish, and Finish sets what lasts.
# Run on Unreal Engine 5.9.0 through Epic's own MCP server: PythonScriptingTools.execute_python. It makes a new Blueprint and
# changes the level that is open: commit first, and ask the user before you send it. It refuses to write over an asset, and
# when a step fails it takes back what it had made. Run it once for each scene; several can stand in one level.
# Afterwards the game's trigger calls PlayScene, and the save, the quest and the HUD widgets are added in SetLasting and
# at the two places the graph names. What it does not do: the save, a hint on the screen that says how to skip, the pause menu.
FOLDER, ID = '/Game/Cutscenes', 'Drawbridge'
SEQUENCE = '/Game/Cutscenes/LS_Drawbridge'
SKIP_KEY, HOLD_SECONDS = 'Enter', 0.5  # a key that does nothing in play
MOVE_KEYS = ('W', 'A', 'S', 'D')  # a key held through the end counts only after it was let go
LASTS = {  # "finish has to set" of what_a_skip_loses.py, for actors: by their label in the level, as place, turn (roll, pitch, yaw),
    'Bridge': {'turn': [0, 0, 0]},  # size and hidden
}

import re
B = 'BlueprintToolsets.BlueprintToolset.'
asset = f'BP_Scene{ID}'
path, bp = f'{FOLDER}/{asset}', {'refPath': f'{FOLDER}/{asset}.{asset}'}
if not re.fullmatch(r'[\w-]+', ID):
    raise RuntimeError(f'ID may hold letters, digits, _ and -, not {ID!r}')
if unreal.EditorAssetLibrary.does_asset_exist(path):
    raise RuntimeError(f'{path} exists already')
sequence = unreal.load_asset(SEQUENCE)
if not isinstance(sequence, unreal.LevelSequence):
    raise RuntimeError(f'{SEQUENCE} is no level sequence')
level = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
actors = {}
for a in level.get_all_level_actors():
    actors.setdefault(a.get_actor_label(), []).append(a)
for label, what in LASTS.items():
    if len(actors.get(label, [])) != 1:
        raise RuntimeError(f'the level has {len(actors.get(label, []))} actors with the label {label}, one is needed')
    if set(what) - {'place', 'turn', 'size', 'hidden'}:
        raise RuntimeError(f'{label}: only place, turn, size and hidden can be set here, not {sorted(what)}')
def depth(label):  # an actor that hangs on another one is set after it, or it is carried away again
    steps, parent = 0, actors[label][0].get_attach_parent_actor()
    while parent:
        steps, parent = steps + 1, parent.get_attach_parent_actor()
    return steps
LASTS = {label: LASTS[label] for label in sorted(LASTS, key=depth)}
variable = {label: f'Cast{n}_' + ''.join(c for c in label if c.isalnum()) for n, label in enumerate(LASTS, 1)}

sets = []
for label, what in LASTS.items():
    target = f':`self` (`self.{variable[label]}`)'
    if 'place' in what:
        sets.append('(`Actor.K2_SetActorLocation` %s :`NewLocation` (%s %s %s))' % (target, *what['place']))
    if 'turn' in what:
        sets.append('(`Actor.K2_SetActorRotation` %s :`NewRotation` (struct :`Roll` %s :`Pitch` %s :`Yaw` %s))' % (target, *what['turn']))
    if 'size' in what:
        sets.append('(`Actor.SetActorScale3D` %s :`NewScale3D` (%s %s %s))' % (target, *what['size']))
    if 'hidden' in what:
        sets.append('(`Actor.SetActorHiddenInGame` %s :`bNewHidden` %s)' % (target, str(what['hidden']).lower()))
down = '(or false false %s)' % ' '.join(f'(`PlayerController.IsInputKeyDown` :`self` _pc :`Key` "{k}")' for k in MOVE_KEYS)
player = '(`LevelSequenceActor.SequencePlayer` (`self.Scene`))'
DSL = f'''
(fn `SetLasting`
  ; The "finish" of the plan file. Also called for a load or a retry behind a scene that is not shown again
  {chr(10).join('  ' + s for s in sets).strip()})

(event `self.ReceiveBeginPlay`
  (`self.SetTickableWhenPaused` true)
  (add `MovieSceneSequencePlayer.OnStop` {player} (`|CreateDelegate` :!event `Finish`)))

(event `PlayScene`
  (if (not (`self.Playing`))
    (set `self.Playing` true)
    (set `self.Holding` false)
    ; Only during the scene: this actor swallows the skip key, and another scene or the game needs it too
    (`self.EnableInput` (`GameplayStatics.GetPlayerController`))
    ; Here: hide the widgets of the HUD, show how to skip
    (`MovieSceneSequencePlayer.Play` :`self` {player})))

(event `Finish`
  ; On Stop also fires while the game is being closed: then there is no player controller, and nothing to do
  (if (and (`self.Playing`) (`KismetSystemLibrary.IsValid` (`GameplayStatics.GetPlayerController`)))
    (set `self.Playing` false)
    (`self.DisableInput` (`GameplayStatics.GetPlayerController`))
    ; Here: give back the widgets of the HUD
    (`self.SetLasting`)
    ; The engine counts these calls, so one is taken back for each: never a second one while the first still waits
    (if (not (`self.WaitForRelease`))
      (set `self.WaitForRelease` true)
      (`Controller.SetIgnoreMoveInput` :`self` (`GameplayStatics.GetPlayerController`) :`bNewMoveInput` true))
    ; A save goes behind this node: on the way to another level the next tick does not come any more
    (`KismetSystemLibrary.DelayUntilNextTick`)))

(event `self.ReceiveTick`
  (bind _pc (`GameplayStatics.GetPlayerController`))
  (if (and (`self.Playing`) (`self.Holding`) (>= (- (`GameplayStatics.GetRealTimeSeconds`) (`self.HeldSince`)) {HOLD_SECONDS}))
    (set `self.Holding` false)
    (`MovieSceneSequencePlayer.Stop` :`self` {player}))
  (if (and (`self.WaitForRelease`) (not {down}))
    (set `self.WaitForRelease` false)
    (`Controller.SetIgnoreMoveInput` :`self` _pc :`bNewMoveInput` false)))

(event `Key|{SKIP_KEY}` :paused true
  (:`Pressed`
    (set `self.HeldSince` (`GameplayStatics.GetRealTimeSeconds`))
    (set `self.Holding` true))
  (:`Released` (set `self.Holding` false)))
'''

spawned = []
try:
    await call_tool(B + 'Create', folderPath=FOLDER, assetName=asset, assetType='/Script/Engine.Actor')
    for name, kind in (('Playing', 'bool'), ('Holding', 'bool'), ('WaitForRelease', 'bool'), ('HeldSince', 'float')):
        await call_tool(B + 'AddVariable', blueprint=bp, variableName=name, typeName=kind)
    for name, cls in (('Scene', '/Script/LevelSequence.LevelSequenceActor'), *((v, '/Script/Engine.Actor') for v in variable.values())):
        await call_tool(B + 'AddObjectVariable', blueprint=bp, variableName=name, objectClass=cls)
        await call_tool(B + 'SetVariableInstanceEditable', blueprint=bp, variableName=name, bInstanceEditable=True)
    await call_tool(B + 'AddFunctionGraph', blueprint=bp, graphName='SetLasting')
    await call_tool(B + 'CompileBlueprint', blueprint=bp)
    wrote = await call_tool('BlueprintToolsets.BlueprintDslToolset.Write', assetPath=path, dsl=DSL)
    await call_tool(B + 'CompileBlueprint', blueprint=bp)
    await call_tool('EditorToolset.AssetToolset.SaveAsset', assetPath=path)

    scene = level.spawn_actor_from_class(unreal.LevelSequenceActor, unreal.Vector(0, 0, 0))
    spawned.append(scene)
    scene.set_actor_label(f'Sequence {ID}')
    scene.set_editor_property('level_sequence_asset', sequence)
    settings = scene.get_editor_property('playback_settings')
    for name in ('disable_movement_input', 'disable_look_at_input', 'hide_hud'):
        settings.set_editor_property(name, True)
    scene.set_editor_property('playback_settings', settings)
    way = level.spawn_actor_from_object(unreal.load_asset(path), unreal.Vector(0, 0, 0))
    spawned.append(way)
    way.set_actor_label(f'Scene {ID}')
    way.set_editor_property('Scene', scene)
    for label, name in variable.items():
        way.set_editor_property(name, actors[label][0])
except BaseException:
    for actor in spawned:
        level.destroy_actor(actor)
    unreal.EditorAssetLibrary.delete_asset(path)
    raise
{'made': path, 'warnings': wrote['warnings'], 'in the level, not saved yet': [scene.get_actor_label(), way.get_actor_label()], 'sets': LASTS}
