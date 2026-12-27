"""Pochettes carrées des chansons en cours. Pas de texte ni de symbole.
Usage : python3 outils/pochettes.py [nom...] ; écrit images/pochettes/<nom>.webp et <nom>-bande.webp
(la même image, floue et assombrie, pour le bandeau du titre)."""
import pathlib
import sys
src=(pathlib.Path(__file__).resolve().parent/'cd-textures.py').read_text(encoding='utf-8')
exec(src[:src.index("L=[(")])
def larg(seed,sx,sy):
    n=G(np.random.default_rng(seed).standard_normal((S//2,S//2)).astype('f4'),(sy/2,sx/2),mode='wrap');n=n1(n)
    return np.asarray(Image.fromarray(n.astype('f4')).resize((S,S),Image.BICUBIC))
def fbm(seed,s,n=5):
    f=np.zeros((S,S),'f4')
    for i in range(n):f+=n1(bruit(seed+i,max(s/2**i,4.2)))*.55**i
    return n1(f)
def lumiere(h,k,dirs):
    gy,gx=np.gradient(h*k);n=np.sqrt(gx*gx+gy*gy+1);N=(-gx/n,-gy/n,1/n);im=np.zeros((S,S,3),'f4')
    for (lx,ly,lz),c,p,f in dirs:
        q=np.sqrt(lx*lx+ly*ly+lz*lz);im+=(np.clip((N[0]*lx+N[1]*ly+N[2]*lz)/q,0,1)**p)[...,None]*hx(c)*f
    return im,N[2]
def melange(im,c,m):return im*(1-m[...,None])+(hx(c) if isinstance(c,str) else c)*m[...,None]
def lune():
    im=cm(np.clip((Y+1)/2+(bruit(1,150)-.5)*.35,0,1),["#0c1112","#15201f","#2a201a","#161110","#0a0d0d"])
    d=np.hypot(X,Y+.27);h=np.exp(-np.maximum(d-.43,0)*5.5);im=im+h[...,None]*hx("#d8602c")*.5
    t=np.clip((d/.43)**2*.75+(bruit(3,55)-.5)*.35+(X-Y-.27)*.18,0,1);im=melange(im,cm(t,["#dfeee0","#a9d0bf","#7fb3a4","#5a8c82"]),ss(.434,.424,d))
    a=np.exp(-((d-.432)/.012)**2)*np.clip(.35+(Y+.27)*1.6,0,1);im=im+a[...,None]*hx("#ff9a54")
    ho=.36;e=np.clip((Y-ho)/(1-ho),0,1);on=n1(MC(larg(5,150,7),[yy,xx],order=1));on=G(on,3);w=(.40*(1-.45*e))*(1+.4*(on-.5)*(.5+e*1.6))
    r=ss(-.02,.16,w-np.abs(X))*ss(0,.03,e)*(1-.72*e)*(.55+.6*on);im=melange(im,"#8fc4b2",np.clip(r,0,1)*.8)
    return im+((np.exp(-((Y-ho)/.006)**2)*np.exp(-(X/.7)**2))[...,None])*hx("#f2a066")*.6
def nuages():
    f=fbm(11,150,6);m=ss(.4,.72,f+.22*(Y+.1));om=np.clip((f-np.roll(np.roll(f,22,0),-16,1))*3.2+.5,0,1)
    ciel=cm(np.clip((Y+1)/2+(bruit(17,160)-.5)*.2,0,1),["#123a66","#2f73a8","#77b0c9","#f0c9a0"])
    n=cm(np.clip(om*.75+m*.25,0,1),["#59606f","#a7a3a5","#efd9c4","#fffaf0"]);im=ciel*(1-m[...,None])+n*m[...,None]
    s=np.exp(-(np.hypot(X-.55,Y-.75)/.8)**2);return im+s[...,None]*hx("#f08a45")*.32
def eclats():
    im=cm(.2+.6*n1(bruit(131,120)),["#6fa898","#94c6b4","#c3e3d3"]);rng=np.random.default_rng(7);d=Image.new('L',(S*2,S*2));q=ImageDraw.Draw(d)
    for i in range(1500):
        a=rng.random()*2*np.pi;r=rng.random()**1.25*1.35;l=rng.exponential(.05)*(.3+r);w=(rng.random()**4*13+1.5)*2;p=[((r+l*t)*np.cos(a)*S+S*.86,(r+l*t)*np.sin(a)*S+S*1.12) for t in(0,1)]
        q.line(p,fill=255,width=max(1,int(w*.5)));q.ellipse([p[1][0]-w,p[1][1]-w,p[1][0]+w,p[1][1]+w],fill=255)
    m=G(np.asarray(d.resize((S,S),Image.LANCZOS)).astype('f4')/255,3);h=np.clip((m-.36)*5,0,1);l,_=lumiere(G(m,1.5),7,[((-1,-1,.9),"#ffd9a8",9,.75)])
    om=np.roll(np.roll(h,5,0),4,1)*(1-h);im=im*(1-om[...,None]*.35);return melange(im,cm(n1(bruit(133,60)),["#cf3418","#ee5a29","#f8923f"])+l*.6,h)
def mercure():
    rng=np.random.default_rng(12);h=np.zeros((S,S),'f4');P=[(-.1,-.1,.3),(.18,.12,.24),(-.35,.25,.17),(.42,-.3,.15),(.05,.52,.14)]+[(rng.normal(0,.5),rng.normal(0,.5),rng.uniform(.025,.1)) for _ in range(38)]
    ux=X+(bruit(21,55)-.5)*.42;uy=Y+(bruit(22,55)-.5)*.42
    for x,y,r in P:h+=r*r/((ux-x)**2+(uy-y)**2+1e-3)
    m=ss(.92,1.06,G(h,1.5));z=1-np.exp(-np.maximum(h-.9,0)*.55);z=G(z,6)+.05*n1(bruit(23,60))
    l,nz=lumiere(z,210,[((-1,-1,.6),"#e9f1f5",5,1.1),((1,.7,.35),"#e8803e",4,.9),((.2,1,.3),"#4a7f92",5,.6),((-.4,-1,1.5),"#ffffff",34,1.1)])
    env=.5+.5*np.sin(nz*13+Y*4);l=l+(env**4*(1-nz))[...,None]*hx("#c9d6dc")*.75
    f=cm(np.clip(np.hypot(X,Y)*.7,0,1),["#1c2124","#0d1011","#060707"]);return f*(1-m[...,None])+np.clip(l+.02,0,1)*m[...,None]
def filaments():
    im=np.zeros((S,S,3),'f4');rng=np.random.default_rng(41);C=["#4a9be0","#8fd3e8","#f6b27a","#e8582a","#f7e6cf"]
    y=Y[:,0]
    for i in range(34):
        x0=rng.normal(0,.42);a=rng.uniform(.05,.3);f=rng.uniform(1.4,3);ph=rng.random()*6.3;x=x0*(.55+.45*np.cos(y*1.5))+a*np.sin(y*f+ph)*np.cos(y*1.2)+.05*np.sin(y*7+ph*2)
        d=np.abs(X-x[:,None])/np.sqrt(1+np.gradient(x,y)**2)[:,None];k=(.55+.45*np.sin(y*3+ph))*rng.uniform(.4,1)*np.clip(1.15-np.abs(y)**3,0,1)
        im+=((np.exp(-(d/.0045)**2)*.95+np.exp(-(d/.03)**2)*.2+np.exp(-(d/.14)**1.4)*.045)*k[:,None])[...,None]*hx(C[rng.integers(5)])
    return hx("#080a0c")+1-np.exp(-im*1.5)
def corail():
    im=cm(.15+.7*n1(bruit(121,150)),["#1f4d5e","#468f9b","#93c9c3"])
    for x,y,r,c in((-.55,-.42,.5,"#f2694a"),(.5,.52,.58,"#ef5a3c"),(.62,-.55,.4,"#f9b094"),(-.42,.62,.38,"#fbd0b0"),(.05,-.95,.26,"#15344a"),(-.98,.15,.3,"#15344a"),(.55,.5,.22,"#ffc46a")):
        h=np.exp(-(np.hypot(X-x+(bruit(122,80)-.5)*.3,Y-y+(bruit(123,80)-.5)*.3)/(r*.62))**2.4);im=melange(im,c,h)
    return im
def lagon():
    f=fbm(51,170,6);g=n1(tord(f,bruit(57,50),bruit(58,50),70));im=cm(np.clip(g,0,1),["#062a44","#0b4a69","#17869a","#6fcbbd","#e9dcb4","#c9a468","#6d7f45","#33532f"])
    l,_=lumiere(G(g,1.2),150,[((-1,-1,1.2),"#ffffff",1,1)]);t=ss(.56,.64,g)[...,None];im=im*(1-t*.55*(1-l*1.25));e=np.exp(-((g-.555)/.011)**2);im=im+e[...,None]*.5
    n=ss(.62,.9,fbm(61,120,5));return melange(im*(1-.35*np.roll(n,14,1)[...,None]),"#f7f6f0",n*.85)
def aurore():
    f=n1(tord(bruit(71,120),bruit(72,110),bruit(73,110),520));im=cm(np.clip((1-Y)/2*.75+(f-.5)*.3+.1,0,1),["#101015","#4a1c12","#d9642b","#efb27e","#b9c08c","#8fa07a"])
    b=n1(tord(bruit(75,75),bruit(76,90),bruit(77,90),420));m=ss(.5,.68,b);im=melange(im,"#07080e",m*.97);e=np.exp(-((b-.535)/.055)**2);return im*(1-e[...,None]*.55)+e[...,None]*hx("#2f6fe0")*.85
def orbe():
    im=cm(np.clip(np.hypot(X+.2,Y-.1)*.7+(bruit(81,120)-.5)*.3,0,1),["#3a2016","#1b1614","#0b1011"])
    def anneau(im,r,q,av):
        a=-.42;u=X*np.cos(a)+Y*np.sin(a);v=-X*np.sin(a)+Y*np.cos(a);d=np.abs(np.hypot(u,v/.3)-r)*.55;m=(np.exp(-(d/.007)**2)+.22*np.exp(-(d/.035)**2))*((v>0) if av else (v<=0))
        return im+(m*(.35+.65*(.5+.5*np.sin(np.arctan2(v,u)*2+q))))[...,None]*cm(np.clip(.5+u*.6,0,1),["#7fd0c4","#f3e6c8","#f28a42"])
    for r,q in((.66,0),(.8,1.6),(.96,3)):im=anneau(im,r,q,False)
    def boule(im,x,y,r,cols,s):
        a,b=(X-x)/r,(Y-y)/r;d2=a*a+b*b;z=np.sqrt(np.clip(1-d2,0,1));m=ss(1,1-.02/r*.45,np.sqrt(d2));w=n1(tord(bruit(s,70),bruit(s+1,60),bruit(s+2,60),420))
        l=np.clip(-.55*a-.6*b+.58*z,0,1);c=cm(np.clip(w*.65+l*.45-.1,0,1),cols)*(.18+1.05*l)[...,None]+((1-z)**3*np.clip(.6*a+.5*b+.35,0,1))[...,None]*hx("#ff9a4e")*1.1+(l**38)[...,None]*.9
        return im*(1-m[...,None])+c*m[...,None]
    im=boule(im,0,0,.47,["#0b2a30","#1f6f70","#7cc3ae","#f2dcae","#ef7b36"],83)
    for r,q in((.66,0),(.8,1.6),(.96,3)):im=anneau(im,r,q,True)
    im=boule(im,.62,-.5,.1,["#3a120a","#d8481f","#f7b063"],87);return boule(im,-.72,.2,.07,["#103036","#5fa99b","#e8efd2"],91)
def braises():
    h=fbm(101,120,5);v=np.abs(n1(tord(bruit(103,48),bruit(104,40),bruit(105,40),240))-.5);c=np.exp(-(v/.022)**2)+.35*np.exp(-(v/.075)**2);k=np.clip(n1(bruit(107,110)),0,1);l,_=lumiere(h,60,[((-1,-1,.8),"#7f8a88",3,.5)])
    im=hx("#0d0f10")+l*.55;return im+(c*k**1.2)[...,None]*cm(np.clip(c*k*1.15,0,1),["#5a1008","#d93a14","#ff8a30","#ffe9b0"])*1.25
def nacre():
    f=larg(3,48,210);f=MC(f,[yy+(bruit(5,150)-.5)*300,xx+(bruit(6,120)-.5)*430],order=1,mode='mirror');f=G(f,2)
    fin=MC(larg(8,9,170),[yy+(bruit(5,150)-.5)*300,xx+(bruit(6,120)-.5)*430],order=1,mode='mirror')
    ch=[]
    for d in(-.034,0,.04):
        s=(f*4.6+.25*fin+d)%1;ch.append(s**2.1*(1-ss(.93,1,s))+.16*np.exp(-((s-.35)/.09)**2))
    c=G(np.stack(ch,-1),(1.3,1.3,0));lum=n1(G(bruit(12,70),1))
    c=c*(.35+.9*lum[...,None]);film=.5+.5*np.cos(2*np.pi*(f[...,None]*3.2+lum[...,None]*1.3+np.array([0,.33,.62])))
    c=c*(.72+.42*film)+.03*film;g0=c.mean(-1,keepdims=True);c=g0+(c-g0)*np.array([.75,.42,.85]);c=np.clip(c*1.45+.02,0,1);a=np.clip(.2+c.max(-1)*1.25,0,1)
    return c,a
def fleur(n,rng,flou):
    v,u=np.mgrid[-1:1:n*1j,-1:1:n*1j].astype('f4');t=rng.random()*6.28;q=.55+.45*rng.random();b=rng.random()*6.28
    u,v=u*np.cos(b)+v*np.sin(b),(-u*np.sin(b)+v*np.cos(b))/q
    r=np.hypot(u,v);th=np.arctan2(v,u)+t;k=(th*5/(2*np.pi))%1-.5;ip=np.floor(th*5/(2*np.pi))
    bord=.9*np.clip(np.cos(k*np.pi*.93),0,1)**.42*(1-.13*np.exp(-(k/.07)**2))*(1+.07*np.sin(ip*2.4+t))
    m=ss(0,.05,bord-r);nerv=.5+.5*np.cos(k*46);ombre=ss(.1,.75,r)
    l=(.6+.42*ombre+.07*nerv*ombre)*(.8+.2*np.cos(ip*1.9+t))*(1-.35*np.exp(-((np.abs(k)-.5)/.06)**2))
    l=l*(1-.75*np.exp(-(r/.13)**2))
    for j in range(13):
        a=j*.483+t;rr=.2+.1*((j*7)%5)/5;l=np.maximum(l,.95*np.exp(-(np.hypot(u-rr*np.cos(a),v-rr*np.sin(a))/.028)**2))
    if flou:l=G(l*m,flou);m=G(m,flou);l=l/np.maximum(m,.02)
    return l,m
def fleurs():
    rng=np.random.default_rng(21);im=np.zeros((S,S),'f4')+.02;al=np.zeros((S,S),'f4')+.35
    amas=[(-.62,-.45),(-.3,-.78),(.42,-.7),(.72,-.2),(.62,.5),(.2,.82),(-.45,.68),(-.8,.18),(.05,-.55),(.4,.2)]
    # tiges fines
    t=Image.new('L',(S*2,S*2));q=ImageDraw.Draw(t)
    for (x,y),(z,w) in zip(amas,amas[1:]+amas[:1]):
        c=((x+z)*.36+rng.normal(0,.1),(y+w)*.36+rng.normal(0,.1));P=[(((1-s)**2*x+2*s*(1-s)*c[0]+s*s*z+1)*S,((1-s)**2*y+2*s*(1-s)*c[1]+s*s*w+1)*S) for s in np.linspace(0,1,40)];q.line(P,fill=120,width=4)
    tt=G(np.asarray(t.resize((S,S),Image.LANCZOS)).astype('f4')/255,.8);im=np.maximum(im,tt*.7);al=np.maximum(al,tt)
    for couche,(nb,t0,t1,fl,lum) in enumerate([(70,50,100,5,.36),(95,40,86,1.3,.72),(80,54,136,.5,1.08)]):
        for i in range(nb):
            cx,cy=amas[rng.integers(len(amas))];e=.17+.05*couche;x=int((cx+rng.normal(0,e)+1)*S/2);y=int((cy+rng.normal(0,e)+1)*S/2);n=int(rng.integers(t0,t1));l,m=fleur(n,rng,fl)
            x0,y0=x-n//2,y-n//2;a,b=max(0,x0),max(0,y0);c,d=min(S,x0+n),min(S,y0+n)
            if a>=c or b>=d:continue
            M=m[b-y0:d-y0,a-x0:c-x0]*.96;Lm=l[b-y0:d-y0,a-x0:c-x0]*lum*rng.uniform(.75,1.05);im[b:d,a:c]=im[b:d,a:c]*(1-M)+Lm*M;al[b:d,a:c]=np.maximum(al[b:d,a:c],M)
    im=np.clip(im,0,1);c=im[...,None]*np.array([.98,.985,1.]);return c,np.clip(al,0,1)

F=dict(lune=lune,nuages=nuages,eclats=eclats,mercure=mercure,filaments=filaments,corail=corail,lagon=lagon,aurore=aurore,orbe=orbe,braises=braises,fleurs=lambda:fleurs()[0]*np.array([1.02,.97,.95])+hx("#0b1413")*.9,nacre=lambda:nacre()[0]+hx("#0c1013"))
if __name__=='__main__':
    from PIL import ImageEnhance, ImageFilter
    sortie=pathlib.Path(__file__).resolve().parent.parent/'images'/'pochettes';sortie.mkdir(parents=True,exist_ok=True)
    for n in sys.argv[1:] or F:
        g=np.random.default_rng(1).normal(0,.032,(S,S,1));im=Image.fromarray((np.clip(F[n]()+g,0,1)*255).astype('u1')).resize((640,640),Image.LANCZOS)
        im.save(sortie/f'{n}.webp',quality=84,method=6)
        b=im.resize((160,160),Image.LANCZOS).filter(ImageFilter.GaussianBlur(7));b=ImageEnhance.Brightness(ImageEnhance.Color(b).enhance(1.35)).enhance(.5)
        b.save(sortie/f'{n}-bande.webp',quality=80,method=6)
