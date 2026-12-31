"""Build the lecture 3D models added in v1.99 from BodyParts3D 4.3 plus Review Studio schematics.

Usage:
  python3 scripts/build-lecture-models.py <BodyParts3D 4.3 clone> [model ...]

The clone is https://github.com/olivercase/body_parts_3d_api (read with GIT_LFS_SKIP_SMUDGE=1).
Mesh files are fetched individually from its Git LFS media URLs into work/bp3d-4.3/ and checked
against the LFS SHA-256 recorded in the clone. Models: mediastinum, renal-vessels,
renal-relations, intercostal-space, renal-posterior-wall-pelvis (adds pelvis and upper femora to the
existing posterior abdominal wall model). Outputs go to public/anatomy-models/.
"""
import csv
import gzip
import hashlib
import json
import math
import os
import re
import struct
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import fast_simplification
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/anatomy-models'
CACHE = ROOT / 'work/bp3d-4.3'
BP3D_CREDIT = 'BodyParts3D / Anatomography 4.3, © DBCLS; CC BY-SA 2.1 Japan'
SCHEMATIC_CREDIT = 'Review Studio original schematic; relative dimensions are illustrative'
MEDIA = 'https://media.githubusercontent.com/media/olivercase/body_parts_3d_api/main/meshes/'

RED, DEEP_RED = (.72, .22, .24), (.62, .16, .2)
BLUE, DEEP_BLUE = (.27, .42, .72), (.22, .33, .62)
NERVE, NERVE_2 = (.93, .80, .30), (.86, .66, .22)
LYMPH = (.55, .78, .52)
MUSCLE, MUSCLE_2, MUSCLE_3 = (.69, .33, .33), (.76, .42, .38), (.6, .27, .3)
BONE, CARTILAGE, FAT = (.86, .82, .72), (.28, .60, .67), (.93, .86, .56)
KIDNEY, ADRENAL, URETER = (.73, .40, .42), (.85, .65, .32), (.86, .74, .46)
LIVER, SPLEEN, STOMACH = (.55, .27, .24), (.52, .30, .42), (.82, .55, .5)
GUT, PANCREAS, GALL = (.86, .62, .52), (.9, .74, .46), (.4, .6, .3)
HEART, THYMUS, PLEURA = (.66, .3, .32), (.82, .68, .6), (.62, .74, .82)


# ---------- source meshes -------------------------------------------------

class Source:
    def __init__(self, clone):
        self.clone = Path(clone)
        self.rows = {r['fj_id']: r for r in csv.DictReader(open(self.clone / 'MANIFEST.csv'))}
        self.files = {}
        for path in (self.clone / 'meshes').glob('*.obj'):
            self.files[path.name.split('_')[0]] = path

    def mesh(self, fj):
        pointer = self.files[fj]
        oid = re.search(r'oid sha256:([0-9a-f]{64})', pointer.read_text(errors='ignore'))
        CACHE.mkdir(parents=True, exist_ok=True)
        target = CACHE / pointer.name
        if not target.exists():
            data = urllib.request.urlopen(MEDIA + urllib.parse.quote(pointer.name), timeout=60).read()
            if oid and hashlib.sha256(data).hexdigest() != oid.group(1):
                raise SystemExit(f'{fj}: SHA-256 mismatch')
            target.write_bytes(data)
        vertices, faces = [], []
        for line in target.read_bytes().splitlines():
            parts = line.split()
            if not parts:
                continue
            if parts[0] == b'v':
                vertices.append(list(map(float, parts[1:4])))
            elif parts[0] == b'f':
                idx = [int(item.split(b'/')[0]) - 1 for item in parts[1:]]
                faces.extend((idx[0], idx[i], idx[i + 1]) for i in range(1, len(idx) - 1))
        xyz = np.asarray(vertices, dtype='f8')[:, [0, 2, 1]] * [1, 1, -1]  # same axes as the existing atlas
        return xyz, np.asarray(faces, dtype='i8')

    def part(self, fjs, limit=None):
        verts, faces, offset = [], [], 0
        for fj in fjs:
            xyz, f = self.mesh(fj)
            verts.append(xyz)
            faces.append(f + offset)
            offset += len(xyz)
        xyz, f = np.concatenate(verts), np.concatenate(faces)
        return simplify(xyz, f, limit) if limit else (xyz, f)


def simplify(xyz, faces, limit):
    if len(faces) <= limit:
        return xyz, faces
    out, f = fast_simplification.simplify(xyz.astype('f4'), faces.astype('i4'), target_reduction=1 - limit / len(faces))
    return out.astype('f8'), f.astype('i8')


def cut(xyz, faces, axis, value, keep_above):
    """Cut a mesh exactly at a plane so trimmed vessels end cleanly instead of in a jagged fringe."""
    side = (xyz[:, axis] >= value) if keep_above else (xyz[:, axis] <= value)
    inside = side[faces]
    kept = [faces[inside.all(1)]]
    points = [xyz]
    new = {}

    def crossing(a, b):
        key = (min(a, b), max(a, b))
        if key not in new:
            t = (value - xyz[a, axis]) / (xyz[b, axis] - xyz[a, axis])
            new[key] = len(xyz) + len(new)
            points.append((xyz[a] + t * (xyz[b] - xyz[a]))[None])
        return new[key]
    extra = []
    for tri, flags in zip(faces[inside.any(1) & ~inside.all(1)], inside[inside.any(1) & ~inside.all(1)]):
        polygon = []
        for i in range(3):
            a, b = tri[i], tri[(i + 1) % 3]
            if flags[i]:
                polygon.append(a)
            if flags[i] != flags[(i + 1) % 3]:
                polygon.append(crossing(a, b))
        extra += [(polygon[0], polygon[k], polygon[k + 1]) for k in range(1, len(polygon) - 1)]
    if extra:
        kept.append(np.asarray(extra))
    xyz, faces = np.concatenate(points), np.concatenate(kept)
    used = np.unique(faces)
    remap = np.full(len(xyz), -1)
    remap[used] = np.arange(len(used))
    return xyz[used], remap[faces]


def clip(xyz, faces, low, high):
    for axis in range(3):
        if np.isfinite(low[axis]) and low[axis] > -1e8:
            xyz, faces = cut(xyz, faces, axis, low[axis], True)
        if len(faces) and np.isfinite(high[axis]) and high[axis] < 1e8:
            xyz, faces = cut(xyz, faces, axis, high[axis], False)
        if not len(faces):
            break
    return xyz, faces


# ---------- procedural geometry ------------------------------------------

def catmull(points, samples=24):
    p = np.asarray(points, dtype='f8')
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, samples, endpoint=False):
            a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
            out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    out.append(p[-2])
    return np.asarray(out)


def tube(path, radius, sides=12, caps=True):
    path = np.asarray(path, dtype='f8')
    radius = np.broadcast_to(np.asarray(radius, dtype='f8'), (len(path),))
    tangents = np.gradient(path, axis=0)
    tangents /= np.maximum(np.linalg.norm(tangents, axis=1, keepdims=True), 1e-12)
    ref = np.array([0, 0, 1.]) if abs(tangents[0][2]) < .9 else np.array([1., 0, 0])
    normal = np.cross(tangents[0], ref)
    normal /= np.linalg.norm(normal)
    rings = []
    for i, t in enumerate(tangents):
        normal = normal - t * (normal @ t)  # parallel transport keeps the tube from twisting
        normal /= np.linalg.norm(normal)
        binormal = np.cross(t, normal)
        angles = np.linspace(0, 2 * np.pi, sides, endpoint=False)
        rings.append(path[i] + radius[i] * (np.cos(angles)[:, None] * normal + np.sin(angles)[:, None] * binormal))
    xyz = np.concatenate(rings)
    faces = []
    for i in range(len(path) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            c, d = a + sides, b + sides
            faces += [(a, c, b), (b, c, d)]
    if caps:
        for end, flip in ((0, True), (len(path) - 1, False)):
            centre = len(xyz)
            xyz = np.vstack([xyz, path[end]])
            for j in range(sides):
                a, b = end * sides + j, end * sides + (j + 1) % sides
                faces.append((centre, b, a) if flip else (centre, a, b))
    return xyz, np.asarray(faces)


def box(low, high):
    (x0, y0, z0), (x1, y1, z1) = low, high
    xyz = np.array([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]])
    faces = np.array([[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6], [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3]])
    return xyz, faces


def merge(*meshes):
    verts, faces, offset = [], [], 0
    for xyz, f in meshes:
        verts.append(xyz)
        faces.append(np.asarray(f) + offset)
        offset += len(xyz)
    return np.concatenate(verts), np.concatenate(faces)


# ---------- GLB output -----------------------------------------------------

