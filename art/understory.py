"""Survey vegetation masks. Leaves, stems, fans and crowns use a seedable branch grammar."""
from math import cos, sin, pi, atan2, sqrt
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

destination = Path(__file__).resolve().parents[1] / 'src' / 'maps'
destination.mkdir(exist_ok=True)
size = 512
rng = Random(710306)
pick = rng.uniform
atlas = Image.new('RGBA', (4*size, 2*size), (108, 106, 103, 0))


def ink(factor, woody=False):
    c = min(242,max(5,round(factor)))
    return (c,round(c*(.82 if woody else 1)),round(c*(.73 if woody else .958)),255)


def leaf(pt, theta, length, radius, brightness, shape=0):
    x, y = pt
    dx, dy = cos(theta),sin(theta)
    def map_point(u, v):
        return (x+length*u*dx-radius*v*dy, y+length*u*dy+radius*v*dx)
    outline = [(0,0),(.37,-1),(.76,-.61),(1,.05),(.64,.73),(.36,.95)]
    if shape:
        outline=[(0,0),(.11,-.76),(.39,-.41),(.48,-1.0),(.53,-.37),(.99,-.57),(.72,-.14),
                 (1.24,0),(.72,.18),(.98,.61),(.55,.35),(.54,.91),(.4,.41),(.13,.75)]
    d.polygon([map_point(*q) for q in outline],fill=ink(brightness))
    if radius>2.6:
        d.line([map_point(.01,0),map_point(.85,0)],fill=ink(brightness*1.22),width=1)


def grass():
    for k in range(348):
        root=pick(109,405)
        height=pick(74,360)
        lean=pick(-161,180)+(root-252)*.42
        scale=min(1,.97*(492-root)/max(1,lean),.98*(root-18)/max(1,-lean))
        lean*=scale
        c=pick(90,186)
        def stem(t):return root+lean*t**1.54,521-height*(1.33*t-.33*t*t)
        for j in range(12):
            d.line([stem(j/12),stem((j+1)/12)],ink(c*(.49+j*.06)),max(1,int(5.-j*.38)))
        if k%5==0:
            x,y=stem(1)
            length=pick(30,74)
            for j in range(120):
                t=rng.random()
                a=pi*pick(.1,.55)
                dx=lean*.105*t
                leaf((x+dx+rng.gauss(0,2.),y-t*length),-a,pick(4,11),pick(.3,1.6),pick(161,233))


def fern():
    for j in range(53):
        root=pick(188,309)
        ht=pick(134,470)
        w=pick(-.95,.98)*191
        z=pick(0.5,1.0)
        lean=pick(.26,.74)
        def tip(t):return root+t*w*t,512-ht*(1.64*t-lean*t**3)
        c=pick(105,198)
        d.line([tip(k/48) for k in range(49)],fill=ink(c*.8),width=3)
        for i in range(30):
            t=(i+pick(0,.68))/31
            x,y=tip(t)
            a=atan2(-ht*(1.64-3*lean*t*t),w*2*t)
            for sign in [-1,1]:
                length=pick(.76,1.29)*z*(1-t*.91)*84
                leaf((x,y),a+sign*pick(.51,1.21),length,3+length*.051,c*pick(.76,1.22))


def crown(n):
    groups=[]
    def tip(x,y,length,radius,theta,depth,lum):
        last=(x,y)
        for j in range(4):
            theta+=pick(-.19,.19)
            new=(last[0]+cos(theta)*length*.25,last[1]+sin(theta)*length*.25)
            d.line([last,new],ink(64+lum*19,True),width=max(1,int(radius*(1-j*.12))))
            last=new
        if depth<=1:
            groups.append((last[0],last[1],lum))
        if not depth:return
        for i in range(3 if depth>1 else 2):
            a=theta+pick(-.15,.15)+(i-1)*pick(.22,.79)
            if last[0]<66:a+=.45
            if last[0]>441:a-=.45
            if last[1]<97:a+=.59*rng.choice([-1,1])
            tip(*last,length*pick(.61,.86),radius*.64,a,depth-1,lum+pick(-.41,.39))
    shrub=n<4
    if shrub:
        for i in range(11):
            tip(pick(153,349),528,pick(72,131),pick(3,7),-pi*.5+pick(-.63,.63),4,pick(-.31,.71))
    else:
        tip(256,524,163,17,-pi*.5+pick(-.07,.07),3,0)
        for i in range(6):
            ax,ay=pick(246,271),pick(338,434)
            d.line([(256,510),(ax,ay)],ink(72,True),width=8)
            tip(ax,ay,pick(74,112),pick(5,12),-pi*.5+pick(-.9,.9),4,pick(-.3,.72))
    groups.sort(key=lambda g:g[-1])
    for x,y,z in groups:
        if x<19 or x>493 or y<22:continue
        rad=pick(12,26)
        l=pick(122,167)+20*z
        base=l*(.59+.48*(1-y/size))
        for j in range(32):
            a=pick(0,pi*2)
            h=rad*sqrt(pick(0,1))
            dx=cos(a)*h;dy=sin(a)*h*.57
            length=pick(7,17) if shrub else pick(5,12)
            angle=pick(-.96,.85)+rng.choice([-1,1])*1.3
            c=base*pick(.81,1.19)*(1-dy*.029)
            leaf((x+dx,y+dy),angle,length,length*pick(.17,.32),c,n in (4,5,6))


for i in range(8):
    layer=Image.new('RGBA',(size,size),(115,115,115,0))
    d=ImageDraw.Draw(layer)
    if i==0:grass()
    elif i==1:fern()
    else:crown(i)
    # Fade each tile to zero before the gutter to keep high mips separate.
    frame=Image.new('L',(size,size),0)
    ImageDraw.Draw(frame).rectangle((18,18,494,506),fill=255)
    layer.putalpha(ImageChops.multiply(layer.getchannel('A'),frame.filter(ImageFilter.GaussianBlur(6))))
    atlas.paste(layer,(i%4*size,i//4*size))
atlas.save(destination/'understory.webp',quality=93,method=6)
