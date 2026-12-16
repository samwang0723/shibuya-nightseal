"""blender -b -Y input.blend -P tools/close-cast.py -- ronin|rainbound|oda-prop
Export the supplied assets as Nightseal surfaces. Run once per source from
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
    master = {'ronin':'chapter01','rainbound':'chapter02','oda-prop':'chapter03'}[name]
    levels = [(master,4096),('',1024)]
    if name!='oda-prop':
        levels.append(('mobile',2048))
    for folder,size in levels:
        cmd = ['magick','-']
        if size<4096:
            cmd += ['-resize',str(size)+'x'+str(size)]
        quality = (93 if size==4096 else 91) if name!='oda-prop' else 90
        subprocess.run(cmd+['-strip','-quality',str(quality),'docs/art/'+(folder+'/' if folder else '')+name+'.webp'],
                       input=source.packed_file.data,check=True)
    dec=obj.modifiers.new('Portrait','DECIMATE')
    dec.decimate_type='COLLAPSE'
    # Preserve small silhouettes and the eyes in the supplied Silent Wanderer.
    if name=='ronin':
        group=obj.vertex_groups.new(name='Portrait priority')
        for strength,select in [
            (.24,lambda p:p.z>.30),
            (.74,lambda p:p.z>.40 and p.y<-.04),
            (1.,lambda p:.58<p.z<.69 and p.y<-.13 and abs(p.x)<.113)
        ]:
            group.add([p.index for p in obj.data.vertices if select(p.co)],strength,'REPLACE')
        dec.vertex_group=group.name
        dec.vertex_group_factor=.003
        dec.invert_vertex_group=True
    dec.ratio={'ronin':115000,'rainbound':60500,'oda-prop':12000}[name]/len(obj.data.polygons)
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
    if name=='rainbound':
        # The eye line is 10.6 cm above the neck pivot on Oda's rig.
        points=np.stack((.423*x,.482+.46*z,.012-.445*y),axis=1)
    elif name=='ronin':
        # Change Z-up to Y-up. Align to the existing head and clavicles.
        points=np.stack((.462*x-.005,1.302+.462*z,-.462*y-.011),axis=1)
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
    groups=np.array_split(order,2 if name!='oda-prop' else 1)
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
    assert name in ('ronin','rainbound','oda-prop')
    pack(name,extract(name))
