# affiche du menu, la nuit : repeint village.webp, le blé et le soldat, ajoute lune, étoiles, nuages et fenêtres
# python3 outils/affiche_nuit.py, depuis la racine du projet (numpy, scipy, Pillow)
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
D='assets/menu/';rg=np.random.default_rng(7)
LU=np.array([.3,.59,.11]);c=lambda *q:np.array(q)/255
def terre(a,sombre=c(17,25,48),clair=c(166,182,212),g=1.7,teinte=.2):
    L=(a*LU).sum(-1,keepdims=True);n=sombre+(clair-sombre)*np.clip(L,0,1)**g
    return np.clip(n+(a-L)*teinte*(.35+L),0,1)
im=Image.open(D+'village.webp').convert('RGB');a=np.asarray(im).astype(float)/255;H,W,_=a.shape
b=np.asarray(im.filter(ImageFilter.GaussianBlur(2.2))).astype(float)/255
Y,X=np.mgrid[:H,:W]
def poly(l):
    m=Image.new('L',(W,H),0);ImageDraw.Draw(m).polygon(l,fill=255);return np.asarray(m)>0
clocher=poly([(1677,108),(1682,140),(1806,350),(1792,362),(1794,700),(1590,700),(1590,390),(1575,384),(1580,370),(1672,140)])
md=np.asarray(im.filter(ImageFilter.MedianFilter(7))).astype(float)/255
teal,creme=c(147,173,167),c(214,211,192);ax=creme-teal;pr=((md-teal)@ax)/(ax@ax);loin=np.abs(md-teal-pr[...,None]*ax).sum(-1)
ciel=((Y<488)|((Y<600)&(loin<.052)&(pr>.55)))&~clocher&~((X>1790)&(Y>533))&~((X>2345)&(Y>486))
from scipy import ndimage as nd
lab,k=nd.label(ciel);ciel=lab==lab[5,5]
trous=nd.binary_fill_holes(ciel)&~ciel;lab,k=nd.label(trous);t=nd.sum(trous,lab,range(1,k+1));ciel|=np.isin(lab,1+np.flatnonzero(t<60))
s=np.clip(((a-teal)*ax).sum(-1)/(ax@ax),0,1)[...,None]
haut,bas=c(23,34,68),c(92,117,164);nuit=haut+(bas-haut)*s
pierre=clocher
n=np.where(pierre[...,None],terre(a,clair=c(168,184,216),g=1.9,teinte=.12),terre(a,clair=c(104,126,172),g=1.5,teinte=.05)*.8+c(62,82,128)*.2);n[ciel]=nuit[ciel]
# lune : pochoir et grain, comme le reste de l'affiche
cx,cy,R=1946,212,80;r=np.hypot(X-cx,Y-cy);g=rg.random((H,W))
halo=np.clip(1-(r-R)/250,0,1)**2.2;m=ciel&(g<halo*.62)&(r>R);n[m]=n[m]*.45+c(196,205,214)*.55
halo2=ciel&(r>R)&(r<R+9)&(g<.5);n[halo2]=c(150,168,196)
bord=R*(1+.010*np.sin(np.arctan2(Y-cy,X-cx)*7+1)+.008*np.sin(np.arctan2(Y-cy,X-cx)*13));disc=r<bord
lune=np.broadcast_to(c(243,235,211),a.shape).copy()
for (x,y,p,q) in [(-27,-20,27,23),(6,-32,17,14),(24,-14,20,16),(43,-5,12,13),(-40,8,17,27),(-14,30,13,11),(48,-30,10,8)]:
    e=np.hypot((X-cx-x)/p,(Y-cy-y)/q)+.10*np.sin((X+y*3)*.13)*np.sin((Y+x*5)*.15);k=e<1;k2=(e<1.18)&(g<.35);lune[k|k2]=c(206,203,190)
omb=(np.hypot(X-cx+16,Y-cy+14)>R*1.02)&(g<.42);lune[omb]=c(218,211,190)
n[disc&~clocher]=lune[disc&~clocher]
# étoiles découpées
dr=Image.new('L',(W*2,H*2),0);d=ImageDraw.Draw(dr)
for i in range(150):
    x,y=rg.uniform(0,W),rg.uniform(0,430)**1.0;t=rg.choice([1.3,1.8,2.6,4.2],p=[.45,.33,.17,.05])*(1-.35*y/430)
    # ni contre la lune, ni sous les textes du haut
    if np.hypot(x-cx,y-cy)<R+45 or y<78:continue
    l=[(2*(x+t*np.cos(q)*rg.uniform(.8,1.25)),2*(y+t*np.sin(q)*rg.uniform(.8,1.25))) for q in np.linspace(0,6.283,7)[:-1]+rg.uniform(0,1)]
    d.polygon(l,fill=int(rg.uniform(150,255)))
e=(np.asarray(dr.resize((W,H),Image.LANCZOS)).astype(float)/255)[...,None]*ciel[...,None];n=n*(1-e)+c(240,232,208)*e
# deux nuages de papier qui passent devant
def nuage(l,col,seuil=.0):
    m=np.asarray(Image.fromarray((poly(l)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(7))).astype(float)/255
    k=(m>g*.8+.1)&(ciel|disc)&~clocher;n[k]=n[k]*.12+np.array(col)*.88
nuage([(1812,262),(1880,250),(1925,258),(1990,240),(2060,252),(2150,246),(2240,262),(2170,276),(2060,280),(1960,286),(1870,280)],c(60,80,126))
nuage([(2020,200),(2080,188),(2150,194),(2230,186),(2330,200),(2260,212),(2140,214),(2060,212)],c(48,66,110))
nuage([(1080,330),(1190,316),(1290,322),(1400,308),(1530,322),(1580,330),(1460,344),(1300,348),(1170,344)],c(70,92,138))
# fenêtres allumées
for (x0,y0,x1,y1) in [(1641,377,1678,434),(1709,376,1746,433),(1683,489,1707,523),(1685,581,1709,615),(1020,645,1037,660)]:
    z=n[y0:y1,x0:x1];o=a[y0:y1,x0:x1];k=((o*LU).sum(-1)<.72);
    v=np.linspace(0,1,y1-y0)[:,None,None];w=(c(255,214,128)*(1-v)+c(236,142,66)*v)*np.ones((1,x1-x0,1));z[k]=w[k]
Image.fromarray((np.clip(n,0,1)*255+.5).astype('uint8')).save(D+'village-nuit.webp',quality=80,method=6)
for f,k in [('ble1',dict(clair=c(150,166,196),teinte=.05,g=1.9)),('ble2',dict(clair=c(158,172,198),teinte=.07,g=1.8)),('ble3',dict(clair=c(170,180,200),teinte=.10,g=1.7)),('soldat',dict(sombre=c(12,18,36),clair=c(176,190,216),teinte=.34,g=1.25))]:
    q=Image.open(D+f+'.webp').convert('RGBA');z=np.asarray(q).astype(float)/255;o=terre(z[...,:3],**k);
    Image.fromarray((np.dstack([o,z[...,3]])*255+.5).astype('uint8')).save(D+f+'-nuit.webp',quality=80,method=6)
