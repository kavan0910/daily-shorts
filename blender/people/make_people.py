"""Builds the crew the shots use, with the free MPFB add-on and CC0 MakeHuman clothes. Run once:
BLENDER_USER_RESOURCES=blender/people/user Blender -b --factory-startup -P blender/people/make_people.py [-- name ...]     (no names: everyone)"""
import bpy, addon_utils, glob, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bmesh
HERE = os.path.dirname(os.path.abspath(__file__))
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.locationservice import LocationService
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
D = LocationService.get_user_data() + '/'
CREW = {   # age (.5 = 25 years, 1 = 90), build, skin, hair, sweater tint, trouser tint
    'tom': (.62, .72, .55, 'middleage_caucasian_male', 'short02', (.16, .2, .3), (.32, .26, .2)),
    'jack': (.52, .65, .45, 'young_caucasian_male', 'short04', (.5, .42, .3), (.16, .17, .2)),
    'sam': (.74, .6, .6, 'old_caucasian_male', 'short01', (.36, .12, .09), (.3, .3, .27))}
# gender (1 man, 0 woman), age (.58 = 35, .73 = 55, .885 = 75), muscle, weight, skin, hair, hair and brow tint, (clothes, subdivision, tint or None)
CREW |= {
    'you': (1., .58, .65, .5, 'young_caucasian_male', 'short02', None, [('male_casualsuit01', 1, ((.4, .85, 2.), (1.9, 1.35, .8))), ('toigo_ankle_boots_male', 0, (.55, .3, .14))]),
    'uncle': (1., .73, .65, 1., 'middleage_caucasian_male', 'short01', (4., 3.8, 3.6), [('toigo_wool_pants', 1, (1.3, 1.1, .8)), ('namuhekam_male_polo_shirt', 1, (1., .68, .2)), ('shoes01', 0, None)]),
    'gran': (0., .885, .4, .6, 'old_caucasian_female', 'braid01', (4.5, 4.4, 4.3), [('female_elegantsuit01', 1, (1.3, 1.6, 2.)), ('toigo_ballet_flats', 0, (.5, .35, .25))]),
    'aunt': (0., .65, .5, .55, 'middleage_caucasian_female', 'ponytail01', None, [('toigo_wool_pants', 1, (2., 1.75, 1.3)), ('toigo_basic_tucked_t-shirt', 1, (.12, .45, .42)), ('toigo_ballet_flats', 0, (.7, .35, .18))]),
    'cousin': (1., .5, .65, .42, 'young_african_male', 'short04', None, [('cortu_cargo_pants', 1, (.6, .65, .4)), ('elvs_crude_t-shirt_male', 1, (.3, .06, .03)), ('shoes05', 0, None)])}
EYES = {'you': 'brownlight', 'uncle': 'blue', 'gran': 'blue', 'aunt': 'green', 'cousin': 'brownlight'}   # the default brown renders dark red
BELLY = {'uncle': (('stomach', 'stomach-pregnant-incr', .45), ('torso', 'torso-scale-depth-incr', .7), ('torso', 'torso-scale-horiz-incr', .5), ('hip', 'hip-scale-horiz-incr', .3))}   # weight alone does not look stout


def tint(o, col, mats=None, name='cloth'):
    for m in mats or o.data.materials:
        t = m.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); s = p.inputs['Base Color']; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*[c * 2 for c in col], 1); g = t.nodes.new('ShaderNodeHueSaturation'); g.inputs['Saturation'].default_value = 0
        if s.links: t.links.new(s.links[0].from_socket, g.inputs['Color'])
        else: g.inputs['Color'].default_value = s.default_value
        t.links.new(g.outputs[0], x.inputs[6]); t.links.new(x.outputs[2], s); p.inputs['Roughness'].default_value = .9; m.name = name


