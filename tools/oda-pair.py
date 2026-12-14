"""Build Oda's joined pose from production/concepts/oda-hands.png.
Run from root with numpy, scipy and VTK 9.3. Distances below are in mm.
No pixels from the study are baked into the game. UVs sample the existing
officer complexion in cast.webp, authored in tools/cast-skin.cpp.
"""
from pathlib import Path
import struct
import numpy as np
from scipy.ndimage import map_coordinates
from vtkmodules.util.numpy_support import numpy_to_vtk, vtk_to_numpy
from vtkmodules.vtkCommonDataModel import vtkImageData
from vtkmodules.vtkFiltersCore import vtkFlyingEdges3D, vtkQuadricDecimation, vtkWindowedSincPolyDataFilter

origin=np.array([-90,-115,-50])
shape=(180,184,233)
def blend(a,b,k):
    return np.minimum(a,b)-np.maximum(k-abs(a-b),0)**2/(4*k)

def add(field,a,b,k=4,scale=(1,1,1)):
    # Sweep a tapered cross-section along a metacarpal or phalanx.
    p,q=np.array(a[:3]),np.array(b[:3])
    r,s=a[3],b[3]
    reach=max(r,s)*np.array(scale)+k+2
    lo=np.maximum(0,np.floor(np.minimum(p,q)-origin-reach).astype(int))
    hi=np.minimum(shape,np.ceil(np.maximum(p,q)-origin+reach).astype(int))
    cut=tuple(slice(l,h) for l,h in zip(lo,hi))
    coords=np.ogrid[cut]
    delta=(q-p)/scale
    v=[(coords[i]+origin[i]-p[i])/scale[i] for i in range(3)]
    t=np.clip(sum(x*d for x,d in zip(v,delta))/max(1,delta@delta),0,1)
    dist=np.sqrt(sum((x-t*d)**2 for x,d in zip(v,delta)))-r-t*(s-r)
    field[cut]=blend(field[cut],dist,k)

def stroke(field,path,k=4,scale=(1,1,1)):
    for a,b in zip(path,path[1:]):add(field,a,b,k,scale)

def sculpt(side):
    palm=np.full(shape,50,dtype='f')
    if side<0:
        stroke(palm,[(-41,-5,-17,21),(-34,0,6,20),(-26,3,41,21),(-23,2,63,17)],7,(1,1.48,1.12))
        # The ulnar edge, heel and the four raised ridges of the dorsal plane.
        stroke(palm,[(-30,-15,19,16),(-23,-23,56,14),(-22,-24,74,12)],7)
        stroke(palm,[(-29,14,18,16),(-22,22,57,16),(-23,27,87,12)],7)
        fingers=[
          [(-24,27,80,12),(-24,29,96,11),(-24,28,117,10),(-17,20,132,9),(-8,12,135,8)],
          [(-25,11,77,12),(-26,9,97,11),(-13,6,109,10),(6,5,107,9),(16,6,94,8)],
          [(-24,-7,74,11),(-25,-10,92,10),(-13,-13,104,10),(7,-13,101,9),(16,-11,89,8)],
          [(-23,-23,67,10),(-22,-27,86,9),(-11,-29,96,9),(5,-29,95,8),(14,-26,85,7)],
          [(-22,14,25,15),(-6,21,42,14),(10,24,55,12),(21,20,70,11),(21,18,90,10)]]
        for i,y in enumerate([26,10,-7,-22]):
            stroke(palm,[(-41,y*.65,25,5),(-39,y*.9,48,4),(-31,y,79-3*i,4)],7)
    else:
        stroke(palm,[(43,-47,-15,21),(34,-40,6,20),(27,-32,41,20),(26,-25,78,16)],7,(1,1.43,1.1))
        stroke(palm,[(28,-47,20,15),(21,-50,49,16),(14,-53,75,14)],6)
        stroke(palm,[(32,-27,22,15),(33,-6,60,14),(31,-2,91,12)],7)
        fingers=[
          [(29,-5,81,12),(25,-3,108,11),(6,-4,123,11),(-15,-3,123,10),(-32,1,110,10),(-38,4,97,9)],
          [(26,-23,81,12),(21,-23,104,11),(3,-22,119,11),(-19,-22,117,11),(-35,-19,102,10),(-39,-15,87,9)],
          [(22,-39,79,11),(16,-41,100,11),(-1,-40,111,10),(-20,-39,108,10),(-32,-36,94,10),(-36,-32,78,9)],
          [(15,-52,70,10),(6,-57,90,9),(-10,-56,97,9),(-25,-54,92,9),(-30,-51,78,8),(-31,-47,65,8)],
          [(28,-25,28,16),(32,-5,39,15),(30,14,51,13),(30,24,72,11),(28,23,94,10)]]
        for i,y in enumerate([-4,-22,-40,-54]):
            stroke(palm,[(42,-36+(y+32)*.55,21,5),(40-i*3,y,53,5),(32-i*4,y,84,5)],7)
    for i,path in enumerate(fingers):
        tip=np.full_like(palm,50)
        stroke(tip,path,2.7)
        base=np.clip((90-(np.arange(shape[2])+origin[2]))*.30,1.2,8)
        palm=blend(palm,tip,base[None,None,:] if i<4 else 4).astype('f')
    return palm,fingers

