import numpy as np,re
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates as MC, distance_transform_edt as DT
S=880;yy,xx=np.mgrid[0:S,0:S].astype('f4');X=(xx-S/2)/(S/2);Y=(yy-S/2)/(S/2);R=np.hypot(X,Y);A=np.arctan2(Y,X)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],'f4')/255
def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c):c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def cm(t,cols):
    c=np.stack([lin(hx(h))**(1/3) for h in cols]);t=np.clip(t,0,1)*(len(cols)-1);i=np.minimum(t.astype(int),len(cols)-2);f=(t-i)[...,None];f=f*f*(3-2*f)
    return srgb((c[i]*(1-f)+c[i+1]*f)**3)
def bruit(seed,s):
    n=G(np.random.default_rng(seed).standard_normal((S//4,S//4)).astype('f4'),s/4,mode='wrap');n=(n-n.min())/(n.max()-n.min())
    return np.asarray(Image.fromarray(n).resize((S,S),Image.BICUBIC))
def tord(f,a,b,k):return MC(f,[yy+(a-.5)*k,xx+(b-.5)*k],order=1,mode='mirror')
n1=lambda f:(f-np.percentile(f,1))/(np.percentile(f,99)-np.percentile(f,1))
COU=["#F9DB54","#F4942D","#E34526","#89271C"];VER=["#EF9645","#CCD386","#40776A","#0E2C32"]
def liquide(s,cols):
    f=tord(bruit(s,70),bruit(s+1,60),bruit(s+2,60),620);return cm(n1(f),cols)
def ocarina():
    src=open('js/dessin.js').read();c=''.join(re.findall(r'"([^"]*)"',re.search(r'const CORPS =\s*([\s\S]*?);',src)[1]))
    v=[float(q) for q in re.findall(r'-?[\d.]+',c)];p=[(v[0],v[1])]
    for i in range(2,len(v),6):
        a=np.array(p[-1]);b,d,e=[np.array(v[i+j:i+j+2]) for j in(0,2,4)]
        for t in np.linspace(0,1,40)[1:]:p.append(tuple(a*(1-t)**3+3*b*t*(1-t)**2+3*d*t*t*(1-t)+e*t**3))
    im=Image.new('L',(S,S));k=S/290;ImageDraw.Draw(im).polygon([((x-128)*k+S/2,(y-72)*k+S/2) for x,y in p],fill=255)
    m=np.asarray(im.rotate(14,center=(S/2,S/2)))>0
    d=DT(m)-DT(~m);d=G(d.astype('f4'),9)+(bruit(5,60)-.5)*46
    t=.5+d/210
    return cm(t,["#0b1a1c","#123c3d","#4c8a72","#d9dc8a","#f9c94c","#f27a2a","#d8321f","#6d1512"])
def spirale():
    im=liquide(41,["#f4582a","#e23c1f","#c92a18"]);rng=np.random.default_rng(3);d=Image.new('L',(S,S));q=ImageDraw.Draw(d)
    for i in range(21000):
        r=rng.random()**.6*1.02;a=rng.integers(0,5)*2*np.pi/5+r*4.6+rng.normal(0,.2+.1*r);z=rng.random()*2.4+.5;x,y=(r*np.cos(a)+1)*S/2,(r*np.sin(a)+1)*S/2;q.ellipse([x-z,y-z,x+z,y+z],fill=255)
    m=np.asarray(d)[...,None]/255.;return im*(1-m)+hx("#160807")*m
def niveaux():
    f=n1(tord(bruit(61,62),bruit(62,70),bruit(63,70),260));im=cm(.15+.8*n1(bruit(64,150)),["#1d5a4c","#17463f","#0d2b2c"])
    g=f*17;w=np.hypot(*np.gradient(g))+1e-4;l=np.clip(1.5-np.abs(g-np.round(g))/w,0,1)[...,None];return im*(1-l)+hx("#d6dd92")*l
def eclipse():
    f=n1(bruit(71,130));im=cm(.25+.75*np.clip((Y+1)/2+(f-.5)*.4,0,1),["#0c1413","#10211f","#3a1a10","#b8431c","#f59a35"])
    d=np.hypot(X-.36,Y+.46);b=np.clip((.25-d)*60,0,1)[...,None];s=cm(np.clip(.5+(Y+.46)*1.8,0,1),["#fdf0c9","#f8c766","#ee6a2a"])
    h=np.exp(-np.maximum(d-.25,0)*7)[...,None]*hx("#f28a3a")*.6;return np.clip((im+h)*(1-b)+s*b,0,1)
def orbites():
    im=cm(np.clip(R*.8+(bruit(95,120)-.5)*.5,0,1),["#f6a24a","#7a2f17","#132322","#0b1413"])
    for i,r in enumerate([.44,.6,.76,.9]):
        l=np.exp(-((R-r)/.004)**2)[...,None]*.6;im=im*(1-l)+hx("#d6dd92")*l
        a=i*2.3+.6;px,py=r*np.cos(a),r*np.sin(a);k=.055+.018*i;d=np.hypot(X-px,Y-py);b=np.clip((k-d)*90,0,1)[...,None]
        s=cm(np.clip(.5+((X-px)+(Y-py))/k*.35,0,1),["#fdf0c9","#ee6a2a","#4a130c"] if i%2 else ["#eef0c0","#5f9a80","#0E2C32"]);im=im*(1-b)+s*b
    return im
def cretes():
    im=np.ones((S,S,3),'f4')*hx("#0d1312");f=n1(bruit(97,40))
    for i in range(26):
        y0=-.92+i*.075;h=np.exp(-(X/.42)**2)*f*.34;l=y0-h;fill=np.clip((Y-l)*200,0,1)[...,None];im=im*(1-fill)+hx("#0d1312")*fill
        w=np.exp(-((Y-l)/.0055)**2)[...,None];im=im*(1-w)+cm(np.full((1,1),i/25),["#CCD386","#EF9645","#E34526"])[0,0]*w
    return im
def irise():return cm(.5+.5*np.cos(2*(A-.55)+.5*np.sin(R*3)),["#3c4340","#7f8781","#d9ddd6"])
def chaleur(m,cols,seed,larg,flou=7,remous=30):
    # carte de chaleur autour d'une forme : la couleur suit la distance au bord
    d=DT(m)-DT(~m);d=G(d.astype('f4'),flou)+(bruit(seed,60)-.5)*remous;return cm(.5+d/larg,cols)
def forme(dessin,angle=0):
    im=Image.new('L',(S,S));dessin(ImageDraw.Draw(im),S/880);return np.asarray(im.rotate(angle,center=(S/2,S/2),resample=Image.BICUBIC))>127
def note():
    def f(q,k):
        for x,y in((275,640),(590,570)):
            e=Image.new('L',(S,S));ImageDraw.Draw(e).ellipse([k*(x-112),k*(y-80),k*(x+112),k*(y+80)],fill=255);q.bitmap((0,0),e.rotate(20,center=(k*x,k*y)),fill=255)
        q.polygon([(k*a,k*b) for a,b in((318,250),(696,166),(696,300),(318,384))],fill=255);q.rectangle([k*318,k*300,k*384,k*640],fill=255);q.rectangle([k*633,k*220,k*699,k*570],fill=255)
    return chaleur(forme(f),["#f1ead6","#efe6cf","#bcd0ea","#3f6fe0","#5a4fb0","#e2452a","#f79a3c","#fbe0a0","#fff6df"],101,190)
def sourire():
    def f(q,k):
        for x in(300,580):q.ellipse([k*(x-58),k*175,k*(x+58),k*345],fill=255)
        q.arc([k*170,k*150,k*710,k*720],18,162,fill=255,width=int(k*92))
    return chaleur(forme(f,-8),["#0b1a3a","#12327e","#1f6fd6","#3fc0c4","#b8e07a","#fbd34a","#f5762b","#d92d22"],111,205)
def disque(im,nom,ang=.6,force=.5):
    g=np.random.default_rng(1).normal(0,.045,(S,S,1));im=np.clip(im+g,0,1)
    # reflets de diffraction : des éventails dont la couleur change avec le rayon
    o=np.zeros((S,S,3))
    for a0,l,p,k in[(ang,.2,0,1),(ang+np.pi,.24,.3,.9),(ang+1.35,.1,.55,.5),(ang+1.35+np.pi,.12,.8,.5)]:
        l=l*(2.1 if nom=='irise' else 1);d=np.angle(np.exp(1j*(A-a0)));e=np.exp(-(d/l)**2);h=(R*1.15+d*1.3+p)%1
        rgb=np.clip(np.stack([np.abs(h*6-3)-1,2-np.abs(h*6-2),2-np.abs(h*6-4)],-1),0,1);rgb=.42*rgb+.58*np.array([1,.93,.8]);o+=e[...,None]*rgb*k
    o*=(1+.05*np.sin(R*S*.9))[...,None]*np.clip((R-.3)*4,.35,1)[...,None]
    im=1-(1-im)*(1-np.clip(o*force,0,1));im*=(1-.32*np.clip((R-.55)/.45,0,1)**2)[...,None]
    a=np.clip((.985-R)*S/2,0,1)
    bord=np.exp(-((R-.972)/.007)**2)[...,None];im=im*(1-bord*.6)+bord*.6*np.array([1,.97,.9])
    z=(R<.335)&(R>.295);im[z]=im[z]*.45+np.array([.8,.82,.78])*.4
    c=R<.295;cl=.55+.4*np.cos(2*(A-ang));im[c]=(np.stack([cl,cl,cl*.97],-1)[c])*.75+.12;a[c]=.5
    for r,w,k in[(.295,.006,.95),(.235,.005,.8),(.15,.012,1)]:
        q=np.exp(-((R-r)/w)**2)*k;im=im*(1-q[...,None])+q[...,None];a=np.maximum(a,q*(R<.98))
    a*=np.clip((R-.125)*S/2,0,1)
    Image.fromarray((np.dstack([np.clip(im,0,1),a])*255).astype('u1')).save(f'cd-{nom}.png')
L=[('note',note,.6,.3),('sourire',sourire,.7,.32),('ocarina',ocarina,.5,.34),('liquide',lambda:liquide(11,COU+["#1c0a08"]),.9,.4),('niveaux',niveaux,.3,.45),('eclipse',eclipse,1.1,.4),('spirale',spirale,.7,.36),('irise',irise,.55,1.1),('braise',lambda:liquide(57,['#fdf0c9','#F9DB54','#ee6a2a','#40776A','#0E2C32']),.4,.4),('orbites',orbites,1.0,.42),('cretes',cretes,.35,.4),('foret',lambda:liquide(24,VER),.8,.4)]
import sys
for n,f,a,k in L:
  if len(sys.argv)<2 or n in sys.argv:disque(f(),n,a,k)
