"""Build closed, jointed hand meshes from the six approved silhouette outlines.
Reads alpha for geometry only. The painted texture is packed by ink.sh.
Run from the root with NumPy, SciPy and ImageMagick.
"""
from pathlib import Path
import struct
import subprocess
import numpy as np
from scipy.ndimage import label, distance_transform_edt, gaussian_filter
from scipy.spatial import Delaunay

# Bind landmarks in the original artists' pixels. Four joints per finger
# (MCP, PIP, DIP, tip). Handedness, finger lengths and thread positions differ.
fingers=[
 [[(436,490),(453,304),(457,180),(470,65)],[(536,483),(539,286),(541,135),(542,15)]],
 [[(402,487),(400,304),(382,150),(377,7)],[(313,503),(306,291),(301,174),(305,46)]],
 [],
 [[(369,485),(322,285),(293,189),(260,115)],[(462,490),(469,304),(508,141),(530,34)],
  [(549,496),(638,333),(695,245),(730,195)],[(618,560),(725,504),(804,448),(852,430)],[(297,718),(162,657),(100,607),(37,547)]],
 [[(430,405),(516,152),(608,83),(703,88)],[(342,410),(374,186),(455,95),(530,54)],
  [(260,449),(244,285),(310,246),(338,225)],[(205,554),(151,470),(185,427),(228,403)],[(485,663),(689,557),(775,482),(816,377)]],
 [[(399,400),(288,188),(208,163),(132,198)],[(512,370),(431,120),(365,54),(276,46)],
  [(595,393),(577,213),(550,173),(497,148)],[(655,420),(674,299),(650,280),(624,269)],[(332,716),(173,646),(108,544),(58,438)]]
]
def step(x):
    u=np.clip(x,0,1)
    return u*u*(3-2*u)
