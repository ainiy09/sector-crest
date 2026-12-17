"""Run from Blender's Text Editor with iskra-animated.blend open.
Exports the six synchronized game clips and restores their neutral node transforms.
"""
import bpy
import json
import struct
from pathlib import Path
from mathutils import Matrix, Vector, Quaternion

scene = bpy.context.scene
names = ['IskraWeapon', 'IskraSlide', 'IskraMagazine', 'IskraSpareMagazine', 'IskraTrigger', 'IskraSupportHand']
rest = json.loads(scene['IskraRestPose'])
output = Path(bpy.data.filepath).parent.parent / 'models' / 'weapons' / 'iskra.glb'
output.parent.mkdir(parents=True, exist_ok=True)
muted = []
for name in names:
    obj = bpy.data.objects[name]
    obj.location = rest[name]['location']
    obj.rotation_euler = rest[name]['rotation']
    obj.scale = rest[name]['scale']
    for track in obj.animation_data.nla_tracks:
        muted.append((track, track.mute))
        track.mute = False
bpy.ops.object.select_all(action='DESELECT')
root = bpy.data.objects['IskraWeapon']
for obj in [root, *root.children_recursive]:
    obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True,
    export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
    export_frame_range=False, export_materials='EXPORT', export_yup=True)
for track, was_muted in muted:
    track.mute = was_muted
for name in names:
    obj = bpy.data.objects[name]
    obj.location = rest[name]['location']
    obj.rotation_euler = rest[name]['rotation']
    obj.scale = rest[name]['scale']

raw = output.read_bytes()
json_size = struct.unpack_from('<I', raw, 12)[0]
gltf = json.loads(raw[20:20 + json_size])
start = 20 + json_size
bin_size = struct.unpack_from('<I', raw, start)[0]
binary = bytearray(raw[start + 8:start + 8 + bin_size])

def accessor(values, kind, count, minimum=None, maximum=None):
    while len(binary) % 4:
        binary.append(0)
    offset = len(binary)
    binary.extend(struct.pack('<' + 'f' * len(values), *values))
    view = len(gltf.setdefault('bufferViews', []))
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(values) * 4})
    record = {'bufferView': view, 'componentType': 5126, 'count': count, 'type': kind}
    if minimum is not None:
        record.update(min=minimum, max=maximum)
    index = len(gltf['accessors'])
    gltf['accessors'].append(record)
    return index

from mathutils import Euler
axis = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
keys = accessor([0, 1], 'SCALAR', 2, [0], [1])
idle = {'name': 'Idle', 'samplers': [], 'channels': []}
for index, node in enumerate(gltf['nodes']):
    pose = rest.get(node.get('name'))
    if pose is None:
        continue
    location = list(axis @ Vector(pose['location']))
    rotation = (axis @ Euler(pose['rotation']).to_matrix() @ axis.inverted()).to_quaternion()
    rotation = [rotation.x, rotation.y, rotation.z, rotation.w]
    scale = [pose['scale'][0], pose['scale'][2], pose['scale'][1]]
    node.update(translation=location, rotation=rotation, scale=scale)
    for path, values in [('translation', location), ('rotation', rotation), ('scale', scale)]:
        result = accessor(values + values, 'VEC4' if path == 'rotation' else 'VEC3', 2)
        sampler = len(idle['samplers'])
        idle['samplers'].append({'input': keys, 'output': result, 'interpolation': 'LINEAR'})
        idle['channels'].append({'sampler': sampler, 'target': {'node': index, 'path': path}})
gltf['animations'] = [idle] + [a for a in gltf['animations'] if a['name'] != 'Idle']
gltf['buffers'][0]['byteLength'] = len(binary)
encoded = json.dumps(gltf, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
encoded += b' ' * (-len(encoded) % 4)
binary.extend(b'\0' * (-len(binary) % 4))
output.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(encoded) + len(binary))
    + struct.pack('<II', len(encoded), 0x4E4F534A) + encoded
    + struct.pack('<II', len(binary), 0x004E4942) + binary)
print('Exported Iskra with clips:', [a['name'] for a in gltf['animations']], output)
