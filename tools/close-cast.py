"""blender -b -Y input.blend -P tools/close-cast.py -- ronin|oda-prop
Export the two supplied assets as Nightseal surfaces. Run once per source from
the project root, with ImageMagick and Blender 4.3.2. No change to the .blend.
"""
from pathlib import Path
import struct
import subprocess
import sys
import numpy as np

def extract(name):
    import bpy
    obj, = [o for o in bpy.context.scene.objects if o.type=='MESH']
    source = obj.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].links[0].from_node.image
    assert source.packed_file and tuple(source.size)==(4096,4096)
    master = 'chapter01' if name=='ronin' else 'chapter03'
    levels = [(master,4096),('',1024)]
    if name=='ronin':
        levels.append(('mobile',2048))
    for folder,size in levels:
        cmd = ['magick','-']
        if size<4096:
            cmd += ['-resize',str(size)+'x'+str(size)]
        quality = (93 if size==4096 else 91) if name=='ronin' else 90
        subprocess.run(cmd+['-strip','-quality',str(quality),'docs/art/'+(folder+'/' if folder else '')+name+'.webp'],
                       input=source.packed_file.data,check=True)
    dec=obj.modifiers.new('Portrait','DECIMATE')
    dec.decimate_type='COLLAPSE'
    dec.ratio=(60500 if name=='ronin' else 12000)/len(obj.data.polygons)
    dec.use_collapse_triangulate=True
    dep=bpy.context.evaluated_depsgraph_get()
    m=obj.evaluated_get(dep).data
    v=np.empty((len(m.vertices),3),'f')
    m.vertices.foreach_get('co',v.ravel())
    uv=np.empty((len(m.loops),2),'f')
    m.uv_layers.active.data.foreach_get('uv',uv.ravel())
    ix=np.empty(len(m.loops),'i')
    m.loops.foreach_get('vertex_index',ix)
    return dict(v=v,uv=uv,ix=ix)

def pack(name,model):
    v,uv,ix=(model[key] for key in ['v','uv','ix'])
    x,y,z=v.T
    if name=='ronin':
        # Change Z-up to Y-up. Align to the existing head and clavicles.
        points=np.stack((.367*x-.008,1.395+.365*z,-.365*y+.009),axis=1)
    else:
        # Local coordinates of the original paired animation, independent of uniform scale.
        points=np.stack((-.115*y,.011+.115*z,.143-.115*x),axis=1)
    assert len(v)<=65535 and np.isfinite(points).all() and np.isfinite(uv).all()
    uv[:,1]=1-uv[:,1]
    tri=ix.reshape(-1,3)
    records=np.column_stack((ix,np.rint(np.clip(uv,0,1)*65535))).astype('<u2')
    # Split only the chart indices. The face and neck still share all
    # deformations and area-weighted normals across the source UV islands.
    order=np.argsort(z[tri].mean(1),kind='stable')
    groups=np.array_split(order,2 if name=='ronin' else 1)
    with Path('docs',name+'.bin').open('wb') as stream:
        stream.write(struct.pack('<II',len(points),len(groups)))
        stream.write(points.astype('<f4').tobytes())
        for group in groups:
            corners=records.reshape(-1,3,3)[group].reshape(-1,3)
            table,refs=np.unique(corners,axis=0,return_inverse=True)
            assert len(table)<=65535
            stream.write(struct.pack('<III',0,len(table),len(corners)))
            stream.write(table.tobytes())
            stream.write(refs.astype('<u2').tobytes())
            stream.write(bytes(-stream.tell()%4))
            print(name,len(table),'UVs',len(group),'triangles')

if __name__=='__main__':
    name,=sys.argv[sys.argv.index('--')+1:]
    assert name in ('ronin','oda-prop')
    pack(name,extract(name))
