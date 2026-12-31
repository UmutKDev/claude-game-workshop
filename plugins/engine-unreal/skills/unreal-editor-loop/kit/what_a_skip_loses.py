# Plays a level sequence in Play-in-Editor, once to its end and then left early with stop(), and names what its actors and
# components have only after watching: place, turn, size and visibility. That is what the game's finish() has to set.
# Not looked at: spawned things, lights, materials, poses, other properties, what events do, and sequences inside this one.
# Run on Unreal Engine 5.9.0 through Epic's own MCP server: PythonScriptingTools.execute_python. It takes about two and a half
# times the scene and 10 s more; for a scene of over 40 s send it once for each entry of LEAVE. Save the level first.
# The level's own code runs too. Whatever starts this scene by itself has to be switched off for the test, and a save in
# which the scene was seen already has to be put aside: the game then sets the result at the start, and nothing seems lost.
import time
LEVEL = '/Game/Maps/L_Keep'
SEQUENCE = '/Game/Cutscenes/LS_Drawbridge'
LEAVE = ('on its first frame', 'in the middle', 'just before its end')

seq = unreal.load_asset(SEQUENCE)
rate = seq.get_display_rate()
start, last = seq.get_playback_start(), seq.get_playback_end() - 1
length = (last + 1 - start) * rate.denominator / rate.numerator
inside = [t.get_class().get_name() for t in seq.get_tracks() if isinstance(t, unreal.MovieSceneSubTrack)]
if inside:
    raise RuntimeError(f'This sequence holds others ({inside}), whose actors are not seen from here. Run the script on each of them.')
G = unreal.GameplayStatics
three = lambda v: [round(v.x, 3) or 0, round(v.y, 3) or 0, round(v.z, 3) or 0]
turn = lambda r: [round(r.roll, 3) or 0, round(r.pitch, 3) or 0, round(r.yaw, 3) or 0]
def same(key, a, b):  # half a unit or half a degree is no loss, and 180 and -180 degrees are one turn
    if not isinstance(a, list) or not isinstance(b, list):
        return a == b
    apart = [abs((x - y + 180) % 360 - 180) if key.endswith('.turn') else abs(x - y) for x, y in zip(a, b)]
    return max(apart) < (0.005 if key.endswith('.size') else 0.5)
missing = set()

def bound(player):
    found, names = {}, {}
    for b in seq.get_bindings():
        things = [o for o in player.get_bound_objects(seq.get_binding_id(b)) if o]
        if not things and not b.get_object_template():
            missing.add(str(b.get_display_name()))
        for o in things:
            if isinstance(o, (unreal.CameraActor, unreal.CameraComponent)) or b.get_object_template():
                continue
            label = o.get_actor_label() if isinstance(o, unreal.Actor) else f'{o.get_owner().get_actor_label()}.{o.get_name()}'
            names[label] = names.get(label, 0) + 1
            found[label if names[label] == 1 else f'{label} ({names[label]})'] = o
    return found

def state(things):
    seen = {}
    for label, o in things.items():
        if not unreal.SystemLibrary.is_valid(o):
            seen[f'{label}.gone'] = True
        elif isinstance(o, unreal.Actor):
            seen.update({f'{label}.place': three(o.get_actor_location()), f'{label}.turn': turn(o.get_actor_rotation()),
                         f'{label}.size': three(o.get_actor_scale3d()), f'{label}.hidden': o.get_editor_property('hidden')})
        elif isinstance(o, unreal.SceneComponent):
            seen.update({f'{label}.place': three(o.get_editor_property('relative_location')), f'{label}.turn': turn(o.get_editor_property('relative_rotation')),
                         f'{label}.size': three(o.get_editor_property('relative_scale3d')), f'{label}.hidden': not o.get_editor_property('visible')})
    return seen

async def play(leave_at):
    await call_tool('EditorToolset.EditorAppToolset.StartPIE')
    try:
        world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_game_world()
        for other in G.get_all_actors_of_class(world, unreal.LevelSequenceActor):
            running = other.get_editor_property('sequence_player')
            if running and running.is_playing():
                raise RuntimeError(f'{other.get_actor_label()} plays by itself. Switch it off for the test, or both move the same actors.')
        player, _ = unreal.LevelSequencePlayer.create_level_sequence_player(world, seq, unreal.MovieSceneSequencePlaybackSettings())
        player.play()
        things = bound(player)
        give_up = time.monotonic() + length + 10
        while player.is_playing() and (leave_at is None or player.get_current_time().time.frame_number.value < leave_at):
            if time.monotonic() > give_up:
                raise RuntimeError('The scene does not come to its end. Is the game paused, or slowed down?')
            await asyncio.sleep(0)
        player.stop()
        await asyncio.sleep(0.2)
        return state(things)
    finally:
        await call_tool('EditorToolset.EditorAppToolset.StopPIE')

await call_tool('EditorToolset.LevelToolset.LoadLevel', levelPath=LEVEL)
at = {'on its first frame': start, 'in the middle': (start + last) // 2, 'just before its end': last}
watched = await play(None)
early = {way: await play(at[way]) for way in LEAVE}
lost = {way: {key: left.get(key, 'not there') for key, value in watched.items() if not same(key, value, left.get(key))} for way, left in early.items()}
{'finish has to set': {key: value for key, value in watched.items() if any(key in one for one in lost.values())},
 'what a skip leaves instead': lost, 'looked at': sorted({key.rsplit('.', 1)[0] for key in watched}), 'bound to nothing': sorted(missing)}