def pack(doc, binary):
    encoded = json.dumps(doc, separators=(',', ':')).encode()
    encoded += b' ' * (-len(encoded) % 4)
    binary = bytes(binary) + b'\0' * (-len(binary) % 4)
    return (struct.pack('<4sIIII', b'glTF', 2, 28 + len(encoded) + len(binary), len(encoded), 0x4e4f534a)
            + encoded + struct.pack('<II', len(binary), 0x004e4942) + binary)


def unpack(raw):
    size = struct.unpack_from('<I', raw, 12)[0]
    return json.loads(raw[20:20 + size]), raw[28 + size:]


def normals(xyz, faces):
    n = np.zeros_like(xyz)
    v = np.cross(xyz[faces[:, 1]] - xyz[faces[:, 0]], xyz[faces[:, 2]] - xyz[faces[:, 0]])
    for i in range(3):
        np.add.at(n, faces[:, i], v)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def glb(parts, credit):
    """parts: list of (id, xyz, faces, colour) already in model space."""
    doc = dict(asset={'version': '2.0', 'copyright': credit}, scene=0, scenes=[{'nodes': []}],
               nodes=[], meshes=[], materials=[], buffers=[], bufferViews=[], accessors=[])
    binary = bytearray()

    def accessor(values, kind, component, bounds=False):
        doc['bufferViews'].append(dict(buffer=0, byteOffset=len(binary), byteLength=values.nbytes))
        binary.extend(values.tobytes())
        row = dict(bufferView=len(doc['bufferViews']) - 1, componentType=component, count=len(values), type=kind)
        if bounds:
            row.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        doc['accessors'].append(row)
        return len(doc['accessors']) - 1

    for name, xyz, faces, colour in parts:
        # Quantize like the existing atlas: positions to a 2^-14 grid relative to scale, normals to 1/1024.
        scale = 2 ** (14 - int(np.floor(np.log2(max(np.abs(xyz).max(), 1e-6)))))
        position = (np.round(xyz * scale) / scale).astype('<f4')
        normal = (np.round(normals(xyz, faces) * 1024) / 1024).astype('<f4')
        index = len(doc['nodes'])
        doc['nodes'].append(dict(name=name, mesh=index))
        doc['scenes'][0]['nodes'].append(index)
        doc['materials'].append(dict(pbrMetallicRoughness=dict(baseColorFactor=[*colour, 1], metallicFactor=0, roughnessFactor=.8)))
        doc['meshes'].append(dict(name=name, primitives=[dict(attributes=dict(
            POSITION=accessor(position, 'VEC3', 5126, True), NORMAL=accessor(normal, 'VEC3', 5126)),
            indices=accessor(np.asarray(faces, dtype='<u4').reshape(-1), 'SCALAR', 5125), material=index)]))
    doc['buffers'].append(dict(byteLength=len(binary) + (-len(binary) % 4)))
    return pack(doc, binary)


def fit(parts, size=3.0):
    points = np.concatenate([p[1] for p in parts])
    low, high = points.min(axis=0), points.max(axis=0)
    centre, extent = (low + high) / 2, max(high - low)
    return [(n, (xyz - centre) / extent * size, f, c) for n, xyz, f, c in parts]


def read_accessor(doc, binary, idx):
    a = doc['accessors'][idx]
    b = doc['bufferViews'][a['bufferView']]
    dtype = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5122: '<i2', 5121: 'u1'}[a['componentType']])
    count = {'VEC3': 3, 'SCALAR': 1}[a['type']]
    offset = b.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = b.get('byteStride', dtype.itemsize * count)
    rows = np.lib.stride_tricks.as_strided(np.frombuffer(binary, dtype='u1', offset=offset),
                                           shape=(a['count'], dtype.itemsize * count), strides=(stride, 1))
    values = np.ascontiguousarray(rows).view(dtype).reshape(-1, count)
    return values / np.iinfo(dtype).max if a.get('normalized') else values


