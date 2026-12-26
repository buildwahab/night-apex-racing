"""Tileable condensed water normals. No photographic materials are used."""
from pathlib import Path
from random import Random
from math import floor, ceil
import numpy as np
from PIL import Image

out=Path(__file__).resolve().parents[1]/'src/maps'
size=768
rng=Random(7161)
u=rng.uniform
h=np.zeros((size,size),'f')
for i in range(17841):
    # Coalesced beads have an attenuating trail. Small beads have a
    # progressively higher contact angle on the clear-coat surface.
    r=.37+rng.random()**3.6*2.14
    if i<147:r=u(2.6,5.9)
    x,y=u(0,size),u(0,size)
    if r<1.11 and h[int(y),int(x)]>.03:continue
    aspects=u(.92,1.521)
    trail=r*u(1.5,4.23) if i<47 else 0
    for j in range(7 if trail else 1):
        k=1.-j*.115
        rx,ry=r*k,r*aspects*k
        lo_x,hi_x=floor(x-rx),ceil(x+rx)+1
        lo_y,hi_y=floor(y-ry),ceil(y+ry)+1
        xx,yy=np.arange(lo_x,hi_x),np.arange(lo_y,hi_y)
        b=1.-((xx-x)/rx)[None,:]**2-((yy-y)/ry)[:,None]**2
        cap=np.sqrt(np.maximum(0,b))*(.437*r*k)
        ids=np.ix_(yy%size,xx%size)
        h[ids]=np.maximum(h[ids],cap)
        x+=u(-.23,.23)
        y-=trail*k*.44
def diff(t,axis):return np.roll(t,1,axis)-np.roll(t,-1,axis)
nx=diff(h,1)
ny=-diff(h,0)
den=np.sqrt(nx*nx+ny*ny+1.)
array=np.stack([.5+.499*nx/den,.5+.499*ny/den,np.clip(h*.764,0,1)],-1)
pixels=(array*255.+.5).astype('uint8')
Image.fromarray(pixels).save(out/'beads.webp',lossless=True,method=6)
