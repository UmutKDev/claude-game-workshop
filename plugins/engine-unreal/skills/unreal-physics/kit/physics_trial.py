"""Plays physics in an Unreal project without a window and prints TRIAL lines. Written for and run with 5.9.0 on macOS.

    UnrealEditor-Cmd <project>.uproject <map> -game -unattended -nullrhi -nosplash -NoSound -stdout -FullStdOutLogOutput
        -EnablePlugins=PythonScriptPlugin -EnablePython -ExecCmds="py <this file>" -benchmark -fps=<frames a second>

<map> /Engine/Maps/Entry: the engine under this project's own settings. A cube falls for a second, small balls fly at a wall
and through a trigger, a thrown body is teleported. Run it at 15, 30, 60 and 144.
<map> /Game/...: that level, left alone for 15 s of game time. What falls out, bursts apart, never rests or may pass walls?
"""
import time
import traceback

import unreal

LIB, SYSTEM = unreal.GameplayStatics, unreal.SystemLibrary
V, NONE = unreal.Vector, unreal.Name('None')
STATICS = unreal.get_default_object(LIB)
CUBE = unreal.load_asset('/Engine/BasicShapes/Cube.Cube')
SPHERE = unreal.load_asset('/Engine/BasicShapes/Sphere.Sphere')
SETTINGS = unreal.get_default_object(unreal.PhysicsSettings)
FAR = 5000000  # where the engine trials stand
state = {'ticks': 0, 'started': None, 'failed': 0, 'wall': time.time()}


def say(ok, text):
    state['failed'] += ok is False
    unreal.log('TRIAL %s %s' % ({True: 'ok  ', False: 'FAIL', None: 'note'}[ok], text))


def world():
    return next((w for w in unreal.ObjectIterator(unreal.World) if LIB.get_player_controller(w, 0)), None)


def body(at, scale, mesh=CUBE, moves=True, velocity=None, ccd=False, gravity=True):
    place = unreal.Transform(location=at, scale=scale)
    begin = (world(), unreal.StaticMeshActor, place, unreal.SpawnActorCollisionHandlingMethod.ALWAYS_SPAWN, None)
    actor = STATICS.call_method('BeginDeferredActorSpawnFromClass', begin)
    part = actor.static_mesh_component
    part.set_mobility(unreal.ComponentMobility.MOVABLE)
    part.set_static_mesh(mesh)
    STATICS.call_method('FinishSpawningActor', (actor, place))
    part.set_collision_profile_name('PhysicsActor' if moves else 'BlockAll')
    part.set_use_ccd(ccd)
    if moves:
        part.set_simulate_physics(True)
        part.set_enable_gravity(gravity)
        part.set_linear_damping(0)
        if velocity:
            part.set_physics_linear_velocity(velocity)
    return actor, part