def thumbnail(raw, key, yaw=-.30, pitch=.14, only=None):
    doc, binary = unpack(raw)

    values = lambda idx: read_accessor(doc, binary, idx)

    forward = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
    right = np.cross([0, 1, 0], forward)
    right /= np.linalg.norm(right)
    up = np.cross(forward, right)
    basis = np.stack([right, -up, forward], axis=1)
    triangles, colours = [], []
    for node in doc['nodes']:
        if only and node['name'] not in only:
            continue
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            xyz = values(primitive['attributes']['POSITION']) @ basis
            tris = xyz[values(primitive['indices']).reshape(-1, 3)]
            n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
            light = .50 + .50 * np.abs(n @ [-.32, -.44, .84])
            colour = doc['materials'][primitive['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
            colours.extend(np.clip(np.power(np.array(colour), .65) * light[:, None] * 255 + 12, 0, 255).astype('uint8'))
            triangles.extend(tris)
    tris = np.asarray(triangles)
    depth = tris[:, :, 2].mean(axis=1)
    xy = tris[:, :, :2]
    low, high = xy.min(axis=(0, 1)), xy.max(axis=(0, 1))
    size = np.array([840, 450])
    xy = (xy - (low + high) / 2) * min((size - [44, 24]) / np.maximum(high - low, 1e-12)) + size / 2
    image = Image.new('RGBA', tuple(size))
    draw = ImageDraw.Draw(image)
    for i in depth.argsort():
        draw.polygon(xy[i].ravel().tolist(), fill=tuple(colours[i]) + (255,))
    image.resize((560, 300), Image.Resampling.LANCZOS).save(OUT / f'{key}.webp', quality=86)


def write(key, parts, credit, labels, view=None):
    raw = glb(parts, credit)
    (OUT / f'{key}.glb.gz').write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    thumbnail(raw, key, **(view or {}))
    structures = json.loads((OUT / 'structures.json').read_text())
    structures[key] = {name: labels[name] for name, *_ in parts}
    (OUT / 'structures.json').write_text(json.dumps(structures, ensure_ascii=False, separators=(',', ':')))
    faces = sum(len(p[2]) for p in parts)
    print(f'{key}: {len(parts)} structures, {faces} triangles, {len(raw)} bytes')


# ---------- models ---------------------------------------------------------

def existing(key):
    doc, binary = unpack(gzip.decompress((OUT / f'{key}.glb.gz').read_bytes()))
    parts = []
    for node in doc['nodes']:
        p = doc['meshes'][node['mesh']]['primitives'][0]

        colour = tuple(doc['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3])
        parts.append((node['name'], read_accessor(doc, binary, p['attributes']['POSITION']).astype('f8'),
                      read_accessor(doc, binary, p['indices']).reshape(-1, 3).astype('i8'), colour))
    return parts


def frame_from(src, parts, anchors):
    """Solve model = raw * s + t from bounding boxes of structures present in both frames."""
    rows, targets = [], []
    current = {name: xyz for name, xyz, *_ in parts}
    for name, fjs in anchors.items():
        raw, _ = src.part(fjs)
        for a, b in ((raw.min(0), current[name].min(0)), (raw.max(0), current[name].max(0))):
            for axis in range(3):
                row = [0, 0, 0, 0]
                row[0], row[axis + 1] = a[axis], 1
                rows.append(row)
                targets.append(b[axis])
    solution, *_ = np.linalg.lstsq(np.asarray(rows), np.asarray(targets), rcond=None)
    scale, offset = solution[0], solution[1:]
    residual = np.abs(np.asarray(rows) @ solution - targets).max()
    print(f'  frame: scale {scale:.6f}, max bbox residual {residual:.4f} model units')
    return lambda xyz: xyz * scale + offset, scale


def mediastinum(src):
    parts = existing('mediastinum')
    keep = [p for p in parts if p[0] in {
        'ascending-aorta', 'arch-of-aorta', 'descending-thoracic-aorta', 'brachiocephalic-artery',
        'left-common-carotid-artery', 'left-subclavian-artery', 'superior-vena-cava', 'left-brachiocephalic-vein',
        'right-brachiocephalic-vein', 'azygos-vein', 'pulmonary-trunk', 'trachea', 'esophagus'}]
    to_model, scale = frame_from(src, keep, {'trachea': ['FJ2541'], 'esophagus': ['FJ2563'], 'azygos-vein': ['FJ3416'],
                                              'superior-vena-cava': ['FJ3645'], 'arch-of-aorta': ['FJ3411']})
    allpts = np.concatenate([p[1] for p in keep])
    low, high = allpts.min(0) - [.15, .05, .15], allpts.max(0) + [.15, .25, .15]

    def add(name, fjs, colour, limit=4000, clip_box=True):
        xyz, f = src.part(fjs, limit)
        xyz = to_model(xyz)
        if clip_box:
            xyz, f = clip(xyz, f, low, high)
        keep.append((name, xyz, f, colour))

    add('heart', ['FJ2428', 'FJ2438', 'FJ2439'], HEART, 9000, clip_box=False)
    add('thymus', ['FJ3150', 'FJ3151'], THYMUS, 2000)
    add('right-vagus-nerve', ['FJ4024'], NERVE, 3000)
    add('left-vagus-nerve', ['FJ3926'], NERVE, 3000)
    add('right-recurrent-laryngeal-nerve', ['FJ4021'], NERVE_2, 1500)
    add('left-recurrent-laryngeal-nerve', ['FJ3923'], NERVE_2, 2000)
    add('left-phrenic-nerve', ['FJ4157', 'FJ4279', 'FJ4156', 'FJ4226'], NERVE, 1500)
    add('hemiazygos-vein', ['FJ3434'], DEEP_BLUE, 2000)
    add('accessory-hemiazygos-vein', ['FJ1981'], DEEP_BLUE, 2000)
    add('left-superior-intercostal-vein', ['FJ1986'], DEEP_BLUE, 800)
    add('internal-thoracic-arteries', ['FJ1937', 'FJ1972'], DEEP_RED, 3000)
    add('left-internal-jugular-vein', ['FJ3485'], BLUE, 600)
    add('left-subclavian-vein', ['FJ3486'], BLUE, 600)

    named = {p[0]: p[1] for p in keep}
    heart = named['heart']
    svc, ivc_top = named['superior-vena-cava'], heart[heart[:, 1] < np.percentile(heart[:, 1], 4)]
    rbcv = named['right-brachiocephalic-vein']
    # Right phrenic nerve (schematic): descends on the right brachiocephalic vein and SVC, over the
    # pericardium of the right atrium, to the IVC opening. It lies anterior to the lung root.
    def right_edge(pts, y):
        band = pts[np.abs(pts[:, 1] - y) < .04]
        return band[np.argmin(band[:, 0])] if len(band) else pts[np.argmin(pts[:, 0])]
    ra = heart[heart[:, 0] < np.percentile(heart[:, 0], 12)]
    top = rbcv[rbcv[:, 1] > np.percentile(rbcv[:, 1], 90)].mean(0) + [-.02, .05, .02]
    path = [top,
            right_edge(rbcv, rbcv[:, 1].mean()) + [-.02, 0, .02],
            svc[svc[:, 0] < np.percentile(svc[:, 0], 10)].mean(0) + [-.03, 0, .03],
            ra[np.argmax(ra[:, 1])] + [-.03, -.02, .02],
            ra[np.argmin(np.abs(ra[:, 1] - ra[:, 1].mean()))] + [-.04, 0, .02],
            ra[np.argmin(ra[:, 1])] + [-.02, -.06, 0]]
    keep.append(('right-phrenic-nerve', *tube(catmull(path, 16), .011, 10), NERVE))

    # Thoracic duct (schematic): through the aortic hiatus between the aorta and azygos vein, ascends
    # posterior to the oesophagus, crosses to the left near T4–T5, then arches to the left venous angle.
    aorta, azygos, oes = named['descending-thoracic-aorta'], named['azygos-vein'], named['esophagus']
    ij, sv = named['left-internal-jugular-vein'], named['left-subclavian-vein']
    y0, y1 = aorta[:, 1].min(), oes[:, 1].max()

    def at(pts, y):
        band = pts[np.abs(pts[:, 1] - y) < .03]
        return band.mean(0) if len(band) else pts[np.argmin(np.abs(pts[:, 1] - y))]
    angle = np.vstack([ij, sv])
    angle = angle[np.argmin(np.linalg.norm(angle - [ij[:, 0].mean(), ij[:, 1].min(), ij[:, 2].mean()], axis=1))]
    points = []
    for t in np.linspace(0, .55, 5):
        y = y0 + (y1 - y0) * t
        a, z = at(aorta, y), at(azygos, y)
        points.append((a + z) / 2 + [0, 0, -.015])
    for t in (.68, .8):
        y = y0 + (y1 - y0) * t
        points.append(at(oes, y) + [.03 + (t - .68) * .3, 0, -.035])
    points += [angle + [.03, .05, -.03], angle + [0, .01, 0]]
    keep.append(('thoracic-duct', *tube(catmull(points, 14), .016, 10), LYMPH))

    labels = {
        'ascending-aorta': 'Ascending aorta', 'arch-of-aorta': 'Arch of aorta', 'descending-thoracic-aorta': 'Descending thoracic aorta',
        'brachiocephalic-artery': 'Brachiocephalic artery', 'left-common-carotid-artery': 'Left common carotid artery',
        'left-subclavian-artery': 'Left subclavian artery', 'superior-vena-cava': 'Superior vena cava',
        'left-brachiocephalic-vein': 'Left brachiocephalic vein', 'right-brachiocephalic-vein': 'Right brachiocephalic vein',
        'azygos-vein': 'Azygos vein', 'pulmonary-trunk': 'Pulmonary trunk', 'trachea': 'Trachea', 'esophagus': 'Esophagus',
        'heart': 'Heart (atria and ventricles)', 'thymus': 'Thymus', 'right-vagus-nerve': 'Right vagus nerve',
        'left-vagus-nerve': 'Left vagus nerve', 'right-recurrent-laryngeal-nerve': 'Right recurrent laryngeal nerve',
        'left-recurrent-laryngeal-nerve': 'Left recurrent laryngeal nerve', 'left-phrenic-nerve': 'Left phrenic nerve',
        'right-phrenic-nerve': 'Right phrenic nerve (schematic course)', 'hemiazygos-vein': 'Hemiazygos vein',
        'accessory-hemiazygos-vein': 'Accessory hemiazygos vein', 'left-superior-intercostal-vein': 'Left superior intercostal vein',
        'internal-thoracic-arteries': 'Internal thoracic arteries', 'left-internal-jugular-vein': 'Left internal jugular vein',
        'left-subclavian-vein': 'Left subclavian vein', 'thoracic-duct': 'Thoracic duct (schematic course)'}
    write('mediastinum', keep, 'BodyParts3D, © DBCLS (CC BY 4.0) and BodyParts3D / Anatomography 4.3, © DBCLS '
          '(CC BY-SA 2.1 Japan); Review Studio schematic right phrenic nerve and thoracic duct', labels,
          dict(yaw=1.2, pitch=.08))


def renal_vessels(src):
    spec = [
        ('right-kidney', ['FJ3147'], KIDNEY, 3000), ('left-kidney', ['FJ3145'], KIDNEY, 3000),
        ('right-adrenal-gland', ['FJ3130'], ADRENAL, 1500), ('left-adrenal-gland', ['FJ3129'], ADRENAL, 1500),
        ('descending-aorta', ['FJ3427'], RED, 3000), ('inferior-vena-cava', ['FJ3441', 'FJ3659'], BLUE, 2500),
        ('celiac-trunk', ['FJ3421'], DEEP_RED, 400), ('superior-mesenteric-artery', ['FJ3644'], DEEP_RED, 1200),
        ('inferior-mesenteric-artery', ['FJ3442'], DEEP_RED, 600),
        ('right-renal-artery', ['FJ3576'], RED, 800), ('left-renal-artery', ['FJ3476'], RED, 800),
        ('right-renal-vein', ['FJ3577', 'FJ3578'], BLUE, 2500), ('left-renal-vein', ['FJ3477', 'FJ3478'], BLUE, 2500),
        ('right-suprarenal-vein', ['FJ3580'], DEEP_BLUE, 500), ('left-suprarenal-vein', ['FJ3480'], DEEP_BLUE, 500),
        ('right-gonadal-artery', ['FJ3617'], DEEP_RED, 2500), ('left-gonadal-artery', ['FJ3532'], DEEP_RED, 2500),
        ('right-gonadal-vein', ['FJ3618'], DEEP_BLUE, 2500), ('left-gonadal-vein', ['FJ3533'], DEEP_BLUE, 2500),
        ('right-ureter', ['FJ3146'], URETER, 1500), ('left-ureter', ['FJ3144'], URETER, 1500),
        ('right-common-iliac-artery', ['FJ3565'], RED, 400), ('left-common-iliac-artery', ['FJ3464'], RED, 400),
        ('right-common-iliac-vein', ['FJ3566'], BLUE, 400), ('left-common-iliac-vein', ['FJ3465'], BLUE, 400),
    ]
    parts = [(name, *src.part(fjs, limit), colour) for name, fjs, colour, limit in spec]
    kidney = np.vstack([parts[0][1], parts[1][1]])
    pelvic = np.vstack([p[1] for p in parts if 'common-iliac' in p[0]])
    low = np.array([-1e9, pelvic[:, 1].min() - 30, -1e9])
    high = np.array([1e9, kidney[:, 1].max() + 60, 1e9])
    # Keep the abdominal course only: the long thoracic aorta and the scrotal gonadal vessels are trimmed.
    parts = [(n, *clip(xyz, f, low, high), c) for n, xyz, f, c in parts]
    labels = {
        'right-kidney': 'Right kidney', 'left-kidney': 'Left kidney', 'right-adrenal-gland': 'Right suprarenal gland',
        'left-adrenal-gland': 'Left suprarenal gland', 'descending-aorta': 'Abdominal aorta', 'inferior-vena-cava': 'Inferior vena cava',
        'celiac-trunk': 'Coeliac trunk', 'superior-mesenteric-artery': 'Superior mesenteric artery',
        'inferior-mesenteric-artery': 'Inferior mesenteric artery', 'right-renal-artery': 'Right renal artery',
        'left-renal-artery': 'Left renal artery', 'right-renal-vein': 'Right renal vein', 'left-renal-vein': 'Left renal vein',
        'right-suprarenal-vein': 'Right suprarenal vein', 'left-suprarenal-vein': 'Left suprarenal vein',
        'right-gonadal-artery': 'Right gonadal (testicular) artery', 'left-gonadal-artery': 'Left gonadal (testicular) artery',
        'right-gonadal-vein': 'Right gonadal (testicular) vein', 'left-gonadal-vein': 'Left gonadal (testicular) vein',
        'right-ureter': 'Right ureter', 'left-ureter': 'Left ureter',
        'right-common-iliac-artery': 'Right common iliac artery', 'left-common-iliac-artery': 'Left common iliac artery',
        'right-common-iliac-vein': 'Right common iliac vein', 'left-common-iliac-vein': 'Left common iliac vein'}
    write('renal-vessels', fit(parts), BP3D_CREDIT, labels, dict(yaw=-.25, pitch=.08))


def renal_relations(src):
    liver = ['FJ1858', 'FJ2409', 'FJ2816', 'FJ2818', 'FJ2819', 'FJ2820', 'FJ2821', 'FJ2822', 'FJ2823', 'FJ2824']
    spec = [
        ('right-kidney', ['FJ3147'], KIDNEY, 3000), ('left-kidney', ['FJ3145'], KIDNEY, 3000),
        ('right-adrenal-gland', ['FJ3130'], ADRENAL, 1500), ('left-adrenal-gland', ['FJ3129'], ADRENAL, 1500),
        ('liver', liver, LIVER, 9000), ('gallbladder', ['FJ2817'], GALL, 1200), ('stomach', ['FJ2564'], STOMACH, 2500),
        ('spleen', ['FJ2561'], SPLEEN, 1500), ('pancreas', ['FJ2629'], PANCREAS, 3000), ('duodenum', ['FJ2573'], GUT, 2000),
        ('ascending-colon', ['FJ2566'], GUT, 2500), ('transverse-colon', ['FJ2572'], GUT, 2500), ('descending-colon', ['FJ2567'], GUT, 3000),
        ('diaphragm', ['FJ3131'], MUSCLE_3, 9000), ('right-psoas-major', ['FJ1431'], MUSCLE, 2500), ('left-psoas-major', ['FJ1431M'], MUSCLE, 2500),
        ('right-twelfth-rib', ['FJ3332'], BONE, 800), ('left-twelfth-rib', ['FJ3227'], BONE, 800),
        ('l1-vertebra', ['FJ3157'], BONE, 2000), ('l2-vertebra', ['FJ3159'], BONE, 2000), ('l3-vertebra', ['FJ3162'], BONE, 2000),
        ('abdominal-aorta', ['FJ3427'], RED, 2500), ('inferior-vena-cava', ['FJ3441', 'FJ3659'], BLUE, 2500),
    ]
    parts = [(name, *src.part(fjs, limit), colour) for name, fjs, colour, limit in spec]
    kidney = np.vstack([parts[0][1], parts[1][1]])
    low = np.array([-1e9, kidney[:, 1].min() - 90, -1e9])
    liver_top = next(xyz for n, xyz, *_ in parts if n == 'liver')[:, 1].max()
    high = np.array([1e9, min(kidney[:, 1].max() + 140, liver_top - 5), 1e9])
    parts = [(n, *clip(xyz, f, low, high), c) for n, xyz, f, c in parts]
    labels = {
        'right-kidney': 'Right kidney', 'left-kidney': 'Left kidney', 'right-adrenal-gland': 'Right suprarenal gland',
        'left-adrenal-gland': 'Left suprarenal gland', 'liver': 'Liver', 'gallbladder': 'Gallbladder', 'stomach': 'Stomach',
        'spleen': 'Spleen', 'pancreas': 'Pancreas', 'duodenum': 'Duodenum', 'ascending-colon': 'Ascending colon and right colic flexure',
        'transverse-colon': 'Transverse colon', 'descending-colon': 'Descending colon and left colic flexure', 'diaphragm': 'Diaphragm',
        'right-psoas-major': 'Right psoas major', 'left-psoas-major': 'Left psoas major', 'right-twelfth-rib': 'Right twelfth rib',
        'left-twelfth-rib': 'Left twelfth rib', 'l1-vertebra': 'L1 vertebra', 'l2-vertebra': 'L2 vertebra',
        'l3-vertebra': 'L3 vertebra', 'abdominal-aorta': 'Abdominal aorta', 'inferior-vena-cava': 'Inferior vena cava'}
    write('renal-relations', fit(parts), BP3D_CREDIT, labels,
          dict(yaw=math.pi - .25, pitch=.12, only={n for n, *_ in parts if n != 'diaphragm'}))


def intercostal_space(_src=None):
    """A short segment of one lateral intercostal space. Built with x = anterior, y = up, z = outward, then rotated."""
    L = 2.2  # length along the space
    xs = np.linspace(-L / 2, L / 2, 40)
    curve = lambda x: -.12 * (x / (L / 2)) ** 2  # gentle convexity of the chest wall

    def rib(y_top):
        # Rib cross-section with the costal groove on the inner lower border.
        h, d = .34, .16
        outline = np.array([[0, 0], [d, 0], [d * 1.05, -h * .45], [d * .9, -h * .95], [d * .55, -h], [d * .42, -h * .72],
                            [d * .3, -h * .72], [d * .18, -h * .98], [0, -h * .9], [-.01, -h * .4]])
        rings = [np.column_stack([np.full(len(outline), x), y_top + outline[:, 1], curve(x) + outline[:, 0] - d]) for x in xs]
        xyz = np.concatenate(rings)
        n, faces = len(outline), []
        for i in range(len(xs) - 1):
            for j in range(n):
                a, b = i * n + j, i * n + (j + 1) % n
                faces += [(a, b, a + n), (b, b + n, a + n)]
        for end, flip in ((0, True), (len(xs) - 1, False)):
            c = len(xyz)
            xyz = np.vstack([xyz, xyz[end * n:end * n + n].mean(0)])
            faces += [(c, end * n + (j + 1) % n, end * n + j) if flip else (c, end * n + j, end * n + (j + 1) % n) for j in range(n)]
        return xyz, np.asarray(faces)

    def sheet(y0, y1, z, thickness, fibre_angle, x0):
        # Muscle layer drawn as close-set fibre strips so the fibre direction is visible.
        # Layers are cut back in steps (x0) like a layered dissection, so deeper structures show.
        strips, spacing = [], .055
        direction = np.array([np.cos(fibre_angle), np.sin(fibre_angle)])
        for offset in np.arange(-2 * L, 2 * L, spacing):
            pts = []
            for t in np.linspace(-1.2, 1.2, 60):
                x, y = offset + direction[0] * t, (y0 + y1) / 2 + direction[1] * t
                if x0 <= x <= L / 2 and y0 <= y <= y1:
                    pts.append([x, y, curve(x) + z])
            if len(pts) >= 2:
                strips.append(tube(np.asarray(pts), thickness, 6))
        return merge(*strips)

    upper, lower = rib(.62), rib(-.18)
    space_top, space_bottom = .62 - .34, -.18
    parts = [
        ('rib-above', *upper, BONE), ('rib-below', *lower, BONE),
        ('external-intercostal', *sheet(space_bottom, space_top, .012, .02, math.radians(-55), .25), MUSCLE_2),
        ('internal-intercostal', *sheet(space_bottom, space_top, -.06, .02, math.radians(52), -.2), MUSCLE),
        ('innermost-intercostal', *sheet(space_bottom, space_top, -.2, .016, math.radians(48), -L / 2), MUSCLE_3),
    ]
    # Neurovascular bundle in the costal groove, between the internal and innermost layers: V–A–N from above down.
    groove_y, groove_z = .62 - .34 * .8, -.11
    bundle = [('posterior-intercostal-vein', .0, .028, BLUE), ('posterior-intercostal-artery', -.06, .024, RED),
              ('intercostal-nerve', -.115, .022, NERVE)]
    for name, dy, r, colour in bundle:
        path = np.column_stack([xs, np.full(len(xs), groove_y + dy), curve(xs) + groove_z])
        parts.append((name, *tube(path, r, 12), colour))
    # Collateral branches run along the upper border of the rib below.
    for name, dy, r, colour in [('collateral-vessels', .03, .014, RED), ('collateral-nerve-branch', -.01, .013, NERVE_2)]:
        path = np.column_stack([xs[8:], np.full(len(xs) - 8, -.18 + dy + .02), curve(xs[8:]) + groove_z])
        parts.append((name, *tube(path, r, 10), colour))
    # Lateral cutaneous branch leaves the main nerve and pierces outward.
    origin = np.array([-.55, groove_y - .115, curve(-.55) + groove_z])
    lateral = catmull([origin, origin + [-.08, -.06, .1], origin + [-.12, -.08, .26]], 12)
    parts.append(('lateral-cutaneous-branch', *tube(lateral, .013, 8), NERVE))
    # Endothoracic fascia and parietal pleura deep to the innermost layer.
    pleura = []
    ys = np.linspace(-.58, .66, 14)
    grid = np.array([[x, y, curve(x) - .245] for y in ys for x in xs])
    for i in range(len(ys) - 1):
        for j in range(len(xs) - 1):
            a = i * len(xs) + j
            pleura += [(a, a + 1, a + len(xs)), (a + 1, a + len(xs) + 1, a + len(xs))]
    pleura = np.asarray(pleura)
    parts.append(('parietal-pleura', *merge((grid, pleura), (grid - [0, 0, .012], pleura[:, ::-1])), PLEURA))
    # Safe needle path: just above the rib below, avoiding the main bundle under the rib above.
    needle = np.array([[.05, -.18 + .06, .5], [.05, -.18 + .06, -.32]])
    parts.append(('safe-needle-path', *tube(catmull(needle, 6), .01, 10), (.2, .2, .22)))
    labels = {
        'rib-above': 'Rib above (costal groove on its inner lower border)', 'rib-below': 'Rib below',
        'external-intercostal': 'External intercostal muscle', 'internal-intercostal': 'Internal intercostal muscle',
        'innermost-intercostal': 'Innermost intercostal muscle', 'posterior-intercostal-vein': 'Posterior intercostal vein',
        'posterior-intercostal-artery': 'Posterior intercostal artery', 'intercostal-nerve': 'Intercostal nerve',
        'collateral-vessels': 'Collateral intercostal vessels', 'collateral-nerve-branch': 'Collateral branch of intercostal nerve',
        'lateral-cutaneous-branch': 'Lateral cutaneous branch', 'parietal-pleura': 'Endothoracic fascia and parietal pleura',
        'safe-needle-path': 'Safe needle path (upper border of the rib below)'}
    # Place the segment on the right lateral chest wall in atlas axes (+x patient left, +y superior, +z anterior),
    # so the viewer's Right lateral and Anterior buttons keep their anatomical meaning.
    parts = [(n, np.column_stack([-xyz[:, 2], xyz[:, 1], xyz[:, 0]]), f, c) for n, xyz, f, c in fit(parts)]
    write('intercostal-space', parts, SCHEMATIC_CREDIT, labels, dict(yaw=-2.27, pitch=-.12))


def taubin(xyz, faces, iterations=24, lam=.5, mu=-.53):
    """Volume-preserving smoothing; removes the voxel staircase from reconstructed sinus surfaces."""
    edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    edges = np.unique(np.sort(edges, axis=1), axis=0)
    degree = np.bincount(edges.ravel(), minlength=len(xyz)).astype('f8')[:, None]
    xyz = xyz.copy()
    for i in range(iterations):
        total = np.zeros_like(xyz)
        np.add.at(total, edges[:, 0], xyz[edges[:, 1]])
        np.add.at(total, edges[:, 1], xyz[edges[:, 0]])
        delta = np.where(degree > 0, total / np.maximum(degree, 1) - xyz, 0)
        xyz += (lam if i % 2 == 0 else mu) * delta
    return xyz


def weld(xyz, faces, tolerance=1e-6):
    key = np.round(xyz / tolerance).astype('i8')
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    faces = inverse.reshape(-1)[faces]
    faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
    return xyz[first], faces


def nose(_src=None):
    """Clean two dense surfaces in the existing OrganUI nose model; every other mesh, name and material is kept."""
    path = OUT / 'nose.glb.gz'
    doc, binary = unpack(gzip.decompress(path.read_bytes()))
    parts = existing('nose')
    cleaned = []
    for name, xyz, faces, colour in parts:
        if name == 'maxillary-sinuses':
            xyz, faces = weld(xyz, faces)
            xyz, faces = simplify(taubin(xyz, faces), faces, 9000)
            xyz = taubin(xyz, faces, 8)
        elif name == 'olfactory-nerves':
            xyz, faces = simplify(*weld(xyz, faces), 12000)
        cleaned.append((name, xyz, faces))
    out = bytearray()
    views, accessors = [], []

    def accessor(values, kind, component, bounds=False):
        views.append(dict(buffer=0, byteOffset=len(out), byteLength=values.nbytes))
        out.extend(values.tobytes())
        row = dict(bufferView=len(views) - 1, componentType=component, count=len(values), type=kind)
        if bounds:
            row.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        accessors.append(row)
        return len(accessors) - 1
    for node, (name, xyz, faces) in zip(doc['nodes'], cleaned):
        primitive = doc['meshes'][node['mesh']]['primitives'][0]
        primitive['attributes'] = dict(POSITION=accessor(xyz.astype('<f4'), 'VEC3', 5126, True),
                                       NORMAL=accessor(normals(xyz, faces).astype('<f4'), 'VEC3', 5126))
        primitive['indices'] = accessor(np.asarray(faces, dtype='<u4').reshape(-1), 'SCALAR', 5125)
    doc.update(bufferViews=views, accessors=accessors, buffers=[dict(byteLength=len(out) + (-len(out) % 4))])
    raw = pack(doc, out)
    path.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(f'nose: {sum(len(f) for *_, f in cleaned)} triangles, {len(raw)} bytes (thumbnail kept)')



def renal_posterior_wall_pelvis(src):
    """Add the bony pelvis and upper femora to the posterior abdominal wall (owner, 2026-12-05), so psoas
    major and iliacus can be followed to the iliac fossa and lesser trochanter. Existing structures keep
    their ids and geometry; the new bones are placed in the model's frame from shared landmarks."""
    added = {'right-hip-bone', 'left-hip-bone', 'sacrum', 'right-femur', 'left-femur'}
    parts = [p for p in existing('renal-posterior-wall') if p[0] not in added]
    anchors = {'l1-vertebra': ['FJ3157'], 'l2-vertebra': ['FJ3159'], 'l3-vertebra': ['FJ3162'], 'l4-vertebra': ['FJ3165'],
               'l5-vertebra': ['FJ3168'], 'right-kidney': ['FJ3147'], 'left-kidney': ['FJ3145']}
    place, scale = frame_from(src, parts, anchors)
    # Keep the femur from the head down to just below the lesser trochanter, where psoas and iliacus end.
    muscles = np.vstack([xyz for n, xyz, *_ in parts if n.endswith(('psoas-major', 'iliacus'))])
    floor = muscles[:, 1].min() - 18 * scale
    for name, fjs, limit in (('right-hip-bone', ['FJ3152'], 2400), ('left-hip-bone', ['FJ3288'], 2400),
                             ('sacrum', ['FJ3393'], 4000), ('right-femur', ['FJ3365'], None), ('left-femur', ['FJ3259'], None)):
        xyz, faces = src.part(fjs, limit)
        xyz = place(xyz)
        if name.endswith('femur'):
            xyz, faces = cut(xyz, faces, 1, floor, True)
            xyz, faces = simplify(xyz, faces, 1600)
        parts.append((name, xyz, faces, BONE))
    labels = json.loads((OUT / 'structures.json').read_text())['renal-posterior-wall']
    labels.update({'right-hip-bone': 'Right hip bone', 'left-hip-bone': 'Left hip bone', 'sacrum': 'Sacrum',
                   'right-femur': 'Right femur (upper end)', 'left-femur': 'Left femur (upper end)'})
    write('renal-posterior-wall', parts, BP3D_CREDIT, labels)



ZA_FBX_SHA256 = {'MuscularSystem100.fbx': '4c19df534d5d84aabbce08604306aa0485b43e8a2483c72a95b569e1dfea2279',
                 'SkeletalSystem100.fbx': '294a649765cd060a62a4095da52b9c8ef2d97769aa447e196448aa5f7d596dea'}
ZA_CREDIT = ('BodyParts3D / Anatomography 4.3, © DBCLS (CC BY-SA 2.1 Japan); quadratus lumborum from Z-Anatomy '
             '(Gauthier Kervyn, Lluís Vinent Juanico and contributors, CC BY-SA 4.0)')


def za_mesh(path, model_name):
    """One mesh from a Z-Anatomy FBX export, in its world frame (Y up, -Z posterior, -X right)."""
    import fbx_binary
    nodes = fbx_binary.parse(path)
    objects = next(n for n in nodes if n[0] == 'Objects')
    connections = next(n for n in nodes if n[0] == 'Connections')
    by_id = {c[1][0]: c for c in objects[2]}
    parent, geometry_of = {}, {}
    for c in connections[2]:
        if c[1][0] != b'OO':
            continue
        src, dst = by_id.get(c[1][1]), by_id.get(c[1][2])
        if src and dst and src[0] == 'Geometry' and dst[0] == 'Model':
            geometry_of[c[1][2]] = c[1][1]
        if src and src[0] == 'Model':
            parent[c[1][1]] = c[1][2]

    def props(node):
        return {p[1][0].decode('latin1'): p[1][4:] for c in node[2] if c[0] == 'Properties70' for p in c[2]}

    def rotation(deg):
        rx, ry, rz = (math.radians(a) for a in deg)
        x = np.array([[1, 0, 0], [0, math.cos(rx), -math.sin(rx)], [0, math.sin(rx), math.cos(rx)]])
        y = np.array([[math.cos(ry), 0, math.sin(ry)], [0, 1, 0], [-math.sin(ry), 0, math.cos(ry)]])
        z = np.array([[math.cos(rz), -math.sin(rz), 0], [math.sin(rz), math.cos(rz), 0], [0, 0, 1]])
        return z @ y @ x

    def local(node):
        p, m = props(node), np.eye(4)
        m[:3, :3] = rotation(p.get('PreRotation', [0, 0, 0])) @ rotation(p.get('Lcl Rotation', [0, 0, 0])) @ np.diag(p.get('Lcl Scaling', [1, 1, 1]))
        m[:3, 3] = p.get('Lcl Translation', [0, 0, 0])
        return m

    model_id = next(k for k, c in by_id.items() if c[0] == 'Model' and c[1][1].split(b'\x00')[0].decode() == model_name)
    world, cur = np.eye(4), model_id
    while cur in by_id and by_id[cur][0] == 'Model':
        world, cur = local(by_id[cur]) @ world, parent.get(cur, 0)
    geometry = by_id[geometry_of[model_id]]
    vertices = next(fbx_binary.arr(c[1][0]) for c in geometry[2] if c[0] == 'Vertices').reshape(-1, 3).astype('f8')
    index = next(fbx_binary.arr(c[1][0]) for c in geometry[2] if c[0] == 'PolygonVertexIndex').astype('i8')
    faces, poly = [], []
    for i in index:
        poly.append(i if i >= 0 else -i - 1)
        if i < 0:
            faces.extend((poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1))
            poly = []
    xyz = np.c_[vertices, np.ones(len(vertices))] @ world.T
    faces = np.asarray(faces, dtype='i8')
    if np.linalg.det(world[:3, :3]) < 0:  # mirrored (left-side) instance: keep the faces outward
        faces = faces[:, [0, 2, 1]]
    return xyz[:, :3], faces


def renal_posterior_wall_ql(_src=None):
    """Add both quadratus lumborum muscles (owner, 2026-12-06). BodyParts3D 4.3 has no quadratus lumborum, so
    they come from Z-Anatomy's MuscularSystem100.fbx. Set ZA_FBX to a folder holding that file and
    SkeletalSystem100.fbx from Resources/Models/FBX at Z-Anatomy commit 6c7f9016 (both pinned by SHA-256). They
    are placed in the model's frame by matching the structures they attach to or lie beside (twelfth ribs, hip
    bones, L1, psoas major, iliacus) in both sources. Every existing structure keeps its id and geometry."""
    folder = Path(os.environ['ZA_FBX'])
    for name, sha in ZA_FBX_SHA256.items():
        if hashlib.sha256((folder / name).read_bytes()).hexdigest() != sha:
            raise SystemExit(f'{name}: SHA-256 mismatch')
    muscles, bones = folder / 'MuscularSystem100.fbx', folder / 'SkeletalSystem100.fbx'
    added = {'right-quadratus-lumborum-muscle', 'left-quadratus-lumborum-muscle'}
    parts = [p for p in existing('renal-posterior-wall') if p[0] not in added]
    current = {name: xyz for name, xyz, *_ in parts}
    rows, targets = [], []
    for name, source, za in (
            ('right-psoas-major', muscles, 'Psoas major.r'), ('left-psoas-major', muscles, 'Psoas major.l'),
            ('right-iliacus', muscles, 'Iliacus muscle.r'), ('left-iliacus', muscles, 'Iliacus muscle.l'),
            ('right-twelfth-rib', bones, 'Twelfth rib.r'), ('left-twelfth-rib', bones, 'Twelfth rib.l'),
            ('right-hip-bone', bones, 'Hip bone.r'), ('left-hip-bone', bones, 'Hip bone.l'),
            ('l1-vertebra', bones, 'Vertebra L1')):
        raw, _ = za_mesh(source, za)
        for a, b in ((raw.min(0), current[name].min(0)), (raw.max(0), current[name].max(0))):
            for axis in range(3):
                row = [0, 0, 0, 0]
                row[0], row[axis + 1] = a[axis], 1
                rows.append(row)
                targets.append(b[axis])
    solution, *_ = np.linalg.lstsq(np.asarray(rows), np.asarray(targets), rcond=None)
    residual = np.abs(np.asarray(rows) @ solution - targets).max()
    print(f'  frame: scale {solution[0]:.6f}, max bbox residual {residual:.4f} model units')
    for name, za in (('right-quadratus-lumborum-muscle', 'Quadratus lumborum muscle.r'),
                     ('left-quadratus-lumborum-muscle', 'Quadratus lumborum muscle.l')):
        xyz, faces = za_mesh(muscles, za)
        parts.append((name, xyz * solution[0] + solution[1:], faces, MUSCLE_2))
    labels = json.loads((OUT / 'structures.json').read_text())['renal-posterior-wall']
    labels.update({'right-quadratus-lumborum-muscle': 'Right quadratus lumborum',
                   'left-quadratus-lumborum-muscle': 'Left quadratus lumborum'})
    write('renal-posterior-wall', parts, ZA_CREDIT, labels)


def sphere(centre, radius, rings=18, sides=28):
    """UV sphere; radius may be a 3-vector for an ellipsoid."""
    verts = [np.asarray(centre, dtype='f8') + np.asarray(radius) * [math.sin(t) * math.cos(p), math.cos(t), math.sin(t) * math.sin(p)]
             for t in np.linspace(0, math.pi, rings + 1) for p in np.linspace(0, 2 * math.pi, sides, endpoint=False)]
    faces = []
    for i in range(rings):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            faces += [(a, b, a + sides), (b, b + sides, a + sides)]
    return weld(np.asarray(verts), np.asarray(faces))


def renal_nephron(_src=None):
    """Nephron schematic with the afferent and efferent arterioles and the juxtaglomerular apparatus
    (owner, 2026-12-05): the distal tubule returns to its own renal corpuscle and touches the vascular
    pole between the two arterioles, where the macula densa, juxtaglomerular (granular) cells and
    extraglomerular mesangial cells form the JGA. Proportions are illustrative."""
    C, R = np.array([-0.95, 0.55, 0.0]), 0.36           # renal corpuscle
    pole = C + [0, R, 0]                                # vascular pole (top)
    urinary = C + [0, -R, 0]                            # urinary pole (bottom), opposite the vascular pole
    parts = []

    # Capillary tuft: loops leave the afferent end, fill the capsule and return to the efferent start.
    aff_in, eff_out = pole + [-.07, -.04, 0], pole + [.07, -.04, 0]
    rng = np.random.default_rng(7)
    loops = []
    for k in range(9):
        y = .45 - 1.35 * (k + .5) / 9                    # spread through the capsule, clear of the vascular pole
        a = k * 2.39996
        d = np.array([math.cos(a) * math.sqrt(1 - y * y), y, math.sin(a) * math.sqrt(1 - y * y)])
        mid = C + d * R * .6
        side = np.cross(d, [0, 1., 0]) if abs(d[1]) < .9 else np.cross(d, [1., 0, 0])
        side = side / np.linalg.norm(side) * R * .2
        path = catmull([aff_in, C + (mid - C) * .4 + side + rng.normal(0, .02, 3), mid + side * .7,
                        mid - side * .7, C + (mid - C) * .4 - side + rng.normal(0, .02, 3), eff_out], 10)
        loops.append(tube(path, .032, 10))
    parts.append(('glomerular-capillaries', *merge(*loops), (.75, .16, .18)))

    # Bowman's capsule: a shell open toward the viewer, with gaps at both poles.
    xyz, faces = sphere(C, R, 22, 36)
    xyz, faces = cut(xyz, faces, 2, .1, False)
    parts.append(('glomerular-capsule', xyz, faces, (.87, .82, .75)))

    # Arterioles in the plane of the corpuscle: afferent from upper left (wider), efferent to upper right.
    aff = catmull([C + [-.95, .95, 0], C + [-.55, .72, 0], pole + [-.16, .12, 0], aff_in], 14)
    eff = catmull([eff_out, pole + [.16, .12, 0], C + [.5, .78, 0], C + [.95, 1.0, -.05]], 14)
    parts.append(('afferent-arteriole', *tube(aff, .07, 14), (.86, .12, .18)))
    parts.append(('efferent-arteriole', *tube(eff, .052, 14), (.62, .14, .24)))
    # Juxtaglomerular (granular) cells: a cuff in the afferent wall at the vascular pole.
    jg = catmull([C + [-.55, .72, 0], pole + [-.16, .12, 0], aff_in], 10)[2:-3]
    parts.append(('juxtaglomerular-cells', *tube(jg, .092, 16), (1.0, .44, .63)))
    # Extraglomerular mesangial cells fill the angle between the arterioles.
    parts.append(('extraglomerular-mesangial-cells', *sphere(pole + [0, .03, 0], [.06, .035, .065], 10, 16), (.75, .78, .84)))

    # Tubule segments in order (owner, 2026-12-05): proximal convoluted tubule, thick descending limb
    # (proximal straight tubule), thin descending limb, thin ascending limb, thick ascending limb (ending at
    # the macula densa), distal convoluted tubule, collecting (connecting) tubule, cortical collecting duct,
    # then the medullary collecting duct. Cortex lies above y = cm, medulla below.
    cm, bottom, x0, right = -.62, -2.15, C[0] + 1.06, C[0] + 1.35
    pct = catmull([urinary, urinary + [.08, -.18, .04], C + [.28, -.62, -.1], C + [.12, -.82, .08], C + [.42, -.9, -.06],
                   C + [.62, -.68, .1], C + [.55, -.45, -.05], C + [.8, -.38, .06], C + [.98, -.55, 0], [x0, C[1] - .78, 0]], 12)
    pst = catmull([pct[-1], [x0, C[1] - .95, 0], [x0, cm - .05, 0]], 12)
    tdl = catmull([pst[-1], [x0 + .005, cm - .45, 0], [x0 + .01, bottom + .25, 0], [x0 + .11, bottom, 0]], 14)
    tal_thin = catmull([tdl[-1], [right, bottom + .25, 0], [right + .005, cm - .42, 0]], 12)
    md_y, md_r = .11, .075
    md = np.array([pole + [0, md_y, zz] for zz in np.linspace(-.17, .17, 12)])
    # The thick ascending limb climbs to its own corpuscle and passes THROUGH the angle between the afferent and
    # efferent arterioles, perpendicular to their plane: it comes from behind and ends at the macula densa,
    # which sits in the angle touching both arterioles above the extraglomerular mesangial cells.
    tal = catmull([tal_thin[-1], [right + .01, cm + .15, 0], [right + .12, C[1] - .15, .02], [right - .02, C[1] + .3, -.15],
                   pole + [.6, .35, -.38], pole + [.12, .2, -.38], pole + [0, md_y, -.3], md[0]], 12)
    parts.append(('proximal-tubule', *tube(pct, .075, 14), (.85, .54, .35)))
    parts.append(('thick-descending-limb', *tube(pst, .075, 14), (.94, .69, .44)))
    parts.append(('descending-limb', *tube(tdl, .042, 12), (.35, .65, .56)))
    parts.append(('thin-ascending-limb', *tube(tal_thin, .042, 12), (.6, .82, .76)))
    parts.append(('ascending-limb', *tube(tal, .066, 14), (.25, .5, .62)))
    parts.append(('macula-densa', *tube(md, md_r, 16), (.21, .78, .91)))
    # Distal convoluted tubule: leaves the vascular pole in front and coils tightly in the cortex above the
    # corpuscle, kept in front of the efferent arteriole.
    dct = catmull([md[-1], pole + [0, md_y + .02, .3], pole + [-.1, .38, .36], pole + [.05, .62, .3], pole + [.28, .5, .26],
                   pole + [.3, .26, .3], pole + [.5, .3, .26], pole + [.55, .58, .22], pole + [.72, .72, .26],
                   pole + [.9, .55, .24], pole + [.82, .32, .26], pole + [1.02, .26, .2], pole + [1.15, .48, .2],
                   pole + [1.3, .66, .16]], 12)
    parts.append(('distal-tubule', *tube(dct, .066, 14), (.56, .45, .72)))
    cd_top = C + [2.35, 1.05, 0]
    cnt = catmull([dct[-1], pole + [1.5, .74, .1], pole + [1.8, .6, .04], cd_top], 12)
    parts.append(('connecting-tubule', *tube(cnt, .07, 14), (.78, .49, .73)))
    ccd = catmull([cd_top, C + [2.45, .7, 0], C + [2.5, 0, 0], [C[0] + 2.51, cm, 0]], 14)
    mcd = catmull([ccd[-1], [C[0] + 2.52, (cm + bottom) / 2, 0], [C[0] + 2.53, bottom - .1, 0]], 14)
    parts.append(('collecting-duct', *tube(ccd, .085, 14), (.85, .71, .29)))
    parts.append(('medullary-collecting-duct', *tube(mcd, .1, 14), (.72, .57, .18)))

    labels = {'glomerular-capillaries': 'Glomerular capillaries', 'glomerular-capsule': 'Glomerular (Bowman’s) capsule',
              'afferent-arteriole': 'Afferent arteriole', 'efferent-arteriole': 'Efferent arteriole',
              'juxtaglomerular-cells': 'Juxtaglomerular (granular) cells', 'macula-densa': 'Macula densa',
              'extraglomerular-mesangial-cells': 'Extraglomerular mesangial cells',
              'proximal-tubule': 'Proximal convoluted tubule',
              'thick-descending-limb': 'Thick descending limb (proximal straight tubule)',
              'descending-limb': 'Thin descending limb of the loop of Henle',
              'thin-ascending-limb': 'Thin ascending limb of the loop of Henle',
              'ascending-limb': 'Thick ascending limb of the loop of Henle', 'distal-tubule': 'Distal convoluted tubule',
              'connecting-tubule': 'Collecting (connecting) tubule', 'collecting-duct': 'Cortical collecting duct',
              'medullary-collecting-duct': 'Medullary collecting duct'}
    write('renal-nephron', fit(parts), SCHEMATIC_CREDIT, labels, dict(yaw=0, pitch=0))


PAYOMAN_KIDNEY_SHA256 = 'f9af7f50a5cd8412c80dd574b7af143f3d593002dd3b020aa01f8c0027abd3e1'


def loop_subdivide(xyz, faces, label):
    """One Loop subdivision. Edges shared by two labels stay a crisp, smooth curve."""
    edges = np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1)
    pairs, inverse, count = np.unique(edges, axis=0, return_inverse=True, return_counts=True)
    inverse, tags = inverse.ravel(), np.tile(label, 3)
    low, high = np.full(len(pairs), 1 << 30), np.full(len(pairs), -1)
    np.minimum.at(low, inverse, tags)
    np.maximum.at(high, inverse, tags)
    crease = (low != high) | (count != 2)
    opposite = np.zeros((len(pairs), 3))
    np.add.at(opposite, inverse, xyz[np.r_[faces[:, 2], faces[:, 0], faces[:, 1]]])
    ends = xyz[pairs].sum(axis=1)
    middle = np.where(crease[:, None], ends * .5, ends * .375 + opposite * .125)

    def neighbours(rows):
        n, total = np.zeros(len(xyz)), np.zeros((len(xyz), 3))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(n, rows[:, a], 1)
            np.add.at(total, rows[:, a], xyz[rows[:, b]])
        return n, total
    n, total = neighbours(pairs)
    beta = np.where(n <= 3, 3 / 16, 3 / (8 * np.maximum(n, 1)))[:, None]
    moved = xyz * (1 - n[:, None] * beta) + total * beta
    n, total = neighbours(pairs[crease])
    moved[n == 2] = .75 * xyz[n == 2] + total[n == 2] / 8
    fixed = (n > 0) & (n != 2)
    moved[fixed] = xyz[fixed]
    ab, bc, ca = np.split(len(xyz) + inverse, 3)
    a, b, c = faces.T
    faces = np.concatenate([np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]])
    return np.concatenate([moved, middle]), faces, np.tile(label, 4)


def split(xyz, faces, side):
    """Cut every triangle that crosses side == 0, so a part ends on a clean line."""
    above = side > 0
    corners = above[faces]
    mixed = corners.any(axis=1) & ~corners.all(axis=1)
    cut_faces, tags = faces[mixed], corners[mixed]
    lone = np.where(tags.sum(axis=1) == 1, tags.argmax(axis=1), (~tags).argmax(axis=1))
    row = np.arange(len(cut_faces))
    a, b, c = (cut_faces[row, (lone + i) % 3] for i in range(3))
    pairs, inverse = np.unique(np.sort(np.c_[np.r_[a, a], np.r_[b, c]], axis=1), axis=0, return_inverse=True)
    w = np.clip(side[pairs[:, 0]] / (side[pairs[:, 0]] - side[pairs[:, 1]]), .02, .98)[:, None]
    p, q = np.split(len(xyz) + inverse.ravel(), 2)
    return (np.concatenate([xyz, xyz[pairs[:, 0]] * (1 - w) + xyz[pairs[:, 1]] * w]),
            np.concatenate([faces[~mixed], np.c_[a, p, q], np.c_[p, b, c], np.c_[p, c, q]]))


def polygon_side(xy, polygon):
    """Distance to a closed polygon, positive inside."""
    polygon, best, inside = np.asarray(polygon, dtype='f8'), np.full(len(xy), np.inf), np.zeros(len(xy), dtype=bool)
    for a, b in zip(polygon, np.roll(polygon, -1, axis=0)):
        e = b - a
        t = np.clip((xy - a) @ e / (e @ e), 0, 1)[:, None]
        best = np.minimum(best, np.linalg.norm(xy - a - t * e, axis=1))
        crosses = (a[1] > xy[:, 1]) != (b[1] > xy[:, 1])
        with np.errstate(divide='ignore', invalid='ignore'):
            inside ^= crosses & (xy[:, 0] < e[0] * (xy[:, 1] - a[1]) / e[1] + a[0])
    return np.where(inside, best, -best)


def pieces(faces, count):
    """Connected piece number of every triangle."""
    p = np.arange(count)
    while True:
        old = p.copy()
        for a, b in ((0, 1), (1, 2)):
            low = np.minimum(p[faces[:, a]], p[faces[:, b]])
            np.minimum.at(p, faces[:, a], low)
            np.minimum.at(p, faces[:, b], low)
        p = p[p]
        if (p == old).all():
            return p[faces[:, 0]]


def renal_kidney_section(_src=None):
    """Kidney section (jude, 2026-12-31): payoman's "Kidney", CC BY 4.0. Set KIDNEY_GLB to that file (pinned by SHA-256).
    The artist's shapes are kept. The coarse outer shell is smoothed, and the collecting system and inner wall are
    divided into the structures taught in REN 123."""
    path = Path(os.environ['KIDNEY_GLB'])
    if hashlib.sha256(path.read_bytes()).hexdigest() != PAYOMAN_KIDNEY_SHA256:
        raise SystemExit(f'{path.name}: SHA-256 mismatch')
    doc, binary = unpack(path.read_bytes())
    source = {}

    def walk(index, matrix):
        node = doc['nodes'][index]
        local = np.eye(4)
        if 'matrix' in node:
            local = np.array(node['matrix']).reshape(4, 4).T
        else:
            x, y, z, w = node.get('rotation', [0, 0, 0, 1])
            local[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                                      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                                      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * node.get('scale', [1, 1, 1])
            local[:3, 3] = node.get('translation', [0, 0, 0])
        matrix = matrix @ local
        if 'mesh' in node:
            for primitive in doc['meshes'][node['mesh']]['primitives']:
                xyz = read_accessor(doc, binary, primitive['attributes']['POSITION']).astype('f8')
                source[doc['materials'][primitive['material']]['name']] = (
                    xyz @ matrix[:3, :3].T + matrix[:3, 3],
                    read_accessor(doc, binary, primitive['indices']).reshape(-1, 3).astype('i8'))
        for child in node.get('children', []):
            walk(child, matrix)
    for root in doc['scenes'][0]['nodes']:
        walk(root, np.eye(4))

    parts = []
    # Outer shell: the capsule outside, the cut cortex around the edge and the wall behind the pyramids.
    shell, rim = source['Rion'], source['kidneyEdge']
    xyz, faces = merge(shell, rim)
    label = np.r_[np.zeros(len(shell[1]), dtype=int), np.full(len(rim[1]), 2)]
    # Not weld(): the labels must lose the same collapsed triangles.
    key = np.round(xyz / (np.ptp(xyz, axis=0).max() * 2e-4))
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    xyz, faces = xyz[first], inverse.ravel()[faces]
    keep = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    faces, label = faces[keep], label[keep]
    walls = faces[label == 0]
    piece = pieces(walls, len(xyz))
    size = {p: np.ptp(xyz[walls[piece == p]].reshape(-1, 3), axis=0).prod() for p in np.unique(piece)}
    label[label == 0] = np.where(piece == max(size, key=size.get), 0, 1)
    for _ in range(2):
        xyz, faces, label = loop_subdivide(xyz, faces, label)

    # Pyramids, numbered from the upper pole round to the lower pole.
    p_xyz, p_faces = weld(*source['PiramideRenal'], 1e-4)
    piece = pieces(p_faces, len(p_xyz))
    centre = np.array([20., -30.])
    order = sorted(np.unique(piece), key=lambda p: (math.atan2(*(p_xyz[p_faces[piece == p]].mean(axis=(0, 1))[:2] - centre)[::-1]) - .3) % (2 * math.pi))
    c_xyz, c_faces = weld(*source['tronco'], 1e-4)
    # Each pyramid's papilla is its point nearest the collecting system.
    tips = []
    for p in order:
        points = p_xyz[np.unique(p_faces[piece == p])]
        gap = np.linalg.norm(points[:, None] - c_xyz[None, ::3], axis=2).min(axis=1)
        tips.append(points[gap.argsort()[:12]].mean(axis=0))
    tips = np.array(tips)

    # The wall is seen between the pyramids (renal columns) and behind the collecting system (renal sinus).
    sinus = np.concatenate([tips[:, :2], [[45, -100], [45, -20], [40, 10]]])
    w_xyz, w_faces = split(xyz, faces[label == 1], polygon_side(xyz[:, :2], sinus))
    inside = polygon_side(w_xyz[w_faces].mean(axis=1)[:, :2], sinus) > 0
    parts.append(('fibrous-capsule', *weld(xyz, faces[label == 0]), KIDNEY))
    parts.append(('renal-cortex', *weld(xyz, faces[label == 2]), KIDNEY))
    parts.append(('medullary-background', *weld(w_xyz, w_faces[~inside]), KIDNEY))
    parts.append(('renal-sinus', *weld(w_xyz, w_faces[inside]), KIDNEY))
    for i, p in enumerate(order, 1):
        parts.append((f'medullary-pyramid-{i}', *weld(p_xyz, p_faces[piece == p]), DEEP_RED))

    pelvis = [(10, 1), (17, 6), (30, 10), (50, -9), (56, -20), (52, -33), (41, -38), (18, -34), (22, -20)]
    reach = 14
    near = lambda points: np.linalg.norm(points[:, None] - tips[None], axis=2)
    c_xyz, c_faces = split(c_xyz, c_faces, polygon_side(c_xyz[:, :2], pelvis))
    c_xyz, c_faces = split(c_xyz, c_faces, reach - near(c_xyz).min(axis=1))
    middle = c_xyz[c_faces].mean(axis=1)
    distance = near(middle)
    names = np.where(middle[:, 1] > -32, 'upper-major-calyx', 'lower-major-calyx').astype('<U24')
    names[(middle[:, 0] > 48) & (middle[:, 1] < 0) & (middle[:, 1] > -60)] = 'ureter'
    names[polygon_side(middle[:, :2], pelvis) > 0] = 'renal-pelvis'
    minor = distance.min(axis=1) < reach
    names[minor] = np.char.add('minor-calyx-', (distance.argmin(axis=1) + 1).astype(str))[minor]
    collecting = ['renal-pelvis', 'ureter', 'upper-major-calyx', 'lower-major-calyx'] + [f'minor-calyx-{i}' for i in range(1, 13)]
    for name in collecting:
        parts.append((name, *weld(c_xyz, c_faces[names == name]), URETER))
    parts.append(('renal-artery', *simplify(*weld(*source['arterias'], 1e-4), 14000), RED))
    parts.append(('renal-vein', *simplify(*weld(*source['venas'], 1e-4), 14000), BLUE))
    labels = {name: name.replace('-', ' ').capitalize() for name, *_ in parts}
    labels['medullary-background'] = 'Renal columns'
    write('renal-kidney-section', fit(parts, 2.75), 'Kidney by payoman (sketchfab.com/payoman), CC BY 4.0, adapted', labels)


BUILDERS = {'mediastinum': mediastinum, 'renal-vessels': renal_vessels, 'renal-relations': renal_relations,
            'intercostal-space': intercostal_space, 'nose': nose,
            'renal-posterior-wall-pelvis': renal_posterior_wall_pelvis, 'renal-nephron': renal_nephron,
            'renal-posterior-wall-ql': renal_posterior_wall_ql, 'renal-kidney-section': renal_kidney_section}

if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    source = Source(sys.argv[1])
    for key in sys.argv[2:] or BUILDERS:
        BUILDERS[key](source)