def shape(i,name,out):
    w,h=(911,1727) if not i else (887,1774)
    raw=subprocess.check_output(['magick','art-src/mudra/'+name+'.png','-alpha','extract','-depth','8','gray:-'])
    alpha=np.frombuffer(raw,dtype=np.uint8).reshape(h,w)
    solid=alpha>144
    if name=='cupL':
        # A white matte remnant touches the outer nail in this painting.
        # Trace the V between the digits rather than meshing the remnant.
        yy,xx=np.ogrid[:76,:w]
        boundary=np.interp(yy,[0,40,45,51,55,61,69],[641,610,594,584,579,569,554])
        solid[:76]&=~((xx>550)&(xx<boundary)&(yy<69))
    if i==6:
        # A second binding of the actual painted paper grip. Trim at the
        # thumb contour for the rigid phone, leaving the paper pose intact.
        yy,xx=np.ogrid[:906,:w]
        edge=np.interp(yy,[0,712,764,775,783,800,822,837,857,885,898,905],
                        [350,341,302,267,256,248,246,250,260,278,289,291])
        solid[:906]&=xx>=edge
    regions,_=label(gaussian_filter(solid.astype(float),1.45)>.49)
    mask=regions==np.bincount(regions.ravel())[1:].argmax()+1
    # Keep the six distinct sleeve cross-sections going past the frame edge.
    lo,hi=np.flatnonzero(mask[-6])[[0,-1]]
    mask=np.pad(mask,((1,5),(1,1)))
    mask[-5:-1,lo+1:hi+1]=True
    d=distance_transform_edt(mask)[1:h+1,1:w+1]
    # Dense contour loops and progressively coarser interior samples.
    points=[]
    for gap,a,b in [(8,2.3,5.6),(17,12,30),(25,30,999)]:
        y,x=np.where((d>=a)&(d<b))
        cells=(y//gap)*1024+x//gap
        _,idx=np.unique(cells,return_index=True)
        points.extend(zip(x[idx],y[idx]))
    points.extend((j,h-6) for j in np.linspace(lo+6,hi-6,29,dtype=int))
    pts=np.unique(points,axis=0)
    faces=Delaunay(pts).simplices
    # Prevent triangles spanning transparent gaps between fingertips.
    use=np.ones(len(faces),bool)
    for weight in [(1,1,1),(1,1,0),(1,0,1),(0,1,1)]:
        m=np.average(pts[faces],axis=1,weights=weight).astype(int)
        use&=d[m[:,1],m[:,0]]>1.0
    faces=faces[use]
    ids,inv=np.unique(faces,return_inverse=True)
    pts=pts[ids]
    faces=inv.reshape(-1,3)
    x,y=pts.T
    edge=d[y,x]
    half=np.sqrt(np.maximum(0,(1-np.square(1-np.clip(edge/195,0,1)))))*97
    half*=1+.33*step((y-930)/148)+.36*step((y-1310)/120)
    center=step((y-1160)/540)*51-15
    # Digit volumes follow each segment independently. Index the nearest
    # segment for the bind weights and measure distance along that finger.
    closest=np.full(len(x),1e4)
    bone=np.full(len(x),-1)
    along=np.zeros(len(x))
    for k,line in enumerate(fingers[i] if i<6 else []):
        for j in range(3):
            p,q=np.array(line[j]),np.array(line[j+1])
            t=np.clip((pts-p)@(q-p)/np.sum((q-p)**2),0,1)
            delta=pts-(p+(q-p)*t[:,None])
            dist=np.linalg.norm(delta,axis=1)
            choose=dist<closest
            closest[choose]=dist[choose]
            along[choose]=t[choose]+j
            bone[choose]=k
    influence=(1-step((closest-54)/76))*step((along+.27)/.68)
    radius=np.where(bone==4,66.,53.)+5*np.cos(along*6.28)-along*3
    thick=np.sqrt(np.maximum(0,1-(np.clip(closest/radius,0,1))**2))*radius*.74+8
    half=half*(1-influence)+thick*influence
    center+=influence*((np.sin(along*1.7)*16-5) if i<4 else (np.sin(along*1.54)*28-32*along))
    if i==2:
        # The paper is thin except under the opposing thumb and forefinger.
        onpaper=(x<np.interp(y,[0,730,770,810,850,903],[400,332,326,241,243,283]))&(y<900)
        half[onpaper]=1.6;center[onpaper]=14
        thumb=np.exp(-((x-309-.81*(y-854))/77)**2-((y-857)/140)**2)
        center+=thumb*67
    if i==6:
        # Index behind the handset, thumb in front of the cover glass.
        thumb=(y>=764)&(x<np.interp(y,[764,795,815,850,885,920,985],[290,322,345,362,394,453,485]))&(x>np.interp(y,[772,837,882,970],[230,241,267,346]))
        center[y<1020]=-74
        center[thumb]=70
        half[(y<1020)&~thumb]*=.67
        half[thumb]=np.minimum(half[thumb],44)
    # Roll off each digit toward the silhouette, including along the nail.
    # The projected contour remains thin even when the wrist is twisted.
    half=np.minimum(half,1+np.maximum(0,edge-3)**.65*6)
    front=center+half
    back=center-half*.83
    # Store indexed front topology once. Runtime closes the reverse shell,
    # joins the contour and adds an articulated tubular sleeve continuation.
    assert len(pts)<32000
    out.write(struct.pack('<HHHH',len(pts),len(faces),lo,hi))
    out.write(np.stack([x,y,np.rint(front),np.rint(back),bone,np.rint(along*1000),np.rint(influence*1000)],axis=1).astype('<i2').tobytes())
    out.write(faces.astype('<u2').tobytes())
    print(name,len(pts),'nodes',len(faces),'front triangles')
import json
Path('docs/hand-bones.js').write_text('// Generated by tools/hand-model.py, in painting space.\nexport const fingers='+json.dumps(fingers,separators=(',',':'))+'\n')
import tempfile
with tempfile.TemporaryDirectory() as temp:
    staging=Path(temp)
    with (staging/'hand-mesh.bin').open('wb') as f:
        for n,k in enumerate(['seal','right','clasp','release','cupL','cupR']):
            shape(n,k,f)
    with (staging/'phone-grip.bin').open('wb') as f:
        shape(6,'clasp',f)
    subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1',
                    '--python','tools/hero.py','--',temp],check=True)
