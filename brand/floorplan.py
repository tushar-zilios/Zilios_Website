"""
The website's floor plan in 3D.

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python brand/floorplan.py

Writes brand/zef_floorplan.blend, public/map/floorplan.glb (the model the site opens) and
public/map/<room>.png (the header picture, one for each room you can be standing in).

The site finds things by name (src/map3d.ts):
    room_<name>   everything that belongs to a room          floor_<name>  its floor
    door_<name>   the hinge of its door, shut at rest        spin_ bob_ float_ blink_ look_ type_  things that move
Things that are alike share one mesh, which keeps the file small.
"""

import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'map')
os.makedirs(OUT, exist_ok=True)
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
CX, CY = 6.2, 3.5  # the middle of the building becomes the origin


def linear(hex_colour):
    def channel(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    h = hex_colour.lstrip('#')
    return tuple(channel(int(h[i : i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


MATS = {}


def mat(hex_colour, name=None, glow=0.0, rough=0.8, metal=0.0):
    key = name or f'{hex_colour}_{glow}_{rough}_{metal}'
    if key not in MATS:
        m = bpy.data.materials.new(key)
        m.use_nodes = True
        s = m.node_tree.nodes['Principled BSDF']
        s.inputs['Base Color'].default_value = linear(hex_colour)
        s.inputs['Roughness'].default_value = rough
        s.inputs['Metallic'].default_value = metal
        if glow:
            s.inputs['Emission Color'].default_value = linear(hex_colour)
            s.inputs['Emission Strength'].default_value = glow
        m.diffuse_color = linear(hex_colour)
        MATS[key] = m
    return MATS[key]


WALL = mat('#1b1a19', 'wall')
CAP = mat('#3a3733', 'wall_cap')
WHITE = mat('#fbfaf7', 'white')
PAPER = mat('#ffffff', 'paper')
GREY = mat('#c9c6bf', 'grey')
DARK = mat('#2c2b2a', 'dark')
METAL = mat('#9a9ea3', 'metal', rough=0.35, metal=0.8)
GOLD = mat('#d79a1c', 'gold', rough=0.35, metal=0.6)
WOOD = mat('#b98a5a', 'wood', rough=0.6)
WOOD_DARK = mat('#7a5536', 'wood_dark', rough=0.6)
CARD = mat('#c9a26b', 'cardboard')
LEAF = mat('#5f8f68', 'leaf')
LEAF2 = mat('#76a876', 'leaf2')
SCREEN = mat('#bfe0ff', 'screen', glow=0.9)
LAMP = mat('#ffd98a', 'lamp_glow', glow=2.0)
GLASS = mat('#bcd7e6', 'glass', glow=0.25, rough=0.1)
FLOORS = {
    'hall': mat('#f1ece2', 'floor_hall'),
    'accounts': mat('#a3bfa4', 'floor_accounts'),
    'tracker': mat('#94b4cf', 'floor_tracker'),
    'workspace': mat('#e6cd80', 'floor_workspace'),
    'zi': mat('#bdb0d4', 'floor_zi'),
}
LINES = {
    'hall': mat('#dcd5c6', 'line_hall'),
    'accounts': mat('#8faa90', 'line_accounts'),
    'tracker': mat('#809fba', 'line_tracker'),
    'workspace': mat('#d2b766', 'line_workspace'),
    'zi': mat('#a897c4', 'line_zi'),
}


def link(obj, parent):
    scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def empty(name, parent=None, at=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = at
    return link(e, parent)


def local(parent, x, y, z):
    """Plan coordinates, made relative to the parent they hang from."""
    p = Vector((x - CX, y - CY, z))
    node = parent
    while node:
        p -= node.location
        node = node.parent
    return p


MESHES = {}


def smooth(me):
    """Rounded where it curves, crisp where it folds."""
    for f in me.polygons:
        f.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(50))


def mesh_of(key, build, material, bevel=0.0):
    k = (key, material.name, bevel)
    if k not in MESHES:
        bm = bmesh.new()
        build(bm)
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3 if bevel >= 0.02 else 1, affect='EDGES', clamp_overlap=True)
        me = bpy.data.meshes.new('m')
        bm.to_mesh(me)
        bm.free()
        me.materials.append(material)
        smooth(me)
        MESHES[k] = me
    return MESHES[k]


def obj(parent, me, x, y, z, turn=0.0, name='o', tilt=0.0):
    o = bpy.data.objects.new(name, me)
    o.location = local(parent, x, y, z)
    o.rotation_euler = (tilt, 0, turn)
    return link(o, parent)


def box(p, m, x, y, w, d, h, z=0.0, turn=0.0, r=0.02, name='o', tilt=0.0):
    """A block centred on x, y, standing on z."""
    w, d, h = round(w, 3), round(d, 3), round(h, 3)
    bevel = round(min(r, min(w, d, h) / 3), 3) if min(w, d, h) > 0.03 else 0.0
    me = mesh_of(('box', w, d, h), lambda bm: bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, d, h, 1))), m, bevel)
    return obj(p, me, x, y, z + h / 2, turn, name, tilt)


def cyl(p, m, x, y, r, h, z=0.0, sides=20, top=None, name='o'):
    top = r if top is None else top
    me = mesh_of(
        ('cyl', r, h, sides, top),
        lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=top, depth=h),
        m,
    )
    return obj(p, me, x, y, z + h / 2, 0, name)


