"""Build the right limb teaching models from the same verified 4.3 mirror as GIT."""
from pathlib import Path
import runpy
import sys

builder = runpy.run_path(str(Path(__file__).with_name('build-lecture-models.py')))
source = builder['Source'](sys.argv[1])
scenes = {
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
        colour = builder['BONE'] if i < (4 if key=='msk-knee' else 3) else builder[['MUSCLE','MUSCLE_3','STOMACH'][i%3]]
        parts.append((name, *source.part(ids, 7000), colour))
        labels[name] = label
    builder['write'](key, builder['fit'](parts), builder['BP3D_CREDIT'], labels)
