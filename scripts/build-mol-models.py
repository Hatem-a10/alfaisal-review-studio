"""Generate compact element layers from PubChem 3D SDF coordinates in the supplied directory."""
from pathlib import Path
import sys
import runpy
import numpy as np

b = runpy.run_path(str(Path(__file__).with_name('build-lecture-models.py')))
elements = {
    'H': ('Hydrogen', .17, (.91,.93,.96)), 'C': ('Carbon', .31, (.28,.34,.4)),
    'N': ('Nitrogen', .29, (.20,.40,.92)), 'O': ('Oxygen', .28, (.87,.17,.21)),
    'S': ('Sulfur', .35, (.91,.78,.13)), 'P': ('Phosphorus', .34, (.97,.49,.12))
}
for file in sorted(Path(sys.argv[1]).glob('*.sdf')):
    rows=file.read_text().splitlines()
    cid=rows[0].strip()
    assert cid.isdigit() and '3D' in rows[1] and 'V2000' in rows[3]
    n,m=map(int,rows[3].split()[:2])
    pos=np.array([list(map(float,line.split()[:3])) for line in rows[4:n+4]])
    atoms=[line.split()[3] for line in rows[4:n+4]]
    parts=[]
    for symbol in sorted(set(atoms)):
        name,radius,c=elements[symbol]
        geo=[b['sphere'](point, radius, 10, 15) for point,a in zip(pos,atoms) if a==symbol]
        parts.append((name.lower(),*b['merge'](*geo),c))
    sticks=[]
    for bond in rows[n+4:n+4+m]:
        a,d,order=map(int,bond.split()[:3])
        x,y=pos[a-1],pos[d-1]
        axis=y-x
        normal=np.cross(axis,np.eye(3)[np.argmin(np.abs(axis))])
        step=.155*normal/np.linalg.norm(normal)
        for i in range(order):
            delta=step*(i-(order-1)/2)
            sticks.append(b['tube']([x+delta,y+delta],.057 if order>1 else .076,9))
    parts.append(('bonds',*b['merge'](*sticks),(.55,.59,.64)))
    b['write']('mol125-'+cid,b['fit'](parts),'NIH PubChem 3D conformer, CID '+cid,{p[0]:p[0].capitalize() for p in parts})
