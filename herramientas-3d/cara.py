# Expresiones de Zetta: se pintan de frente y se pasan a la textura del modelo
import ren,os
from ren import *
TS=4096;R=2048;ES=R/.30
def frente():
    Q=np.stack([V[:,0],V[:,2],-V[:,1]],1).astype('f4');N=normales(V);N=np.stack([N[:,0],N[:,2],-N[:,1]],1).astype('f4')
    P=np.stack([R/2+Q[:,0]*ES,R/2-(Q[:,1]-.72)*ES,Q[:,2]*ES],1);C,No,Z=cap(P,N,R,R);return Q,N,C,Z
def bez(p,n=160): t=np.linspace(0,1,n)[:,None];a,b,c=[np.array(q,float) for q in p];return (1-t)**2*a+2*t*(1-t)*b+t*t*c
S=2 # las coordenadas de dibujo van en 1024; lienzo a 2048, dibujado al doble
class Capa:
    def __init__(s): s.c=np.zeros((R,R,3),'f4');s.a=np.zeros((R,R),'f4')
    def _pon(s,m,rgb,op=1): m=cv2.resize(m,(R,R),interpolation=cv2.INTER_AREA).astype('f4')/255*op;s.c=s.c*(1-m[...,None])+np.array(rgb[::-1],'f4')*m[...,None];s.a=s.a+m*(1-s.a)
    def trazo(s,p,w,rgb,op=1,pun=(.15,.15)):
        m=np.zeros((R*2,R*2),'u1');q=bez(p)*4;t=np.linspace(0,1,len(q));g=np.minimum(np.clip(pun[0]+(1-pun[0])*np.sin(np.pi*np.clip(t*1.0,0,1))**.6,0,1),1)
        for (x,y),k in zip(q,g): cv2.circle(m,(int(x*16),int(y*16)),int(max(.8,w*2*k)*16),255,-1,cv2.LINE_AA,4)
        s._pon(m,rgb,op)
    def forma(s,pts,rgb,op=1,blur=0):
        m=np.zeros((R*2,R*2),'u1');cv2.fillPoly(m,[np.round(np.array(pts)*4*16).astype(int)],255,cv2.LINE_AA,4)
        if blur: m=cv2.GaussianBlur(m,(0,0),blur*4)
        s._pon(m,rgb,op)
    def espejo(s): # copia el ojo izquierdo al derecho
        c,a=s.c[:,::-1],s.a[:,::-1];s.c=s.c*1+c*(1-s.a[...,None])*(a[...,None]>0);s.a=np.maximum(s.a,a)
PEST=(58,28,44);LINEA=(120,62,70)
yy,xx=np.mgrid[0:R,0:R].astype('f4')/2
def limpia(C,m): # piel lisa donde había ojo o boca
    k=cv2.resize(C,(512,512),interpolation=cv2.INTER_AREA).astype('f4');mm=cv2.dilate(cv2.resize(m.astype('u1'),(512,512)),np.ones((3,3)))>0;no=cv2.dilate(((k[...,2]-k[...,0]<22)|(k[...,2]<222)).astype('u1'),np.ones((7,7)))>0;mm|=no;x=k.copy();x[mm]=k[~mm&(np.abs(np.arange(512)[:,None]-300)<70)&(np.abs(np.arange(512)[None]-256)<100)].mean(0)
    for r in (24,12,6,3,1.5):
        for _ in range(60): b=cv2.GaussianBlur(x,(0,0),r);x[mm]=b[mm]
    return cv2.resize(x,(R,R),interpolation=cv2.INTER_CUBIC)
def ojoM(): # zona del ojo izquierdo, sin el mechón de pelo
    borde=np.interp(yy,[455,505,560,612,668],[262,234,247,264,300])
    return (((xx-341)/112)**2+((yy-545)/84)**2<1)&(xx>borde+1)&(yy>474)