class Engine:
    """The engine under this project's settings."""
    seconds = 2.0

    def ready(self):  # the basic shapes have no mass until their collision is there
        if state['ticks'] < 5:
            return False
        self.warm = getattr(self, 'warm', None) or [body(V(FAR, -90000 - i * 500, FAR), V(1, 1, 1), m) for i, m in enumerate((CUBE, SPHERE))]
        return all(part.get_mass() > 0 for _, part in self.warm)

    def start(self):
        self.fall = body(V(FAR, 0, FAR), V(1, 1, 1))
        self.shots = {}
        for row, ccd in enumerate((False, True)):
            y = 10000 + row * 3000
            body(V(FAR + 3000, y + 400, FAR), V(.1, 14, 6), moves=False)
            self.shots[ccd] = [body(V(FAR + i * 6.1, y + i * 100, FAR), V(.1, .1, .1), SPHERE, velocity=V(3000, 0, 0), ccd=ccd, gravity=False) for i in range(8)]
        gate, part = body(V(FAR + 3000, 20800, FAR), V(.2, 20, 6), moves=False)
        part.set_collision_profile_name('Trigger')
        part.call_method('SetGenerateOverlapEvents', (True,))  # the plain property is not enough while the game runs
        self.seen = set()
        self.note = lambda mine, other, part, index, swept, hit: self.seen.add(other.get_name())
        part.on_component_begin_overlap.add_callable(self.note)
        self.through = {v: [body(V(FAR + 2900 + i * 6.1 if v < 1000 else FAR + i * 6.1, 20000 + row * 800 + i * 100, FAR), V(.1, .1, .1), SPHERE, velocity=V(v, 0, 0), ccd=True, gravity=False) for i in range(8)] for row, v in enumerate((300, 3000))}
        for _, part in self.through[300] + self.through[3000]:
            part.call_method('SetGenerateOverlapEvents', (True,))
        self.reached = {}
        self.thrown = body(V(FAR, 30000, FAR), V(1, 1, 1), velocity=V(500, 0, 0))

    def step(self, t):
        for a, _ in self.shots[False] + self.shots[True]:
            self.reached[a.get_name()] = max(self.reached.get(a.get_name(), 0), a.get_actor_location().x)
        if t >= 1 and not hasattr(self, 'fell'):
            self.fell = (t, FAR - self.fall[0].get_actor_location().z)
            self.thrown[0].set_actor_location(V(FAR, 30000, FAR), False, True)
            self.kept = self.thrown[1].get_physics_linear_velocity().length()

    def end(self):
        t, fell = self.fell
        pull = abs(SETTINGS.get_editor_property('DefaultGravityZ')) / 2
        late = 4 * LIB.get_world_delta_seconds(world()) if SETTINGS.get_editor_property('bTickPhysicsAsync') else 0  # its own clock is drawn up to 4 steps later
        cure = 'more Max Substeps' if SETTINGS.get_editor_property('bSubstepping') else 'set bSubstepping=True'
        slow = fell < .92 * pull * (t - late) ** 2
        say(not slow and fell < 1.08 * pull * t * t, 'a falling cube came %d cm down in %.2f s, %d is right%s' % (fell, t, pull * t * t, ': physics is in slow motion at this frame rate, ' + cure if slow else ''))
        for ccd, balls in self.shots.items():
            if min(self.reached[a.get_name()] for a, _ in balls) < FAR + 2700:  # one frame of flight at 10 frames is 300
                say(None, 'not tested: at this frame rate the balls did not reach the wall')
                continue
            gone = sum(a.get_actor_location().x > FAR + 3010 for a, _ in balls)
            say(None if not ccd else gone == 0, '%d of 8 balls of 10 cm at 30 m/s went through a wall of 10 cm, Use CCD %s' % (gone, 'on' if ccd else 'off'))
        slow, fast = (sum(a.get_name() in self.seen for a, _ in self.through[v]) for v in (300, 3000))
        say(slow == 8, 'a trigger 20 cm deep saw %d of 8 balls at 3 m/s' % slow)
        say(None, 'the same trigger saw %d of 8 balls at 30 m/s, look between two frames with a trace for what is this fast' % fast)
        say(None, 'a teleported body kept %d cm/s: set both velocities to zero after a teleport' % self.kept)


