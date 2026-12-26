"""Build a polar height-field panorama for the horizon.
The resulting texture encodes relief, aerial distance and a horizon mask."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from pathlib import Path
from PIL import Image
rng=np.random.default_rng(2117)
W,H=6144,768
D=960
a=np.arange(W,dtype='f')*2*np.pi/W-np.pi
u=np.arange(W,dtype='f')/W
v=np.arange(D,dtype='f')/D
y,x=np.meshgrid(v,u,indexing='ij')
def noise(w,h):
    return map_coordinates(rng.normal(size=(h,w)).astype('f'),[y*h,x*w],order=3,mode='grid-wrap')
def ridges(octaves):
    result=np.zeros_like(x)
    for octave in range(octaves):
        s=2**octave
        result+=.55**octave*(.78-np.abs(noise(20*s,5*s)))
    return result
def mound(c,w):return np.exp(-((a-c)/w)**2)
height=ridges(8)*.055+noise(12,3)*.036
height+=.1+.17*v[:,None]+.27*mound(-.84,.26)+.15*mound(-.56,.18)-.13*mound(-.27,.19)+.10*mound(.34,.20)
height+=.21*mound(-1.7,.33)+.15*mound(1.2,.17)+.16*mound(2.3,.39)
height-=.085*(.5+.5*np.cos(y*16.5))
height-=.86*np.exp(-6.65*y)
# Visible slopes are the upper envelope in distance, rasterised far to near.
gy,gx=np.gradient(height)
gy*=D/2;gx*=W/(2*np.pi)
l=np.sqrt(gx*gx+gy*gy+1)
shade=np.clip((-gx*np.sin(a+.33)+.32-gy*.46)/l,0,1)
snow=np.clip((height-.29)*10+.42-.135*l,0.,1.)
light=np.clip(.15+shade*(.41+.42*snow)+.22*snow+.035*noise(3141,633),0,1.)
dst=np.zeros((H,W,4),dtype='uint8')
col=np.arange(W)
prev=np.full(W,H)
for i in range(D):
    yp=np.clip((H-1-H*(height[i]+.13)/.88).astype(int),0,H)
    mask=yp<prev
    steps=np.max(prev-yp)
    for j in range(steps):
        ok=mask&(prev-yp>j)
        dst[yp[ok]+j,col[ok],0]=np.uint8(255*light[i,ok])
        dst[yp[ok]+j,col[ok],1]=np.uint8(255*v[i])
        dst[yp[ok]+j,col[ok],2]=np.uint8(255*np.clip(height[i,ok]*1.8,0,1.))
        dst[yp[ok]+j,col[ok],3]=255
    prev=np.minimum(prev,yp)
Image.fromarray(dst).save(Path(__file__).resolve().parents[1]/'src/maps/ranges.webp',quality=95,method=5)