def suave(m,r=3): return cv2.GaussianBlur(m.astype('f4'),(0,0),r)
def expres(C):
    e1=ojoM();e2=e1[:,::-1];bo=((xx-512)/80)**2+((yy-768)/30)**2<1;piel=limpia(C,e1|e2|bo);B0=C.astype('f4')
    def tapa(I,m,r=2): k=suave(m,r)[...,None];k=np.where(m[...,None],k,0);return I*(1-k)+piel*k
    def pon(I,c): return I*(1-c.a[...,None])+np.where(c.a[...,None]>0,c.c,0)
    def cerrado(lado='ambos'):
        c=Capa();c.trazo([(262,548),(345,606),(430,546)],10.5,PEST);c.trazo([(268,556),(256,566),(244,570)],6,PEST);c.trazo([(284,568),(275,582),(263,590)],5.5,PEST);c.trazo([(306,577),(301,591),(293,601)],5,PEST);c.trazo([(280,520),(345,560),(416,520)],1.7,(196,130,122),.8);return c
    def feliz_o():
        c=Capa();c.trazo([(258,576),(346,474),(431,574)],11.5,PEST);c.trazo([(262,566),(252,566),(241,560)],6.5,PEST);c.trazo([(276,548),(264,545),(254,536)],5.5,PEST);return c
    def rubor(op=.5):
        c=Capa();a=np.linspace(0,2*np.pi,50);c.forma(np.stack([322+52*np.cos(a),640+20*np.sin(a)],1),(255,120,130),op,9)
        for k in(-22,0,22): c.trazo([(318+k+6,632),(318+k,640),(318+k-6,648)],1.7,(232,96,110),.75)
        c.espejo();return c
    def boca(tipo):
        c=Capa()
        if tipo=='sonrisa': c.trazo([(452,750),(512,800),(572,750)],5.2,LINEA);c.trazo([(494,790),(512,796),(530,790)],1.6,(214,140,134),.7);return c
        if tipo=='triste': c.trazo([(474,782),(512,756),(550,782)],5.2,LINEA);c.trazo([(497,796),(512,800),(527,796)],1.6,(214,140,134),.6);return c
        if tipo=='grande': up=[(446,748),(512,768),(578,748)];lo=[(578,748),(512,884),(446,748)]
        if tipo=='canta': up=[(470,754),(512,740),(554,754)];lo=[(554,754),(512,884),(470,754)]
        if tipo=='o': up=[(488,768),(512,738),(536,768)];lo=[(536,768),(512,818),(488,768)]
        F_=np.concatenate([bez(up),bez(lo)]);c.forma(F_,(128,34,52));base=c.a.copy()
        d=Capa();a=np.linspace(0,2*np.pi,60);ly=bez(lo)[80][1];an=(F_[:,0].max()-F_[:,0].min())/2;d.forma(np.stack([512+an*.62*np.cos(a),ly-2+an*.36*np.sin(a)],1),(244,128,138))
        if tipo!='o':
            u=bez(up);q=u[14:-14];d.forma(np.concatenate([q,(q+[0,9.5 if tipo=='grande' else 8])[::-1]]),(255,250,250))
        d.a*=base;c.c=c.c*(1-d.a[...,None])+d.c*d.a[...,None];c.trazo(up,4.6,LINEA,pun=(.5,.5));c.trazo(lo,3.6,LINEA,pun=(.4,.4));return c
    esp=lambda c:(c.espejo(),c)[1]
    sin_ojos=lambda I:tapa(tapa(I,e1),e2);sin_boca=lambda I:tapa(I,bo,3);X={'normal':B0}
    X['parpadeo']=pon(sin_ojos(B0),esp(cerrado()))
    X['sonrisa']=pon(sin_boca(B0),boca('sonrisa'))
    X['feliz']=pon(pon(pon(sin_ojos(sin_boca(B0)),rubor()),esp(feliz_o())),boca('grande'))
    X['canta']=pon(sin_boca(B0),boca('canta'));X['canta_o']=pon(sin_boca(B0),boca('o'))
    X['guino']=pon(pon(pon(tapa(sin_boca(B0),e1),rubor(.35)),feliz_o()),boca('grande'))
    # triste: párpado caído
    lid=[(238,556),(318,496),(436,522)];cur=bez(lid);yl=np.interp(xx,cur[:,0],cur[:,1]);p=e1&(yy<yl);I=tapa(tapa(sin_boca(B0),p,.8),p[:,::-1],.8);c=Capa();c.trazo(lid,10,PEST);c.trazo([(262,520),(330,478),(420,496)],1.7,(196,130,122),.8);X['triste']=pon(pon(I,esp(c)),boca('triste'))
    # llorando: ojos apretados, cejas de pena, boca temblando y chorros de lágrimas (dos cuadros)
    for kk in(0,1):
        I=pon(sin_ojos(sin_boca(B0)),rubor(.45));c=Capa();c.trazo([(252,556),(338,596),(428,528)],11,PEST);c.trazo([(262,572),(250,584),(240,588)],5.5,PEST);c.trazo([(288,586),(280,600),(270,608)],5,PEST);pass
        for q,(x0_,w_) in enumerate(((322,34),)): # chorro por la mejilla
            y=np.linspace(566+q*4,742-q*34,26);x=x0_+(y-560)*(-.05 if q==0 else -.16)+3.2*np.sin(y*.085+kk*2.6+q);wd=w_*(.55+.45*np.sin(np.linspace(.35,2.6,26)))+1.6*np.sin(y*.11+kk*3);L_=np.concatenate([np.stack([x-wd,y],1),np.stack([x+wd,y],1)[::-1]]);c.forma(L_,(104,186,244),.95);c.forma(np.concatenate([np.stack([x-wd*.62,y],1),np.stack([x+wd*.62,y],1)[::-1]]),(196,236,255),.95);c.forma(np.concatenate([np.stack([x-wd*.42,y],1),np.stack([x-wd*.12,y],1)[::-1]]),(255,255,255),.95)
        c.espejo();I=pon(I,c);d=Capa();h=kk*5;xs=np.linspace(446,578,40);up=np.stack([xs,756-17*np.sin(np.linspace(0,np.pi,40))+2.6*np.sin(np.linspace(0,5*np.pi,40)+kk*2)],1);lo=np.stack([xs,782+(26+h)*np.sin(np.linspace(0,np.pi,40))+3*np.sin(np.linspace(0,5*np.pi,40)+1+kk*2)],1);d.forma(np.concatenate([up,lo[::-1]]),(128,34,52));d.forma(np.concatenate([lo[8:-8]-[0,9],lo[8:-8][::-1]]),(244,128,138))
        for a_ in(up,lo):
            for j_ in range(0,38,2): d.trazo([a_[j_],a_[j_+1],a_[min(39,j_+2)]],3.4,LINEA,pun=(1,1))
        X['llora' if kk==0 else 'llora2']=pon(I,d)
    return {k:np.clip(v,0,255).astype('u1') for k,v in X.items()},e1|e2,bo
