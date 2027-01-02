"""Build the right limb teaching models from the same verified 4.3 mirror as GIT."""
from pathlib import Path
import runpy
import sys

builder = runpy.run_path(str(Path(__file__).with_name('build-lecture-models.py')))
source = builder['Source'](sys.argv[1])
scenes = {
    'msk-wrist': ['3383 6475','3374 6467','3390 6481','3382 6474','3388 6480','3389 1245','3361 6455','3367 6461','3350 6444','3352 6446','3354','3356 6450','3358 6452'],
    'msk-forearm': ['3349 6443','3391 6482','1496','1489','1490','1472 1517','1505'],
    'msk-hip': ['3152','3365 6459','1418','1419','1420','1428','1422'],
    'msk-thigh': ['3152','3365 6459','3381 6473','1433','1442','1443','1434','1421','1402'],
    'msk-leg': ['3387 6479','3366 6460','3385 6477','3360 6454','1437','1439','1440','1409','1410','1411'],
    'msk-foot': ['3385 6477','3360 6454','3308 6410','3364','3377','3370','3373','3351 6445','3353 6447','3355 6449','3357','3359 6453'],
    'msk-shoulder': ['3384','3362','3368 6462','1506','1500','1504','1508'],
    'msk-elbow': ['3368 6462','3349 6443','3391 6482','1486'],
    'msk-knee': ['3365 6459','3387 6479','3366 6460','3381 6473','1430','1442','1443','1433'],
}
for key, groups in scenes.items():
    parts, labels = [], {}
    for i, group in enumerate(groups):
        ids = ['FJ'+num for num in group.split()]
        label = source.files[ids[0]].stem.split('_')[-1]
        name = label.lower().replace(' ', '-')
        bones = {'msk-knee':4, 'msk-leg':4, 'msk-hip':2, 'msk-forearm':2}.get(key, 3)
        if key in ('msk-wrist','msk-foot'):
            # Separate the proximal and distal rows from the metacarpals or metatarsals.
            cuts = (4,8) if key=='msk-wrist' else (2,7)
            colour = [(0.86,0.68,0.43),(0.39,0.69,0.74),builder['BONE']][sum(i>=n for n in cuts)]
        else:
            colour = builder['BONE'] if i < bones else builder[['MUSCLE','MUSCLE_3','STOMACH'][i%3]]
        parts.append((name, *source.part(ids, 7000), colour))
        labels[name] = label
    builder['write'](key, builder['fit'](parts), builder['BP3D_CREDIT'], labels)
