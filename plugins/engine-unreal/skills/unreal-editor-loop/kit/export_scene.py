# Reads a level sequence back in the terms of a cutscene's plan file. It changes nothing.
# Run on Unreal Engine 5.9.0 through Epic's own MCP server: PythonScriptingTools.execute_python. The last expression is the
# answer. Take over only the times, by hand, into the shots and cues of the plan: the ids are the plan's own. "names" is
# the list for scene-check.mjs --names: the actors of the level that is open, animations and sounds.
SEQUENCE = '/Game/Cutscenes/LS_Drawbridge'

seq = unreal.load_asset(SEQUENCE)
rate = seq.get_display_rate()
first, end = seq.get_playback_start(), seq.get_playback_end()  # the end frame is exclusive
seconds = lambda frames: round(frames * rate.denominator / rate.numerator, 3)
bindings = {b.get_id().to_string(): b for b in seq.get_bindings()}
name = lambda b: str(b.get_display_name())
def is_camera(b):
    kind = b.get_possessed_object_class() or (b.get_object_template() and b.get_object_template().get_class())
    return bool(kind) and 'Camera' in kind.get_name()
shots, cues, whole, notes = [], [], [], []

def times(section):
    if not section.has_start_frame() and not section.has_end_frame():
        return None  # it is on for the whole scene
    a = section.get_start_frame() if section.has_start_frame() else first
    b = section.get_end_frame() if section.has_end_frame() else end
    return {'start': seconds(a - first), 'seconds': seconds(b - a)}

def read(track, who):
    kind = track.get_class().get_name().replace('MovieScene', '').replace('Track', '')
    if isinstance(track, unreal.MovieSceneSubTrack):  # shots are a kind of it
        inner = [s.get_sequence().get_path_name() for s in track.get_sections() if s.get_sequence()]
        notes.append(f'{kind}: {len(inner)} sequences inside, not read here. Run this once for each: {inner}')
    for s in track.get_sections():
        at = times(s)
        if isinstance(s, unreal.MovieSceneCameraCutSection):
            camera = bindings.get(s.get_camera_binding_id().get_editor_property('guid').to_string())
            shots.append({**(at or {'start': 0.0, 'seconds': seconds(end - first)}), 'camera': name(camera) if camera else 'NONE'})
        elif at is None:
            whole.append(f'{who or "the scene"}: {kind}')
        else:
            done = str(s.get_completion_mode()).split('.')[-1].split(':')[0]  # PROJECT_DEFAULT is Restore State in the engine's own config
            cues.append({**at, **({'who': who} if who else {}), 'track': kind, 'when finished': done})

for track in seq.get_tracks():
    read(track, None)
for b in bindings.values():
    if not is_camera(b):
        for track in b.get_tracks():
            read(track, name(b))
shots.sort(key=lambda s: s['start'])
cues.sort(key=lambda c: c['start'])
for before, after in zip(shots, shots[1:]):
    over = round(before['start'] + before['seconds'] - after['start'], 3)
    if over > 0:
        after['blend'] = over  # only where the cut track may blend; otherwise the later cut is shown
registry = unreal.AssetRegistryHelpers.get_asset_registry()
assets = [str(a.asset_name) for kind in (unreal.AnimSequence, unreal.AnimMontage, unreal.SoundWave, unreal.SoundCue)
          for a in registry.get_assets_by_class(kind.static_class().get_class_path_name(), True) or [] if str(a.package_path).startswith('/Game')]
actors = [a.get_actor_label() for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors()]
{'seconds': seconds(end - first), 'shots': shots, 'cues': cues, 'on for the whole scene': whole, 'notes': notes,
 'cast': sorted({name(b) for b in bindings.values() if not is_camera(b)}), 'names': sorted({*actors, *assets})}
