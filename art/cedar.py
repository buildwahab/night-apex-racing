"""Draw a branching conifer atlas with depth and needle variation in grayscale."""
from PIL import Image,ImageDraw
from pathlib import Path
from math import *
from random import Random
r=Random(76702)
u=r.uniform
out=Path(__file__).resolve().parents[1]/'src'/'maps'
W=512; H=1152
sheet=Image.new('RGBA',(W*8,H),(76,86,87,0))
def rgba(c,warm=0):
    c=max(0,min(255,int(c)))
    return (int(c*.84+warm),c,int(c*.92),255)
def tree(index):
    ox=index*W+W/2
    d=ImageDraw.Draw(sheet)
    wild=index>=4
    def trunk(y):
        drift=(1.-y/H)**1.78
        lean=(15*sin(y*.007+index)+11*(index-5.5))*drift if wild else 0
        return ox+lean+4*sin(y*.009+index)+2*sin(y*.024)
    tip=10
    top=[(trunk(y)-2-(y/H)**1.4*9,y) for y in range(tip,H+1,5)]
    top.extend([(trunk(y)+2+(y/H)**1.4*9,y) for y in range(H,tip,-5)])
    d.polygon(top,rgba(86,21))
    def spray(x,y,dx,dy,c,l):
        x1=x+dx;y1=y+dy
        d.line((x,y,x1,y1),rgba(c*.7),max(1,round(l/21)))
        n=max(3,int(l/2))
        for a in range(n):
            t=u(0,1)
            q=u(.66,1.)*(1-t*.78)
            ex=x+dx*t;ey=y+dy*t
            lw=u(.8,1.25)
            gx=q*dx*u(.01,.52)+u(-.1,.1)*l
            gy=q*dy*u(.3,1.)-l*u(-.23,.25)
            d.line([ex,ey,ex+gx,ey+gy],rgba(c*lw),int(u(1,5)))
    f=[.90,.65,.86,.97,.91,.89,.86,.89][index]
    base=[.82,.90,.68,.84,.65,.81,.61,.77][index]
    for j in range(int(440*base),0,-1):
        t=(j+u(-1,1))/440
        y=tip+H*t
        if wild:
            # Storm-pruned branches gather in uneven, partially bare whorls.
            tier=39+(index-4)*6
            y=y*.46+.54*tier*round(y/tier)
            if j>61 and u(0,1)<.21+.29*cos(y*.018+index):continue
        x=trunk(y)
        z=u(-1.,1.)
        direction=r.choice([-1,1])
        l=210*f*(t**.68)*u(.64,1.26)*sqrt(1-z*z)
        drop=l*u(.24,.53)+z*22
        if wild:
            l*=min(1.58, (.83+1.21*(1-t))*(1+direction*.18*sin(index*y*.002)))
            l=min(l,max(.001,.9*(220-abs(x-ox))))
            drop=l*u(-.18,.26)+z*17
            if index==7:drop+=.29*l
        c=115+z*39+u(-20,15)
        p=[(x+direction*l*t0,y+drop*(t0**.87)-t0**4*l*.24) for t0 in (0,.3,.65,1.)]
        d.line(p,rgba(c*.55,9),max(1,int(l/39)))
        for k in range(round(l/4)+3):
            a=u(.02,1)
            xx=x+direction*l*a
            yy=y+drop*(a**.87)-a**4*l*.24
            b=(8+l*.22)*u(.45,1.65)*(1.-a*.65)
            spray(xx,yy,b*direction*u(-.1,1.),b*u(-.80,1.1),c*u(.8,1.15),b)
        spray(p[-1][0],p[-1][1],direction*l*.07,-u(4,18),c*1.08,14)
    for j in range(15):
        spray(ox,tip+u(8,45),u(-11,11),u(-12,0),150,15)
for i in range(8):tree(i)
sheet.save(out/'cedars.webp',quality=93,method=6)
