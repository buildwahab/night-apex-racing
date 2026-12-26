"""Polar evergreen relief and a procedural lunar albedo map for Kurose.
A cylindrical relief layer sits inside the more distant alpine panorama.
Red encodes diffuse response, green marks depth and blue contains the
small sodium-vapour lamps of the valley road and the villages around it.
"""
from pathlib import Path
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
import numpy as np
out=Path(__file__).resolve().parents[1]/'src'/'maps'
rng=np.random.default_rng(45309)
W,H=6144,512
def line(n):
    return map_coordinates(rng.normal(size=n),[np.arange(W)*n/W],mode='grid-wrap',order=3)
def field(w,h,W=W,H=H):
    return map_coordinates(rng.normal(size=(h,w)).astype('f'),np.mgrid[:h:h/H,:w:w/W],mode='grid-wrap',order=3)
def r2y(height):return (H-1-(height+259.)*H/522.).astype('int32')
angle=np.arange(W)*np.pi*2/W-np.pi
base=53+26*np.sin(angle*3.0)+25*np.sin(angle*6.0+1.4)+19*line(14)
base-=74*np.exp(-((angle-.18)/.47)**2)
base-=42*np.exp(-((angle+1.52)/.48)**2)
base-=48*np.exp(-((angle+1.)/.27)**2)
rgb=np.zeros((H,W,4),dtype='f')
rgb[...,0]=.21
rgb[...,1]=1.
y,x=np.mgrid[:H,:W]
for i in range(4):
    h=base-56*i+sum(.56**j*20*line(28*2**j) for j in range(8))
    edge=r2y(h)
    steep=np.gradient(gaussian_filter1d(h,4.81))/4.7
    depth=(y-edge)/75.
    shade=.21*field(159,12)+.1*field(495,49)+.037*field(1242,101)
    tree_tex=np.zeros((H,W),dtype='f')
    grove=Image.new('L',(W,H))
    brush=ImageDraw.Draw(grove)
    for n in range(W*3):
        xx=n%W
        yy=int(edge[xx]+rng.random()**1.85*145)
        size=rng.uniform(3.,14.)
        span=rng.uniform(.087,.204)*size
        value=rng.uniform(.12,.98)*255
        brush.polygon([(xx,yy-size),(xx+span,yy),(xx-span,yy)],fill=int(value))
    tree_tex[:]=np.asarray(grove)/255.
    shadow=1.-np.exp(-np.maximum(depth,0.)*1.23)
    fog=np.clip(shadow+shade*.34,0,1)
    face=np.clip(.41+.16*steep+.67*shade+.19*(tree_tex-.54),.012,.98)
    face=face*(.94-.361*fog)
    mask=(depth>=0)|(tree_tex>.002)
    rgb[mask,0]=face[mask]
    rgb[mask,1]=np.clip((.86-.233*i)+.086*fog[mask],.07,1.)
    rgb[mask,3]=1.
# Each bulb is a few metres across at this scale including wet haze.
lamps=np.zeros((H,W),dtype='f')
def lamp(x,y,v):
    if 0<=y<H and rgb[y,x%W,3]>.5:
        lamps[y,x%W]+=v
for ix in range(34):
    start=int(ix*W/34.+rng.integers(16,110))
    length=rng.integers(43,220)
    z=rng.uniform(34,187)
    h0=gaussian_filter1d(line(24),21.)
    route=r2y(base*.44-z+h0*15.)
    for dx in range(0,length,int(rng.integers(9,15))):
        xx=(start+dx)%W
        yy=round(route[xx]+8*np.sin(dx/33.0+ix))
        lamp(xx,yy,rng.uniform(.39,.96))
        if rng.random()<.37:
            for _ in range(int(rng.integers(3,28))):
                x1=int(xx+rng.normal()*12.)
                y1=int(yy+rng.normal()*4.7)
                lamp(x1,y1,rng.uniform(.18,.78))
                if rng.random()<.32:lamp(x1+1,y1,rng.uniform(.11,.67))
rgb[...,2]=np.minimum(.98,lamps*.57+2.83*gaussian_filter(lamps,.813)+4.4*gaussian_filter(lamps,2.63)+5.39*gaussian_filter(lamps,6.27))
Image.fromarray(np.uint8(np.clip(rgb,0,1)*255)).save(out/'foothills.webp',quality=94,method=5)
# Highland plains, dark basins, crater floors and rims. Original pattern.
size=256
y,x=np.mgrid[-1:1:1j*size,-1:1:1j*size]
distance=np.hypot(x,y)
p=np.maximum(0.,1.-distance**2)
f=sum(.59**j*field(5*2**j,5*2**j,size,size) for j in range(6))
basins=np.zeros_like(p)
for dx,dy,rx,ry in [(-.48,-.41,.256,.266),(-.51,-.056,.205,.318),(-.039,-.36,.228,.199),(.215,-.041,.163,.122),(.647,-.084,.181,.213),(.042,.118,.104,.092),(-.41,.351,.18,.081)]:
    basins+=np.exp(-((x-dx)/rx)**2-((y-dy)/ry)**2)
value=.781-.381*np.clip((basins+f*.231-.25)*1.45,0.,1.)+.086*f
for i in range(290):
    xx,yy=rng.uniform(-1.,1.,2)
    radius=.004+rng.random()**4*.084
    r=np.hypot(x-xx,y-yy)/radius
    value+=(np.exp(-((r-.937)*6.2)**2)*.129-np.exp(-1.52*r*r)*.17)*rng.uniform(.42,1.)
value+=np.exp(-np.hypot(x-.128,y-.573)*13.51)*.27
value=(.735+.265*np.sqrt(p))*value+.031
Image.fromarray(np.uint8(255*np.clip(value,0.,1.))).save(out/'luna.webp',quality=94,method=6)