def texturas():
    f=B+'expr.npz'
    if os.path.exists(f): d=np.load(f);return {k:d[k] for k in d.files}
    Q,N,C,Z=frente();X,_,_=expres(C);T4=cv2.resize(T,(TS,TS),interpolation=cv2.INTER_CUBIC)
    q=Q[F];c=q.mean(1);k=np.where((c[:,1]>.60)&(c[:,1]<.80)&(np.abs(c[:,0])<.10)&(c[:,2]>.05))[0]
    u=UV[k].reshape(-1,2);P=np.stack([u[:,0]*TS,(1-u[:,1])*TS,np.zeros(len(u))],1).astype('f4');A=np.ascontiguousarray(q[k].reshape(-1,3).astype('f4'));f2=np.arange(len(u),dtype='i4').reshape(-1,3).copy()
    Cc=np.zeros((TS,TS,3),'u1');Po=np.zeros((TS,TS,3),'f4');Zz=np.full((TS,TS),-1e9,'f4');uv0=np.zeros((len(k),6),'f4')
    L.ras(len(f2),p(f2),p(P),p(A),p(uv0),p(T),T.shape[0],TS,TS,p(Cc),p(Po),p(Zz));m=Zz>-1e8
    px=(R/2+Po[...,0]*ES);py=(R/2-(Po[...,1]-.72)*ES);zi=cv2.remap(Z,px,py,cv2.INTER_NEAREST);m&=np.abs(zi-Po[...,2]*ES)<.004*ES
    m=m.astype('f4');ys,xs=np.where(m>0);print('zona',xs.min(),xs.max(),ys.min(),ys.max(),len(xs));sal={}
    for n,I in X.items():
        dif=(np.abs(I.astype(int)-X['normal']).max(2)>1).astype('f4');dif=cv2.dilate(dif,np.ones((3,3)));a=cv2.remap(dif,px,py,cv2.INTER_LINEAR)*m;D=cv2.remap(I,px,py,cv2.INTER_AREA if False else cv2.INTER_LINEAR)
        k_=a>.01
        # margen para que no se noten costuras
        o=T4.copy();o[k_]=D[k_]
        w=k_.astype('f4');s=cv2.blur(o*w[...,None].astype('f4'),(7,7));sw=cv2.blur(w,(7,7));borde=(sw>0)&(m==0)&(Zz<-1e8);o[borde]=np.clip(s[borde]/sw[borde][:,None],0,255);sal[n]=o
    np.savez(f,**sal);return sal
if __name__=='__main__':
    Q,N,C,Z=frente();X,a,b=expres(C);cv2.imwrite('ex.png',np.vstack([np.hstack([cv2.resize(X[k][380*2:860*2,190*2:834*2],(480,358),interpolation=cv2.INTER_AREA) for k in g]) for g in(['normal','parpadeo','sonrisa','feliz'],['canta','canta_o','guino','triste'])]))