for name in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(CREW)):
    bpy.ops.wm.read_factory_settings(use_empty=True); c = CREW[name]
    if name in ('tom', 'jack', 'sam'):
        age, muscle, weight, skin, hair, top, legs = c; gender, hairtint = 1., None
        outfit = [('toigo_wool_pants', 1, legs), ('toigo_fisherman_sweater', 1, top), ('culturalibre_male_boots', 0, None)]
    else: gender, age, muscle, weight, skin, hair, hairtint, outfit = c
    b = H.create_human(macro_detail_dict={'gender': gender, 'age': age, 'muscle': muscle, 'weight': weight, 'proportions': .55, 'height': .5, 'cupsize': .5, 'firmness': .5, 'race': {'asian': 0., 'caucasian': float('african' not in skin), 'african': float('african' in skin)}})
    for folder, target, w in BELLY.get(name, ()): T.load_target(b, f'{LocationService.get_mpfb_data("targets")}/{folder}/{target}.target.gz', weight=w)
    rig = H.add_builtin_rig(b, 'game_engine'); find = lambda p: glob.glob(D + p)[0]
    H.set_character_skin(find(f'skins/{skin}/*.mhmat'), b, skin_type='MAKESKIN')
    eyes = H.add_mhclo_asset(find('eyes/low-poly/*.mhclo'), b, 'Eyes', 0)
    if name in EYES: next(n for n in eyes.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE').image = bpy.data.images.load(f"{D}eyes/materials/{EYES[name]}_eye.png")
    brows = H.add_mhclo_asset(find('eyebrows/eyebrow001/*.mhclo'), b, 'Eyebrows', 0); locks = H.add_mhclo_asset(find(f'hair/{hair}/*.mhclo'), b, 'Hair', 0)
    if hairtint: tint(brows, hairtint, name='brows'); tint(locks, hairtint, name='hair')
    if name == 'gran':   # multiplying leaves dark strands black, so blend towards grey instead
        for m in locks.data.materials: x = next(n for n in m.node_tree.nodes if n.type == 'MIX'); x.blend_type = 'MIX'; x.inputs[0].default_value = .6; x.inputs[7].default_value = (.5, .5, .48, 1)
    worn = []
    for asset, sub, col in outfit:
        o = H.add_mhclo_asset(find(f'clothes/{asset}/*.mhclo'), b, 'Clothes', sub); worn.append(o)
        if asset == 'male_casualsuit01':   # one mesh for shirt, jeans and shoes, told apart by where they sit on the texture
            uv = o.data.uv_layers.active.data; shirt = o.data.materials[0]; jeans = shirt.copy(); o.data.materials.append(jeans); shoes = []
            for f in o.data.polygons:
                u, w = (sum(uv[i].uv[k] for i in f.loop_indices) / f.loop_total for k in (0, 1))
                if .36 < u < .71: f.material_index = 1
                elif u < .31 and w > .69: shoes.append(f.index)
            tint(o, col[0], [shirt]); tint(o, col[1], [jeans])
            bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in shoes], context='FACES'); bm.to_mesh(o.data); bm.free()
        elif col: tint(o, col)
        if asset in ('toigo_ankle_boots_male', 'shoes01') and name not in ('tom', 'jack', 'sam'):   # boot shafts and socks would poke through the hems
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > rig.data.bones['foot_l'].head_local.z + .015], context='VERTS'); bm.to_mesh(o.data); bm.free()
        if asset == 'toigo_ankle_boots_male':   # matt leather: the roughness map overrides tint()
            for m in o.data.materials: i = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Roughness']; [m.node_tree.links.remove(l) for l in i.links]; i.default_value = .85
        if asset in ('toigo_wool_pants', 'cortu_cargo_pants') and name in ('uncle', 'cousin'):   # their tops hang over the waist, so draw it in or it comes through
            for v, n in zip(o.data.vertices, [v.normal.copy() for v in o.data.vertices]):
                if v.co.z > rig.data.bones['pelvis'].head_local.z - .08: v.co -= n * .014
    # the body under the clothes is removed, so skin can never poke through
    keep = {g.index for g in b.vertex_groups if g.name in ('head', 'neck_01') or any(g.name.startswith(k) for k in ('hand_', 'thumb', 'index', 'middle', 'ring', 'pinky'))}; bones = {g.index for g in b.vertex_groups if g.name in rig.data.bones}; drop = set()
    for v in b.data.vertices:
        w = [(g.weight, g.group) for g in v.groups if g.group in bones]
        if w and max(w)[1] not in keep and v.co.z < rig.data.bones['neck_01'].head_local.z - .0: drop.add(v.index)
    bm = bmesh.new(); bm.from_mesh(b.data); bm.verts.ensure_lookup_table()
    if name not in ('tom', 'jack', 'sam'):   # short sleeves, open collars and skirts: only skin that cloth covers goes
        mix = b.shape_key_add(name='mix', from_mix=True); co = [k.co.copy() for k in mix.data]; b.shape_key_remove(mix)
        for v in bm.verts: v.co = co[v.index]
        bm.normal_update()
        if name == 'you':   # the neck cuts through the collar: lift those cloth points clear of the skin
            body = BVHTree.FromBMesh(bm); z = rig.data.bones['neck_01'].head_local.z - .04
            for v in worn[0].data.vertices:
                if v.co.z > z:
                    at, n, _, far = body.find_nearest(v.co)
                    if far < .02 and (v.co - at).dot(n) < .005: v.co = at + n * .005
        cloth = [BVHTree.FromPolygons([v.co for v in o.data.vertices], [f.vertices for f in o.data.polygons]) for o in worn]
        bare = {v for v in bm.verts if not any(t.ray_cast(v.co - v.normal * .015, v.normal, .07)[0] for t in cloth)}
        for _ in range(2): bare |= {e.other_vert(v) for v in bare for e in v.link_edges}      # skin runs on a little under each hem
        drop = {v.index for v in bm.verts if v not in bare and any(g.group in bones for g in b.data.vertices[v.index].groups)}
        bm.free(); bm = bmesh.new(); bm.from_mesh(b.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in drop], context='VERTS'); bm.to_mesh(b.data); bm.free(); print('SKIN', name, len(drop), 'hidden')
    rig.name = name; bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=f'{HERE}/{name}.blend', compress=True)
    print('MADE', name, [(o.name, len(o.data.vertices)) for o in bpy.data.objects if o.type == 'MESH'], tuple(round(x, 2) for x in rig.dimensions))
    print('BONES', [x.name for x in rig.data.bones if 'thumb' not in x.name and 'index' not in x.name])