def ball(p, m, x, y, z, r, sub=2, name='o'):
    me = mesh_of(('ball', r, sub), lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r), m)
    return obj(p, me, x, y, z, 0, name)


# ---- the shell ----
ROOMS = {
    #            x0    x1    y0    y1
    'hall': (0.0, 4.2, 0.0, 7.0),
    'accounts': (4.2, 8.4, 4.0, 7.0),
    'tracker': (8.4, 12.4, 4.0, 7.0),
    'workspace': (4.2, 8.4, 0.0, 3.0),
    'zi': (8.4, 12.4, 0.0, 3.0),
}
GODOWN_X = 6.9
groups = {name: empty(f'room_{name}') for name in ROOMS}
building = empty('building')

# the slab the whole thing stands on
box(building, mat('#d8d3c8', 'plinth'), 6.2, 3.5, 13.2, 7.8, 0.3, z=-0.43, r=0.08)

for name, (x0, x1, y0, y1) in ROOMS.items():
    g = groups[name]
    box(g, FLOORS[name], (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.12, z=-0.12, r=0, name=f'floor_{name}')
    ln = LINES[name]
    if name in ('hall', 'accounts'):
        step = 0.7 if name == 'hall' else 0.5
        for i in range(1, int((x1 - x0) / step) + 1):
            box(g, ln, x0 + i * step, (y0 + y1) / 2, 0.015, y1 - y0, 0.004, r=0)
        for j in range(1, int((y1 - y0) / step) + 1):
            box(g, ln, (x0 + x1) / 2, y0 + j * step, x1 - x0, 0.015, 0.004, r=0)
    elif name == 'tracker':
        for j in range(1, 15):
            box(g, ln, (x0 + x1) / 2, y0 + j * 0.2, x1 - x0, 0.012, 0.004, r=0)
    elif name == 'workspace':
        for j in range(12):
            box(g, ln, (x0 + x1) / 2, y0 + j * 0.25, x1 - x0, 0.012, 0.004, r=0)
            for i in range(6):
                box(g, ln, x0 + 0.35 + i * 0.7 + (j % 2) * 0.35, y0 + j * 0.25 + 0.125, 0.012, 0.25, 0.004, r=0)
    else:
        for i in range(10):
            for j in range(7):
                cyl(g, ln, x0 + 0.25 + i * 0.39, y0 + 0.25 + j * 0.42, 0.028, 0.004, sides=8)
box(building, mat('#e8e9e6', 'floor_corridor'), 8.3, 3.5, 8.2, 1.0, 0.12, z=-0.12, r=0)
# a runner down the hallway
box(building, mat('#a8452f', 'runner'), 8.3, 3.5, 7.9, 0.5, 0.008, r=0)
for dy in (-0.19, 0.19):
    box(building, GOLD, 8.3, 3.5 + dy, 7.9, 0.025, 0.011, r=0)

H, T = 0.75, 0.16
DOOR = 0.9


def wall(a, b, doors=()):
    a, b = Vector(a), Vector(b)
    along = b - a
    length = along.length
    unit = along / length
    turn = math.atan2(unit.y, unit.x)
    start = 0.0
    for left, right in [(d - DOOR / 2, d + DOOR / 2) for d in sorted(doors)] + [(length, length)]:
        if left - start > 0.01:
            mid = a + unit * ((start + left) / 2)
            box(building, WALL, mid.x, mid.y, left - start + T, T, H, turn=turn, r=0.015)
            box(building, CAP, mid.x, mid.y, left - start + T + 0.02, T + 0.02, 0.035, z=H, turn=turn, r=0.008)
        start = right


wall((0, 0), (12.4, 0))
wall((0, 7), (12.4, 7))
wall((0, 0), (0, 7), doors=[3.5])
wall((12.4, 0), (12.4, 7))
wall((4.2, 4), (8.4, 4), doors=[1.6])
wall((8.4, 4), (12.4, 4), doors=[2.4])
wall((4.2, 3), (8.4, 3), doors=[2.8])
wall((8.4, 3), (12.4, 3), doors=[2.4])
for x in (4.2, 8.4):
    wall((x, 4), (x, 7))
    wall((x, 0), (x, 3))
wall((GODOWN_X, 4), (GODOWN_X, 7), doors=[1.0])


def window(x, y, turn=0.0):
    box(building, WHITE, x, y, 0.9, T + 0.04, 0.42, z=0.22, turn=turn, r=0.01)
    box(building, GLASS, x, y, 0.8, T + 0.06, 0.34, z=0.26, turn=turn, r=0)
    box(building, WHITE, x, y, 0.03, T + 0.08, 0.34, z=0.26, turn=turn, r=0)


for x in (1.4, 3.0, 5.4, 7.6, 9.6, 11.4):
    window(x, 7)
    window(x, 0)
for y in (1.5, 5.5):
    window(12.4, y, math.pi / 2)


def door(name, x, y):
    """A shut door in the doorway centred on x, y. The site swings the hinge."""
    hinge = empty(f'door_{name}', building, local(building, x - DOOR / 2, y, 0))
    box(hinge, WOOD, x, y, DOOR - 0.02, 0.07, H * 0.94, r=0.012)
    for side in (-0.045, 0.045):
        ball(hinge, GOLD, x + 0.3, y + side, 0.38, 0.035)
    return hinge


DOORS = {'accounts': (5.8, 4, 1), 'tracker': (10.8, 4, 1), 'workspace': (7.0, 3, -1), 'zi': (10.8, 3, -1)}
hinges = {name: door(name, x, y) for name, (x, y, _) in DOORS.items()}


# ---- furniture and people ----
def lathe(p, m, x, y, z, profile, sides=14, name='o', squash=1.0, turn=0.0):
    """A shape turned about its upright axis, from (radius, height) pairs."""

    def build(bm):
        rings = []
        for r, h in profile:
            if r < 1e-4:
                rings.append([bm.verts.new((0, 0, h))])
            else:
                rings.append([bm.verts.new((math.cos(i * math.tau / sides) * r, math.sin(i * math.tau / sides) * r, h)) for i in range(sides)])
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                quad = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
                seen = list(dict.fromkeys(quad))
                if len(seen) > 2:
                    bm.faces.new(seen)

    o = obj(p, mesh_of(('lathe', tuple(profile), sides), build, m), x, y, z, turn, name)
    o.scale.y = squash
    return o


def oval(p, m, x, y, z, rx, ry, rz, turn=0.0, tilt=0.0, name='o', sides=12):
    me = mesh_of(('oval', sides), lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=sides, v_segments=max(6, sides * 2 // 3), radius=1), m)
    o = obj(p, me, x, y, z, turn, name, tilt)
    o.scale = (rx, ry, rz)
    return o


def limb(p, m, a, b, r1, r2, name='o'):
    """A rounded bar from a to b, thicker at one end."""
    a, b = Vector(a), Vector(b)
    length = round((b - a).length, 2)
    profile = ((0, -r1), (r1 * 0.75, -r1 * 0.66), (r1, 0), (r2, length), (r2 * 0.75, length + r2 * 0.66), (0, length + r2))
    o = lathe(p, m, a.x, a.y, a.z, profile, sides=8, name=name)
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return o


def facing(x, y, turn):
    """Points given as (to the side, ahead, height) for something standing at x, y."""
    c, s = math.cos(turn), math.sin(turn)
    return lambda side, ahead, up: (x + c * side - s * ahead, y + s * side + c * ahead, up)


FABRIC = mat('#3d4450', 'fabric', rough=0.95)


def backrest(p, m, x, y, z, turn):
    """A curved chair back."""

    def build(bm):
        n, rows = 8, ((0.0, 0.13), (0.05, 0.16), (0.2, 0.16), (0.27, 0.14), (0.3, 0.1))
        front, back = [], []
        for h, half in rows:
            f, b = [], []
            for i in range(n + 1):
                u = i / n * 2 - 1
                bend = u * u * 0.055
                f.append(bm.verts.new((u * half, bend, h)))
                b.append(bm.verts.new((u * half, bend - 0.035, h)))
            front.append(f)
            back.append(b)
        for k in range(len(rows) - 1):
            for i in range(n):
                bm.faces.new((front[k][i], front[k + 1][i], front[k + 1][i + 1], front[k][i + 1]))
                bm.faces.new((back[k][i], back[k][i + 1], back[k + 1][i + 1], back[k + 1][i]))
            bm.faces.new((front[k][0], back[k][0], back[k + 1][0], front[k + 1][0]))
            bm.faces.new((front[k][n], front[k + 1][n], back[k + 1][n], back[k][n]))
        for i in range(n):
            bm.faces.new((front[0][i], front[0][i + 1], back[0][i + 1], back[0][i]))
            bm.faces.new((front[-1][i], back[-1][i], back[-1][i + 1], front[-1][i + 1]))

    obj(p, mesh_of(('backrest',), build, m), x, y, z, turn)


def chair(p, x, y, turn=0.0, seat=None):
    """An office chair that faces +y when turn is 0."""
    seat = seat or FABRIC
    at = facing(x, y, turn)
    for i in range(5):
        a = i * math.tau / 5
        foot = at(math.cos(a) * 0.17, math.sin(a) * 0.17, 0.045)
        limb(p, METAL, at(0, 0, 0.075), foot, 0.018, 0.012)
        oval(p, DARK, foot[0], foot[1], 0.025, 0.024, 0.024, 0.024, sides=8)
    lathe(p, METAL, x, y, 0.07, ((0.035, 0), (0.035, 0.07), (0.02, 0.075), (0.02, 0.17), (0.06, 0.18)), sides=10)
    box(p, seat, x, y, 0.32, 0.31, 0.065, z=0.25, turn=turn, r=0.03)
    bx, by, _ = at(0, -0.15, 0)
    backrest(p, seat, bx, by, 0.41, turn)
    limb(p, DARK, at(0, -0.14, 0.27), at(0, -0.185, 0.45), 0.02, 0.016)
    for side in (-0.19, 0.19):
        limb(p, DARK, at(side, -0.06, 0.29), at(side, -0.06, 0.41), 0.012, 0.012)
        box(p, DARK, *at(side, -0.01, 0)[:2], 0.045, 0.19, 0.03, z=0.405, turn=turn, r=0.014)


SKINS = ('#e0a986', '#c78a63', '#9c6645', '#edbe9b', '#7d4f35')


def head(p, x, y, z, turn, skin, hair, style):
    """A head that can look about: the site turns the look_ group."""
    g = empty('look_head', p, local(p, x, y, z))
    at = facing(x, y, turn)
    s, h = mat(skin, rough=0.65), mat(hair, rough=0.55)
    cx, cy, _ = at(0, 0.005, 0)
    oval(g, s, cx, cy, z + 0.092, 0.074, 0.078, 0.093, turn, sides=18)
    for side in (-1, 1):
        oval(g, s, *at(side * 0.074, 0, z + 0.085), 0.012, 0.018, 0.024, turn, sides=8)
        oval(g, mat('#ffffff', 'eye_white', rough=0.4), *at(side * 0.027, 0.076, z + 0.1), 0.012, 0.006, 0.008, turn, sides=8)
        oval(g, mat('#33241b', 'iris', rough=0.3), *at(side * 0.027, 0.0815, z + 0.1), 0.0055, 0.004, 0.0065, turn, sides=8)
        box(g, h, *at(side * 0.028, 0.076, 0)[:2], 0.03, 0.008, 0.007, z=z + 0.114, turn=turn, r=0)
    oval(g, s, *at(0, 0.084, z + 0.075), 0.011, 0.014, 0.018, turn, sides=8)
    box(g, mat('#a5544c', 'lips'), *at(0, 0.072, 0)[:2], 0.03, 0.008, 0.008, z=z + 0.045, turn=turn, r=0)
    oval(g, h, *at(0, -0.016, z + 0.128), 0.086, 0.086, 0.072, turn, sides=18)
    if style == 'long':
        oval(g, h, *at(0, -0.045, z + 0.06), 0.085, 0.05, 0.11, turn, sides=14)
    elif style == 'bun':
        oval(g, h, *at(0, -0.075, z + 0.17), 0.045, 0.045, 0.045, turn)
    else:
        oval(g, h, *at(0.01, 0.038, z + 0.168), 0.062, 0.045, 0.028, turn)


def person(p, x, y, colour, hair='#2b1d14', turn=0.0, seated=True, name='o', skin=None, style=None):
    """Someone at work, facing +y when turn is 0."""
    body = empty(name, p, local(p, x, y, 0))
    skin = skin or random.choice(SKINS)
    style = style or random.choice(('short', 'short', 'long', 'bun'))
    at = facing(x, y, turn)
    shirt, trousers, shoe, flesh = mat(colour, rough=0.85), mat('#363c4a', 'trousers', rough=0.9), mat('#1d1b1a', 'shoe', rough=0.4), mat(skin, rough=0.65)
    hip = 0.345 if seated else 0.43
    lathe(body, trousers, x, y, hip - 0.04, ((0, 0), (0.078, 0.012), (0.09, 0.05), (0.082, 0.1), (0, 0.11)), squash=0.72, turn=turn)
    lathe(body, shirt, x, y, hip + 0.035, ((0.082, 0), (0.086, 0.06), (0.108, 0.15), (0.115, 0.2), (0.098, 0.235), (0.035, 0.265), (0, 0.268)), sides=18, squash=0.68, turn=turn)
    limb(body, flesh, at(0, 0, hip + 0.29), at(0, 0.005, hip + 0.34), 0.03, 0.028)
    head(body, x, y, hip + 0.32, turn, skin, hair, style)
    for i, side in enumerate((-1, 1)):
        if seated:
            knee = at(side * 0.068, 0.17, hip + 0.01)
            ankle = at(side * 0.068, 0.19, 0.06)
            limb(body, trousers, at(side * 0.05, -0.01, hip), knee, 0.05, 0.04)
            elbow = at(side * 0.155, 0.035, hip + 0.085)
            wrist = at(side * 0.075, 0.175, hip + 0.165)
        else:
            knee = at(side * 0.05, 0.005, 0.24)
            ankle = at(side * 0.055, 0, 0.06)
            limb(body, trousers, at(side * 0.048, 0, hip), knee, 0.047, 0.036)
            elbow = at(side * 0.16, -0.005, hip + 0.08)
            wrist = at(side * 0.168, 0.02, hip - 0.07)
        limb(body, trousers, knee, ankle, 0.038, 0.029)
        box(body, shoe, *at(side * 0.068 if seated else side * 0.055, 0.215 if seated else 0.025, 0)[:2], 0.065, 0.13, 0.045, z=0.012, turn=turn, r=0.022)
        shoulder = at(side * 0.108, 0, hip + 0.225)
        limb(body, shirt, shoulder, elbow, 0.036, 0.029)
        limb(body, shirt, elbow, wrist, 0.029, 0.022)
        hx, hy, hz = at(side * 0.072, 0.2, hip + 0.168) if seated else at(side * 0.17, 0.025, hip - 0.105)
        oval(body, flesh, hx, hy, hz, 0.022, 0.036 if seated else 0.022, 0.016 if seated else 0.036, turn, name=f'type_hand{i}' if seated else 'o', sides=10)


LEG = ((0.014, 0), (0.026, 0.43), (0.028, 0.44))


def table(p, x, y, w, d, top=None, z=0.44):
    box(p, top or WOOD, x, y, w, d, 0.042, z=z + 0.008, r=0.018)
    box(p, WOOD_DARK, x, y, w - 0.16, d - 0.16, 0.035, z=z - 0.027, r=0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(p, DARK, x + sx * (w / 2 - 0.07), y + sy * (d / 2 - 0.07), 0, LEG, sides=10)


def laptop(p, x, y, z, turn=0.0):
    """Its screen faces -y when turn is 0."""
    at = facing(x, y, turn)
    alu = mat('#b9bdc3', 'alu', rough=0.3, metal=0.9)
    box(p, alu, x, y, 0.27, 0.185, 0.014, z=z, turn=turn, r=0.005)
    for row in range(4):
        box(p, DARK, *at(0, 0.052 - row * 0.022, 0)[:2], 0.22, 0.016, 0.003, z=z + 0.0135, turn=turn, r=0)
    box(p, GREY, *at(0, -0.052, 0)[:2], 0.08, 0.05, 0.002, z=z + 0.0135, turn=turn, r=0)
    box(p, alu, *at(0, 0.108, 0)[:2], 0.27, 0.012, 0.175, z=z + 0.012, turn=turn, r=0.005)
    box(p, SCREEN, *at(0, 0.1, 0)[:2], 0.245, 0.004, 0.148, z=z + 0.028, turn=turn, r=0)
    for i, width in enumerate((0.14, 0.19, 0.11, 0.16)):
        box(p, mat('#2f5d9b'), *at(-0.1 + width / 2, 0.097, 0)[:2], width, 0.002, 0.009, z=z + 0.14 - i * 0.027, turn=turn, r=0)


def monitor(p, x, y, z, turn=0.0):
    at = facing(x, y, turn)
    box(p, DARK, x, y, 0.16, 0.11, 0.012, z=z, turn=turn, r=0.005)
    limb(p, METAL, at(0, 0.02, z), at(0, 0.02, z + 0.14), 0.016, 0.014)
    box(p, DARK, x, y, 0.46, 0.026, 0.27, z=z + 0.09, turn=turn, r=0.008)
    box(p, SCREEN, *at(0, -0.014, 0)[:2], 0.43, 0.003, 0.24, z=z + 0.105, turn=turn, r=0)
    for i in range(4):
        box(p, mat('#1f7a5c' if i % 2 else '#906c33'), *at(-0.14 + i * 0.09, -0.017, 0)[:2], 0.05, 0.002, 0.04 + 0.03 * ((i * 3) % 4), z=z + 0.14, turn=turn, r=0)


def papers(p, x, y, z, turn=0.0):
    for i in range(3):
        box(p, PAPER, x, y, 0.15, 0.21, 0.004, z=z + i * 0.005, turn=turn + random.uniform(-0.2, 0.2), r=0)
    for i in range(4):
        box(p, GREY, x, y + 0.055 - i * 0.035, 0.11, 0.01, 0.002, z=z + 0.015, turn=turn, r=0)
    limb(p, mat('#1d4ed8'), (x + 0.1, y - 0.07, z + 0.012), (x + 0.12, y + 0.07, z + 0.012), 0.008, 0.008)


def mug(p, x, y, z, colour='#a8452f'):
    m = mat(colour, rough=0.3)
    lathe(p, m, x, y, z, ((0, 0.006), (0.032, 0), (0.038, 0.012), (0.04, 0.085), (0.034, 0.087), (0.033, 0.02), (0, 0.018)), sides=16)
    oval(p, mat('#4a2e1c', rough=0.2), x, y, z + 0.072, 0.033, 0.033, 0.003)
    for a, b in (((0.036, 0.068), (0.066, 0.058)), ((0.066, 0.058), (0.064, 0.032)), ((0.064, 0.032), (0.036, 0.024))):
        limb(p, m, (x + a[0], y, z + a[1]), (x + b[0], y, z + b[1]), 0.008, 0.008)


def lamp(p, x, y, z):
    lathe(p, DARK, x, y, z, ((0, 0), (0.065, 0), (0.062, 0.014), (0.012, 0.022), (0, 0.022)), sides=18)
    limb(p, METAL, (x, y, z + 0.02), (x, y, z + 0.18), 0.008, 0.008)
    limb(p, METAL, (x, y, z + 0.18), (x, y - 0.07, z + 0.29), 0.008, 0.008)
    lathe(p, DARK, x, y - 0.1, z + 0.22, ((0.085, 0), (0.07, 0.055), (0.03, 0.09), (0, 0.095)), sides=18)
    oval(p, LAMP, x, y - 0.1, z + 0.222, 0.06, 0.06, 0.022)


def leaf(p, x, y, z, around, rise, s, m):
    d = Vector((math.cos(around) * math.cos(rise), math.sin(around) * math.cos(rise), math.sin(rise)))
    base = Vector((x, y, z))
    tip = base + d * 0.2 * s
    limb(p, mat('#4f7a45'), base, tip, 0.006, 0.004)
    o = oval(p, m, tip.x, tip.y, tip.z, round(0.085 * s, 3), round(0.042 * s, 3), 0.008, around, sides=10)
    o.rotation_euler = (0, -rise * 0.6, around)


def plant(p, x, y, s=1.0):
    pot = mat('#c46f4a', rough=0.7)
    lathe(p, pot, x, y, 0, tuple((round(r * s, 3), round(h * s, 3)) for r, h in ((0, 0), (0.11, 0), (0.125, 0.02), (0.165, 0.24), (0.18, 0.245), (0.18, 0.285), (0.155, 0.29), (0.15, 0.26), (0, 0.255))), sides=20)
    oval(p, mat('#4a2e1c'), x, y, 0.262 * s, 0.148 * s, 0.148 * s, 0.012)
    for i in range(22):
        leaf(p, x, y, (0.26 + i * 0.012) * s, i * 2.39996, 0.15 + i / 22 * 1.15, s * random.choice((0.85, 1.0, 1.15)), LEAF if i % 2 else LEAF2)


def shelf(p, x, y, w, levels, turn=0.0, filler='files'):
    """A shelf unit against a wall, running along x when turn is 0."""
    ux, uy = math.cos(turn), math.sin(turn)
    for side in (-w / 2, w / 2):
        box(p, WOOD_DARK, x + ux * side, y + uy * side, 0.04, 0.3, levels * 0.24 + 0.04, turn=turn, r=0.006)
    for level in range(levels + 1):
        box(p, WOOD_DARK, x, y, w, 0.3, 0.025, z=level * 0.24, turn=turn, r=0.004)
    for level in range(levels):
        at = -w / 2 + 0.08
        while at < w / 2 - 0.08:
            if filler == 'files':
                bw, bh = random.choice((0.05, 0.07)), random.choice((0.15, 0.17, 0.19))
                box(p, mat(random.choice(('#2f5d9b', '#1f7a5c', '#a8452f', '#d79a1c', '#5b5148'))), x + ux * at, y + uy * at, bw, 0.22, bh, z=level * 0.24 + 0.025, turn=turn, r=0.008)
                at += bw + 0.012
            else:
                bw = random.choice((0.17, 0.2))
                box(p, CARD, x + ux * at, y + uy * at, bw, 0.24, 0.16, z=level * 0.24 + 0.025, turn=turn, r=0.008)
                box(p, PAPER, x + ux * at, y + uy * at, bw * 0.3, 0.245, 0.05, z=level * 0.24 + 0.07, turn=turn, r=0)
                at += bw + 0.04


def board(p, x, y, w, h, z=0.28):
    """A white board on the north wall of a room."""
    box(p, METAL, x, y, w + 0.06, 0.04, h + 0.06, z=z - 0.03, r=0.008)
    box(p, PAPER, x, y - 0.015, w, 0.025, h, z=z, r=0)


# Accounts: desks, ledgers, a safe, and the godown's shelves
a = groups['accounts']
table(a, 5.3, 5.75, 1.5, 0.7)
table(a, 6.25, 5.3, 0.45, 0.9)
chair(a, 5.15, 5.22)
person(a, 5.15, 5.22, '#1f7a5c', style='long')
monitor(a, 5.75, 5.95, 0.49)
laptop(a, 5.15, 5.75, 0.49)
papers(a, 5.72, 5.7, 0.49, 0.2)
papers(a, 6.25, 5.25, 0.49, -0.3)
mug(a, 4.72, 5.95, 0.49)
lamp(a, 5.9, 5.98, 0.49)
box(a, DARK, 6.27, 5.58, 0.2, 0.24, 0.09, z=0.49)  # calculator and printer
box(a, PAPER, 6.27, 5.6, 0.14, 0.12, 0.003, z=0.581, r=0)
shelf(a, 5.35, 6.77, 1.7, 3)
box(a, mat('#4b5257', 'safe'), 4.62, 4.45, 0.55, 0.5, 0.62, r=0.05)
cyl(a, GOLD, 4.62, 4.19, 0.09, 0.02, z=0.33)
box(a, GOLD, 4.77, 4.195, 0.04, 0.02, 0.16, z=0.26, r=0.006)
for i in range(5):  # coins, stacked
    for j in range(3 + i % 3):
        cyl(a, GOLD, 4.95 + i * 0.11, 4.35, 0.045, 0.018, z=j * 0.02, sides=14)
for i, (dx, dy) in enumerate(((0, 0), (0.25, 0.1), (-0.2, 0.15))):
    sheet = box(a, PAPER, 5.3 + dx, 5.6 + dy, 0.18, 0.24, 0.006, z=1.0 + i * 0.12, turn=i * 0.5, r=0, name=f'float_invoice{i}')
for row in (4.5, 5.45, 6.4):
    shelf(a, 8.12, row, 0.75, 3, math.pi / 2, 'boxes')
for i in range(3):
    for j in range(3):
        chair(a, 7.2 + i * 0.3, 5.15 + j * 0.55, 0.0)
box(a, CARD, 7.25, 4.4, 0.4, 0.35, 0.3, turn=0.2)
box(a, CARD, 7.3, 4.42, 0.28, 0.26, 0.22, z=0.3, turn=-0.3)
plant(a, 4.55, 6.65, 0.8)

# Tracker: a long table, and a board of cards in four columns
t = groups['tracker']
table(t, 10.4, 5.35, 2.6, 0.85)
for i, (colour, hair) in enumerate((('#8a5a2b', '#2b1d14'), (None, None), ('#a8452f', '#0f0c0a'), (None, None))):
    x = 9.45 + i * 0.63
    chair(t, x, 4.72, 0.0)
    chair(t, x, 6.0, math.pi)
    laptop(t, x, 5.15, 0.49, math.pi)
    if colour:
        person(t, x, 6.0, colour, hair, turn=math.pi)
person(t, 10.08, 4.72, '#7b4aa0', '#3a2216', style='bun')
for i in range(4):
    papers(t, 9.6 + i * 0.6, 5.55, 0.49, random.uniform(-0.4, 0.4))
mug(t, 11.5, 5.3, 0.49, '#2f5d9b')
mug(t, 9.3, 5.45, 0.49, '#1f7a5c')
board(t, 10.4, 6.89, 2.8, 0.62)
for col, colour in enumerate(('#fcebcd', '#f8e0d6', '#dbe6fd', '#e3f3e4')):
    x = 9.35 + col * 0.7
    box(t, DARK, x, 6.855, 0.4, 0.01, 0.03, z=0.82, r=0)
    for row in range(3 - col % 2):
        box(t, mat(colour), x, 6.85, 0.5, 0.016, 0.12, z=0.66 - row * 0.15, r=0.004, name=f'blink_card{col}{row}')
shelf(t, 12.17, 4.75, 1.0, 2, math.pi / 2)
plant(t, 8.8, 6.6, 0.9)
plant(t, 12.0, 6.55, 1.0)

# Workspace: a round table, calendar wall, chat, a mail cabinet
w = groups['workspace']
cyl(w, mat('#8d6a4a'), 6.0, 1.4, 1.15, 0.008, sides=40)  # rug
cyl(w, DARK, 6.0, 1.4, 0.1, 0.44)
cyl(w, DARK, 6.0, 1.4, 0.35, 0.03)
cyl(w, WHITE, 6.0, 1.4, 0.68, 0.05, z=0.44, sides=40)
colours = (('#2f5d9b', '#2b1d14'), ('#a8452f', '#6b4a2b'), ('#1f7a5c', '#0f0c0a'))
for i in range(6):
    angle = i * math.tau / 6
    x, y = 6.0 + math.cos(angle) * 0.9, 1.4 + math.sin(angle) * 0.9
    chair(w, x, y, angle + math.pi / 2)
    if i % 2 == 0:
        person(w, x, y, *colours[i // 2], turn=angle + math.pi / 2)
        laptop(w, 6.0 + math.cos(angle) * 0.45, 1.4 + math.sin(angle) * 0.45, 0.49, angle + math.pi / 2 + math.pi)
ball(w, DARK, 6.0, 1.4, 0.5, 0.09, 2)
# the calendar on the north wall
board(w, 5.05, 2.89, 1.25, 0.6)
for i in range(5):
    for j in range(3):
        busy = (i * 3 + j * 5) % 7 < 2
        box(w, mat('#d79a1c' if busy else '#ebe7e2'), 4.57 + i * 0.24, 2.85, 0.19, 0.01, 0.13, z=0.34 + j * 0.17, r=0, name=f'blink_day{i}{j}' if busy else 'o')
for i, (dx, z) in enumerate(((0.55, 0.95), (-0.5, 1.15), (0.05, 1.35))):
    bubble = empty(f'float_chat{i}', w, local(w, 6.0 + dx, 1.5, z))
    box(bubble, PAPER, 6.0 + dx, 1.5, 0.46, 0.05, 0.24, z=z, r=0.02)
    for k in range(3):
        ball(bubble, DARK, 6.0 + dx - 0.1 + k * 0.1, 1.46, z + 0.12, 0.028, 1)
    box(bubble, PAPER, 6.0 + dx - 0.13, 1.5, 0.08, 0.04, 0.08, z=z - 0.05, turn=0, r=0)
for i in range(3):  # mail pigeonholes
    for j in range(3):
        box(w, WOOD_DARK, 8.17, 0.55 + i * 0.3, 0.3, 0.27, 0.2, z=j * 0.22, r=0.008)
        box(w, PAPER, 8.0, 0.55 + i * 0.3, 0.02, 0.18, 0.02 + 0.03 * ((i + j) % 2), z=j * 0.22 + 0.06, r=0)
plant(w, 4.6, 0.45)
plant(w, 7.95, 2.55, 0.8)

# ZI: a plinth, a star, and rings of light around it
z = groups['zi']
cyl(z, WHITE, 10.4, 1.45, 1.05, 0.1, sides=48)
cyl(z, mat('#ece7f6'), 10.4, 1.45, 0.75, 0.1, z=0.1, sides=48)
cyl(z, WHITE, 10.4, 1.45, 0.42, 0.14, z=0.2, sides=40)


def ring(p, x, y, zz, r, name, tube=0.014, tilt=0.0):
    def build(bm):
        n, k = 56, 6
        verts = [[bm.verts.new((math.cos(i * math.tau / n) * (r + math.cos(j * math.tau / k) * tube), math.sin(i * math.tau / n) * (r + math.cos(j * math.tau / k) * tube), math.sin(j * math.tau / k) * tube)) for j in range(k)] for i in range(n)]
        for i in range(n):
            for j in range(k):
                bm.faces.new((verts[i][j], verts[(i + 1) % n][j], verts[(i + 1) % n][(j + 1) % k], verts[i][(j + 1) % k]))

    return obj(p, mesh_of(('ring', r, tube), build, GOLD), x, y, zz, 0, name, tilt)


ring(z, 10.4, 1.45, 1.05, 0.72, 'spin_ring1', tilt=0.35)
ring(z, 10.4, 1.45, 1.05, 0.9, 'spin_ring2', tilt=-0.3)


def star_build(bm):
    pts = [((0.56 if i % 2 == 0 else 0.15) * math.sin(i * math.pi / 4), (0.56 if i % 2 == 0 else 0.15) * math.cos(i * math.pi / 4)) for i in range(8)]
    front = [bm.verts.new((x, 0, y)) for x, y in pts]
    f, b = bm.verts.new((0, -0.13, 0)), bm.verts.new((0, 0.13, 0))
    for i in range(8):
        bm.faces.new((front[i], front[(i + 1) % 8], f))
        bm.faces.new((front[(i + 1) % 8], front[i], b))


obj(z, mesh_of(('star',), star_build, mat('#e8a820', 'star', glow=0.6, rough=0.3, metal=0.5)), 10.4, 1.45, 1.05, 0, 'spin_star')
for i in range(8):
    angle = i * math.tau / 8
    ball(z, LAMP, 10.4 + math.cos(angle) * 1.18, 1.45 + math.sin(angle) * 1.18, 0.6 + 0.15 * (i % 3), 0.045, 1, name=f'float_orb{i}')
    cyl(z, DARK, 10.4 + math.cos(angle) * 1.18, 1.45 + math.sin(angle) * 1.18, 0.05, 0.02)
for x in (8.75, 12.05):
    box(z, mat('#57467a'), x, 2.65, 0.35, 0.35, 0.55, r=0.04)
    box(z, SCREEN, x, 2.47, 0.24, 0.01, 0.18, z=0.3, r=0)
plant(z, 11.95, 0.45)
plant(z, 8.8, 0.45, 0.8)

# Hall: the front desk, somewhere to wait, the name on the wall
h = groups['hall']
box(h, WOOD, 2.55, 4.55, 0.6, 1.8, 0.55, r=0.06)
box(h, WHITE, 2.55, 4.55, 0.72, 1.92, 0.05, z=0.55, r=0.015)
laptop(h, 2.6, 4.3, 0.6, math.pi / 2 * 3)
lamp(h, 2.55, 5.25, 0.6)
mug(h, 2.45, 3.9, 0.6)
chair(h, 3.2, 4.4, math.pi / 2)
person(h, 3.2, 4.4, '#d79a1c', '#3a2216', turn=math.pi / 2, style='long')
monitor(h, 2.55, 4.8, 0.6, -math.pi / 2)
sofa = mat('#57708a')
box(h, sofa, 1.6, 0.6, 1.7, 0.55, 0.16, z=0.07, r=0.06)
for x in (1.23, 1.97):
    box(h, sofa, x, 0.66, 0.72, 0.44, 0.11, z=0.21, r=0.05)
for x in (0.82, 2.38):
    for y in (0.4, 0.8):
        lathe(h, WOOD_DARK, x, y, 0, ((0.018, 0), (0.028, 0.08)), sides=10)
box(h, sofa, 1.6, 0.36, 1.7, 0.16, 0.3, z=0.3, r=0.06)
for x in (0.7, 2.5):
    box(h, sofa, x, 0.6, 0.16, 0.57, 0.3, z=0.14, r=0.06)
for x, colour in ((1.2, '#d79a1c'), (2.0, '#a8452f')):
    box(h, mat(colour), x, 0.5, 0.28, 0.1, 0.24, z=0.32, turn=0.15, r=0.04)
cyl(h, WOOD_DARK, 1.6, 1.35, 0.36, 0.04, z=0.26)
cyl(h, DARK, 1.6, 1.35, 0.05, 0.26)
papers(h, 1.6, 1.35, 0.3, 0.4)
cyl(h, mat('#8d6a4a'), 1.6, 1.1, 0.95, 0.006, sides=40)
shelf(h, 1.5, 6.78, 1.8, 3)
box(h, METAL, 3.5, 6.75, 0.4, 0.35, 0.75, r=0.04)  # coffee
box(h, DARK, 3.5, 6.56, 0.2, 0.02, 0.2, z=0.36, r=0)
mug(h, 3.5, 6.52, 0.3, '#ffffff')
box(h, GOLD, 0.75, 3.5, 0.9, 1.3, 0.02, r=0.006)
box(h, mat('#a8452f', 'runner'), 0.75, 3.5, 0.72, 1.12, 0.024, r=0.004)
board(h, 3.0, 6.89, 0.5, 0.4, z=0.6)  # a notice board
plant(h, 0.55, 6.45, 1.2)
plant(h, 0.55, 0.55)
plant(h, 3.75, 0.5, 1.1)
person(h, 1.3, 3.3, '#5b5148', turn=-math.pi / 2, seated=False, name='bob_visitor', style='short')

bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'floorplan.glb'), export_format='GLB', export_apply=False, export_yup=True)

# ---- the header pictures: seen from above and in front, the room you are in coloured ----
for name, (_, _, way) in DOORS.items():
    hinges[name].rotation_euler = (0, 0, way * math.pi / 2)

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 13.6
tilt = math.radians(38)
camera.rotation_euler = (tilt, 0, 0)
camera.location = (0, -math.sin(tilt) * 30, math.cos(tilt) * 30)
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = 'BLENDER_WORKBENCH'
shading = scene.display.shading
shading.light = 'STUDIO'
shading.color_type = 'MATERIAL'
shading.show_cavity = True
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = 0.45
scene.render.film_transparent = True
scene.render.resolution_x = 288
scene.render.resolution_y = 184

tinted = {n: (FLOORS[n], LINES[n]) for n in FLOORS}
saved = {m.name: m.diffuse_color[:] for pair in tinted.values() for m in pair}
for here in ROOMS:
    for name, pair in tinted.items():
        for m in pair:
            m.diffuse_color = linear('#d79a1c') if name == here == 'hall' else saved[m.name] if name == here else linear('#ffffff')
    scene.render.filepath = os.path.join(OUT, f'{here}.png')
    bpy.ops.render.render(write_still=True)
for pair in tinted.values():
    for m in pair:
        m.diffuse_color = saved[m.name]
for name in DOORS:
    hinges[name].rotation_euler = (0, 0, 0)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'brand', 'zef_floorplan.blend'))
