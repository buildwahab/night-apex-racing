"""Synthesize seamless surface channels. These are data maps, all generated from a fixed seed."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
dest=Path(__file__).resolve().parents[1]/'src'/'maps'
dest.mkdir(exist_ok=True)
rng=np.random.default_rng(318521)
def mapxy(n):
    y,x=np.mgrid[0:n,0:n].astype('f')/n
    return x,y
def normalize(t): return (t-t.mean())/max(1e-6,t.std())
def n(x,y,h,w=None,mode=3):
    w=w or h
    r=rng.normal(size=(h,w)).astype('f')
    return normalize(map_coordinates(r,[y*h,x*w],order=mode,mode='grid-wrap'))
def noise(x,y,start,octaves,ratio=.55):
    return normalize(sum(ratio**i*n(x,y,start*2**i) for i in range(octaves)))
def save(name,channels,quality=93):
    data=np.clip(np.stack(channels,-1)*255.,0,255).astype('uint8')
    Image.fromarray(data).save(dest/(name+'.webp'),quality=quality,method=5)
    print(name,flush=True)
def asphalt(size):
    x,y=mapxy(size)
    # quartz chips, sand, voids and patches of binder
    patch=noise(x,y,4,7,.68)
    sand=rng.standard_normal(x.shape)
    chip=n(x,y,int(.44*size))
    chip2=n(x,y,int(.23*size))
    pit=np.maximum(0,normalize(chip+chip2*.5)-1.2)
    grain=normalize(.74*chip+.55*chip2+.85*sand)
    grit=normalize(grain-.65*pit+.42*noise(x,y,16,4,.85))
    # Sparsely fractured aggregate. Warp nearest-cell edges at multiple scales.
    xw=x+noise(x,y,7,6,.57)*.013
    yw=y+noise(x,y,7,6,.57)*.013
    kd=cKDTree(rng.random((28,2)),boxsize=1.)
    ds=kd.query(np.stack([xw,yw],axis=-1),k=2)[0]
    crack=np.exp(-np.abs(ds[:,:,0]-ds[:,:,1])*530)*np.clip(.45+n(x,y,6)*.65,0,1.)
    height=normalize(.38*grain+.26*chip2+.54*noise(x,y,80,3,.9)-pit-.84*crack)
    dx,dy=[normalize(np.roll(height,i,axis=i-1)-np.roll(height,-i,axis=i-1)) for i in (2,1)]
    save('pavement',[.48+.138*grit+.04*patch-.35*crack,.5+.175*dx,.5+.175*dy,.48+.175*patch],95)
def cloud(size):
    x,y=mapxy(size)
    save('weather',[.5+.165*noise(x,y,s,o,k) for s,o,k in [(6,6,.54),(11,5,.68),(5,7,.8),(32,4,.91)]],96)
def stone(size):
    x,y=mapxy(size)
    a=noise(x,y,5,6,.54)
    b=noise(x,y,4,6,.52)
    base=x+.045*a
    vert=y+.026*b+.045*np.sin(x*6.28)
    kd=cKDTree(rng.random((58,2)),boxsize=1.)
    d=kd.query(np.stack([base,vert*2],axis=-1),k=2)[0]
    ridge=np.sqrt(np.clip((d[:,:,1]-d[:,:,0])*9,0,1))
    fine=noise(base,vert,22,5,.77)
    face=normalize(.85*ridge+.16*a+.19*fine+.05*n(x,y,300))
    dx=normalize(np.roll(face,2,1)-np.roll(face,-2,1))
    dy=normalize(np.roll(face,2,0)-np.roll(face,-2,0))
    save('basalt',[.5+.17*face,.5+.185*dx,.5+.185*dy,.5+.17*b],94)
if __name__=='__main__':
    asphalt(1024)
    cloud(512)
    stone(768)
