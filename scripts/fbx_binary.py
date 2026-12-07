"""Minimal reader for binary FBX 7.x files: nodes, properties and (zlib) arrays. Used to take single meshes
from the Z-Anatomy exports (scripts/build-lecture-models.py)."""
import struct, zlib
def parse(path):
    data=open(path,'rb').read()
    ver=struct.unpack_from('<I',data,23)[0]
    big=ver>=7500
    def read_node(off):
        if big:
            end,nprops,plen=struct.unpack_from('<QQQ',data,off);off+=24
        else:
            end,nprops,plen=struct.unpack_from('<III',data,off);off+=12
        nlen=data[off];off+=1
        if end==0:return None,off
        name=data[off:off+nlen].decode('latin1');off+=nlen
        props=[]
        for _ in range(nprops):
            t=chr(data[off]);off+=1
            if t=='Y':props.append(struct.unpack_from('<h',data,off)[0]);off+=2
            elif t=='C':props.append(data[off]);off+=1
            elif t=='I':props.append(struct.unpack_from('<i',data,off)[0]);off+=4
            elif t=='F':props.append(struct.unpack_from('<f',data,off)[0]);off+=4
            elif t=='D':props.append(struct.unpack_from('<d',data,off)[0]);off+=8
            elif t=='L':props.append(struct.unpack_from('<q',data,off)[0]);off+=8
            elif t in 'fdlib':
                n,enc,cl=struct.unpack_from('<III',data,off);off+=12
                raw=data[off:off+cl];off+=cl
                if enc==1:raw=zlib.decompress(raw)
                fmt={'f':'f','d':'d','l':'q','i':'i','b':'b'}[t]
                props.append(('arr',fmt,raw,n))
            elif t in 'SR':
                n=struct.unpack_from('<I',data,off)[0];off+=4
                props.append(data[off:off+n]);off+=n
            else:raise ValueError(t)
        children=[]
        while off<end:
            c,off2=read_node(off)
            if c is None:off=off2;break
            children.append(c);off=off2
        return (name,props,children),end
    nodes=[];off=27
    while off<len(data)-160:
        n,off2=read_node(off)
        if n is None:break
        nodes.append(n);off=off2
    return nodes
def arr(p):
    import numpy as np
    _,fmt,raw,n=p
    return np.frombuffer(raw,dtype={'f':'<f4','d':'<f8','q':'<i8','i':'<i4','b':'i1'}[fmt])
