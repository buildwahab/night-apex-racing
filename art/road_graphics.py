"""The pass sign shop. Draw the original roadside signs into one padded atlas.
Noto Sans CJK JP Bold (SIL OFL, system font) is only needed to regenerate it.
"""
from PIL import Image,ImageDraw,ImageFont
import os,json,math
from pathlib import Path
here=Path(__file__).resolve().parents[1]/'src/maps'
fontpath=os.getenv('NIGHT_APEX_JP_FONT','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
def font(k):
    return ImageFont.truetype(fontpath,int(k),index=0)
side=256
atlas=Image.new('RGBA',(side*12,side*8))
uv={}
def pane(key,col,row,w,h,fill,border=None,corner=11):
    global g,img,W,H
    W=side*w-12; H=side*h-12
    img=Image.new('RGBA',(W,H))
    g=ImageDraw.Draw(img)
    g.rounded_rectangle((0,0,W-1,H-1),radius=corner,fill=fill,outline=border,width=5)
    uv[key]=[(col*side+6)/atlas.width,1-(row*side+6+H)/atlas.height,((col+w)*side-6)/atlas.width,1-(row*side+6)/atlas.height]
def bake():
    left,bottom,right,top=list(uv.values())[-1]
    atlas.paste(img,(round(atlas.width*left),round(atlas.height*(1-top))))
def text(t,x,y,k,c='#f4f7f4',anchor='mm'):
    g.text((x,y),t,font=font(k),fill=c,anchor=anchor,stroke_width=int(k>110))
def edge(c,r=10):
    g.rounded_rectangle((12,12,W-13,H-13),radius=r,outline=c,width=6)
def arrow(x,y,h,side=0,c='white'):
    d=h*.5
    if not side:
       p=[(x,y-h*.5),(x+d*.64,y),(x+d*.31,y),(x+d*.31,y+d),(x-d*.31,y+d),(x-d*.31,y),(x-d*.64,y)]
    else:
       p=[(x+d*side,y),(x,y+d*.64),(x,y+d*.31),(x-d*side,y+d*.31),(x-d*side,y-d*.31),(x,y-d*.31),(x,y-d*.64)]
    g.polygon(p,fill=c)
def shield(x,y,size):
    f=size/160
    p=[(x+a*f,y+b*f) for a,b in [(-45,-75),(45,-75),(89,0),(45,75),(-45,75),(-89,0),(-45,-75)]]
    g.line(p,fill='#f6f9ff',width=round(7*f),joint='curve')
    text('71',x,y-2*f,80*f)
    text('県 道',x,y-49*f,19*f)
    text('KUROSE',x,y+47*f,16*f)
blue='#13497b'; warning='#ffc12e'; tar='#11181c'; red='#ed4322'; white='#edf2ef'
for i in range(2):
    pane(str(i),i,0,1,1,warning,tar)
    g.polygon([(x if i==0 else 244-x,y) for x,y in [(20,9),(104,9),(221,122),(104,235),(20,235),(129,122)]],fill=tar)
    bake()
for i in range(5):
    pane(str(i+2),2+i,0,1,1,blue)
    edge(white);text('ヘアピン',122,53,32);text('0'+str(i+1),122,137,121);text('HAIRPIN',122,206,23)
    bake()
pane('7',7,0,1,1,tar,corner=1)
for i in range(-4,5):
    g.polygon([(i*103-120,H),(i*103,0),(i*103+50,0),(i*103-70,H)],fill=warning)
bake()
pane('8',8,0,1,1,blue)
shield(122,120,196)
bake()
pane('9',9,0,1,1,'#f7ecd8')
g.ellipse((0,0,W-1,H-1),fill='white',outline='#cf3829',width=23)
text('50',122,111,112,'#24406d')
bake()
pane('10',10,0,1,1,warning,tar)
g.polygon([(12,9),(63,9),(125,192),(212,192),(212,230),(12,230)],fill=tar)
for x,y,r in [(137,65,30),(171,140,19),(201,87,19),(104,40,11)]:g.ellipse((x-r,y-r,x+r,y+r),fill=tar)
bake()
pane('11',11,0,1,1,'#d6e6e3')
g.rectangle((6,6,W-7,H-7),fill='#da3722')
text('SOS',122,100,92);text('非常電話',122,188,36)
bake()
for i,(jp,en) in enumerate([('黒 瀬 峠','Kurose Pass'),('黒 瀬 大 橋','Kurose Bridge'),('黒 瀬 ダ ム','Kurose Dam')]):
    pane(str(12+i),i*4,1,4,1,blue)
    edge(white);shield(148,122,164)
    text(jp,531,81,96);text(en,531,173,53)
    arrow(887,122,146)
    bake()
for i,(jp,en) in enumerate([('鳴 沢 洞 門','NARUSAWA  GALLERY'),('御 影 隧 道','MIKAGE  TUNNEL'),('発 電 所','POWER STATION')]):
    pane(str(15+i),i*3,2,3,1,'#10252f','#899a99')
    edge('#829da1');text(jp,W/2,80,92,'#f5ecdc');text(en,W/2,177,42,'#adc2c4');bake()
pane('18',9,2,3,1,'#067b57')
edge(white);text('非常口',288,85,91);text('EXIT   100 m',285,177,46);arrow(607,119,173,1);bake()
for i,(jp,en,clr) in enumerate([('落石注意','FALLING ROCKS',warning),('急カーブ','SHARP BEND',warning),('減速','SLOW',red)]):
    pane(str(19+i),i*2,3,2,1,clr,tar)
    edge(tar)
    text(jp,W*.5,87,90,tar if i<2 else white);text(en,W*.5,177,43,tar if i<2 else white)
    bake()
pane('22',6,3,2,1,white)
edge(blue);text('黒 瀬 湖',W*.5,77,88,blue);text('Lake Kurose',W*.5,175,52,blue);bake()
pane('23',8,3,2,1,'#151e26')
edge('#f4552a')
text('NIGHT',W*.5,66,94);text('APEX',W*.5,166,102,'#ff632b');bake()
pane('24',10,3,2,1,'#122024')
edge('#ccccb7');text('消火栓',W*.5,81,81,'#ff4e2c');text('FIRE HYDRANT',W*.5,175,37);bake()
for i,(n,s) in enumerate([('FINISH','K U R O S E     /     7 1'),('SPLIT  01','C A B L E   B R I D G E'),('SPLIT  02','M I K A G E   R I D G E')]):
    pane(str(25+i),0,4+i,6,1,'#121921',corner=0)
    for end in range(2):
       for j in range(5):
           for k in range(6):
              o=W-301 if end else 0
              if (k+j+end)%2==0:g.rectangle((o+k*50,j*49,o+k*50+50,j*49+49),fill=red if i else white)
    text(n,W*.5,82,138);text(s,W*.5,202,33,'#ff7544');bake()
pane('28',6,4,4,1,red,corner=1)
g.polygon([(113,0),(W,0),(W,H),(0,H)],fill='#171d20')
text('N I G H T   /   A P E X',W*.524,H*.455,71)
bake()
pane('29',6,5,4,1,'#101518',corner=0)
g.polygon([(0,0),(126,0),(27,H),(0,H)],fill='#ef5125')
text('K U R O S E    7 1',W*.535,H*.46,75)
bake()
pane('30',6,6,4,1,'#963522',corner=2)
edge('#fed988')
text('山 城 モ ー タ ー ス',W*.5,85,97);text('YAMASHIRO    /    SERVICE',W*.5,181,40,'#ffcf74');bake()
for i,jp in enumerate(['路面注意','急カーブ','工事中','営業中','黒瀬温泉','車両整備','夜間走行','峠の茶屋','一時停止','徐行','下り坂','落石注意']):
    pane(str(31+i),i,7,1,1,red if i in [3,4,7] else warning,tar)
    text(jp,122,110,min(81,int(220/len(jp))),white if i in [3,4,7] else tar)
    bake()
for i,(jp,fg,bg) in enumerate([('急カーブ注意',tar,warning),('黒瀬温泉',white,red)]):
    pane(str(43+i),10+i,4,1,3,bg,tar)
    edge(fg);n=len(jp)
    for j,letter in enumerate(jp):text(letter,122,43+(j+.5)*660/n,105,fg)
    bake()
atlas.save(here/'signs.webp',quality=97,method=6)
(here/'signs.json').write_text(json.dumps(uv,separators=(',',':'))+'\n')