class Level:
    """A level of the game, left alone."""
    seconds = 15.0

    def ready(self):  # at once: what starts inside something is pushed out within a few frames
        return True

    def start(self):
        self.bodies, light = {}, []
        for actor in LIB.get_all_actors_of_class(world(), unreal.Actor):
            for part in actor.get_components_by_class(unreal.PrimitiveComponent):
                if part.is_simulating_physics():
                    self.bodies['%s.%s' % (actor.get_actor_label(), part.get_name())] = [actor, part, part.get_world_location(), 0.0, 0.0]
                    size = SYSTEM.get_component_bounds(part)[1]
                    if 2 * min(size.x, size.y, size.z) < 30 and not part.get_editor_property('body_instance').get_editor_property('bUseCCD'):
                        light.append(actor.get_actor_label())
        self.pawn = LIB.get_player_pawn(world(), 0)
        self.pawn_at = self.pawn and self.pawn.get_actor_location().z
        say(None, '%d bodies move by physics' % len(self.bodies))
        if light:
            say(None, '%d are thinner than 30 cm and have Use CCD off, fast ones may pass walls: %s' % (len(light), ', '.join(light[:5])))
        for name, (_, part, *_) in sorted(self.bodies.items(), key=lambda b: -b[1][1].get_mass())[:3]:
            say(None, '%s weighs %.1f kg' % (name, part.get_mass()))

    def step(self, t):
        for one in self.bodies.values():
            if SYSTEM.is_valid(one[0]):
                way = one[1].get_world_location() - one[2]
                one[4] = min(one[4], way.z)
                if t < 1:
                    one[3] = max(one[3], abs(way.x), abs(way.y), way.z)  # falling is no fault

    def end(self):
        fell, removed, deep, awake, aside = [], [], [], [], []
        for name, (actor, part, _, push, drop) in self.bodies.items():
            if drop < -5000:
                fell.append(name)
            elif not SYSTEM.is_valid(actor):
                (fell if drop < -1000 else removed).append(name)
            else:
                if drop < -1000:
                    deep.append(name)
                if part.get_physics_linear_velocity().length() > 5 or part.get_physics_angular_velocity_in_degrees().length() > 30:
                    awake.append(name)
            if push > 10:
                aside.append(name)
        for names, text in ((fell, 'fell out of the level'), (aside, 'were pushed aside by more than 10 cm in the first second: they start inside something, or on a slope'), (awake, 'still move or turn after 15 s')):
            say(not names, '%d %s%s' % (len(names), text, ': ' + ', '.join(names[:5]) if names else ''))
        for names, text in ((deep, 'fell more than 10 m and came to rest, is that meant?'), (removed, 'were removed while the level ran, is that meant?')):
            if names:
                say(None, '%d %s %s' % (len(names), text, ', '.join(names[:5])))
        if not self.pawn:
            say(None, 'the level starts without a player figure')
        elif not SYSTEM.is_valid(self.pawn):
            say(False, 'the player figure fell out of the level')
        elif not isinstance(self.pawn, unreal.Character):
            say(None, 'the player is not a walking figure here (%s), so nothing was learned about where it stands' % self.pawn.get_class().get_name())
        else:
            low = self.pawn_at - self.pawn.get_actor_location().z
            say(low < 300 and abs(self.pawn.get_velocity().z) < 1, 'the player stands %d cm below its start' % low if abs(self.pawn.get_velocity().z) < 1 else 'the player is still falling')


def tick(_):
    if state.get('done'):
        return
    state['ticks'] += 1
    try:
        here = world()
        if time.time() - state['wall'] > 150:
            say(False, 'the trial did not end within 150 s')
        elif not here:
            return
        else:
            trial = state.setdefault('trial', Engine() if here.get_path_name().startswith('/Engine/') else Level())
            now = LIB.get_time_seconds(here)
            if state['started'] is None:
                if trial.ready():
                    say(None, 'step %.4f s, bSubstepping %s, bTickPhysicsAsync %s' % (LIB.get_world_delta_seconds(here), SETTINGS.get_editor_property('bSubstepping'), SETTINGS.get_editor_property('bTickPhysicsAsync')))
                    trial.start()
                    state['started'] = now
                return
            trial.step(now - state['started'])
            if now - state['started'] < trial.seconds:
                return
            trial.end()
    except Exception:
        say(False, 'the script stopped: ' + traceback.format_exc().replace('\n', ' | '))
    state['done'] = True
    unreal.log('TRIAL end, %d FAIL' % state['failed'])
    SYSTEM.execute_console_command(world(), 'quit')


state['handle'] = unreal.register_slate_post_tick_callback(tick)