def surface(field):
    image=vtkImageData()
    image.SetOrigin(*origin)
    image.SetDimensions(*shape)
    image.GetPointData().SetScalars(numpy_to_vtk(field.ravel(order='F')))
    extract=vtkFlyingEdges3D()
    extract.SetInputData(image)
    extract.SetValue(0,0)
    extract.ComputeNormalsOff()
    smooth=vtkWindowedSincPolyDataFilter()
    smooth.SetInputConnection(extract.GetOutputPort())
    smooth.SetNumberOfIterations(18)
    smooth.SetPassBand(.09)
    smooth.NormalizeCoordinatesOn()
    smooth.Update()
    reduce=vtkQuadricDecimation()
    reduce.SetInputConnection(smooth.GetOutputPort())
    reduce.SetTargetReduction(1-7600/smooth.GetOutput().GetNumberOfPolys())
    reduce.VolumePreservationOn()
    reduce.Update()
    model=reduce.GetOutput()
    p=vtk_to_numpy(model.GetPoints().GetData()).copy()
    tri=vtk_to_numpy(model.GetPolys().GetConnectivityArray()).reshape(-1,3).copy()
    return p,tri

def unit(v):
    return v/np.maximum(.00001,np.linalg.norm(v,axis=-1,keepdims=True))

def sample(field,p):
    return map_coordinates(field,(p-origin).T,order=1,cval=50)

def shade(p,palm,other,tips,side):
    # Bake ambient occlusion at the folds and between the two hands.
    n=unit(np.stack([sample(palm,p+d)-sample(palm,p-d) for d in np.eye(3)],axis=1))
    light=np.ones(len(p))*1.05
    for d,w in [(3,.24),(8,.23),(17,.18)]:
        q=p+n*d
        light-=w*np.clip(1-np.minimum(sample(palm,q),sample(other,q))/d,0,1)
    x,y,z=p.T
    u=-y if side<0 else -y-29
    v=z+.34*(abs(x)-27)
    # Curl the finger charts back onto the distal segments. The exposed
    # nail beds have a soft crescent, darker cuticle and rounded free edge.
    for i,path in enumerate(tips):
        tip=np.array(path[-1][:3])
        axis=unit(tip-path[-2][:3])
        outside=np.array([-1,0,.12]) if side>0 and i<4 else np.array([1,0,.13])
        if side<0 and i==0:outside=np.array([-.5,.5,1])
        tangent=unit(np.cross(axis,outside))
        normal=np.cross(tangent,axis)
        r=path[-1][3]
        delta=p-tip
        long=delta@axis
        edge=(abs((delta@tangent)/(.71*r))**2.7+abs((long+1)/(.86*r))**2.7)**(1/2.7)
        visible=np.clip(((delta@normal)/r-.46)*4,0,1)
        light+=visible*(.13*np.clip((1-edge)*5,0,1)-.36*np.exp(-((edge-1)*4)**2))
        light+=visible*np.exp(-((edge-.78)*6)**2)*np.clip(long/r,0,1)*.27
        k=np.clip((r+6-np.linalg.norm(delta,axis=1))*.17,0,1)
        u=u*(1-k)+((i-1.5)*18.5+delta@tangent)*k
        v=v*(1-k)+([162,173,163,139,129][i]+long)*k
    uv=np.column_stack([np.clip(2720+7.36*u,2060,3230)/4096,
                         np.clip(1597+5.93*v,1380,2720)/2732])
    return np.column_stack((p*.001,uv,light))

def main():
    hands=[sculpt(s) for s in (-1,1)]
    blocks,indices=[],[]
    for i,(palm,tips) in enumerate(hands):
        p,tri=surface(palm)
        indices.append(tri+sum(map(len,blocks)))
        blocks.append(shade(p,palm,hands[1-i][0],tips,2*i-1))
    data,faces=np.vstack(blocks),np.vstack(indices)
    assert len(data)<65536 and faces.max()<len(data) and np.isfinite(data).all()
    out=Path('docs/oda-pair.bin')
    with out.open('wb') as f:
        f.write(struct.pack('<II',len(data),len(faces)))
        f.write(np.rint(data*[100000,100000,100000,30000,30000,20000]).astype('<i2').tobytes())
        f.write(faces.astype('<u2').tobytes())
    print(out,len(data),'vertices',len(faces),'triangles',out.stat().st_size,'bytes')

if __name__=='__main__':main()
