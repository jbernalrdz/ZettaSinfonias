# Esqueleto sencillo hecho a mano para el modelo de Zetta. Coordenadas: x derecha, u arriba, d hacia la cámara
from ren import *
import scipy.sparse as sp
Q=np.stack([V[:,0],V[:,2],-V[:,1]],1).astype('f4')
J={'hips':(0,.2,.05),'spine':(0,.28,.05),'chest':(0,.40,.05),'neck':(0,.585,.05),'head':(0,.64,.05),
 'shL':(-.128,.485,.045),'elL':(-.285,.315,.05),'wrL':(-.415,.15,.055),'shR':(.128,.485,.045),'elR':(.285,.315,.05),'wrR':(.415,.15,.055),
 'thL':(-.085,.13,.05),'knL':(-.1,-.29,.06),'anL':(-.105,-.76,.045),'thR':(.085,.13,.05),'knR':(.1,-.29,.06),'anR':(.105,-.76,.045)}
J={k:np.array(v,'f4') for k,v in J.items()}
BN=['hips','spine','chest','head','uaL','faL','haL','uaR','faR','haR','thL','shL_','ftL','thR','shR_','ftR','hair','skirt','ribL','ribR'];ix={b:i for i,b in enumerate(BN)}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pesos():
    if os.path.exists(B+'w.npy'): return np.load(B+'w.npy')
    x,u,d=Q.T;n=len(Q);W=np.zeros((n,len(BN)),'f4')
    vc=np.zeros((n,3),'f4');uv=UV.reshape(-1,3,2)
    for k in range(3):
        a=np.clip((uv[:,k,0]*2048).astype(int),0,2047);b=np.clip(((1-uv[:,k,1])*2048).astype(int),0,2047);vc[F[:,k]]=T[b,a]
    b_,g_,r_=vc.T;sat=(vc.max(1)-vc.min(1))/(vc.max(1)+1);piel=(r_>g_+12)&(g_>b_-4)&(r_>150)
    # tronco y cabeza por altura
    a1=ss(.21,.29,u);a2=ss(.32,.42,u);a3=ss(.57,.64,u)
    W[:,0]=1-a1;W[:,1]=a1*(1-a2);W[:,2]=a1*a2*(1-a3);W[:,3]=a3
    # brazos: la manga y el pelo se separan por distancia sobre la malla
    import scipy.sparse.csgraph as cg
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);G=sp.csr_matrix((np.linalg.norm(Q[e[:,0]]-Q[e[:,1]],axis=1)+1e-6,(e[:,0],e[:,1])),(n,n))
    ra=np.zeros(n,bool)
    for S,R in(('shL','wrL'),('shR','wrR')):
        D=(J[R]-J[S]);D/=np.linalg.norm(D);t=(Q-J[S])@D;ra|=(np.linalg.norm((Q-J[S])-t[:,None]*D,axis=1)<.12)&(t>.06)
    zo=(np.abs(x)>.12)&(u<.5)&(u>-.1);sa=np.where(zo&ra&(d>.02))[0];sh=np.where((d<-.05)&(u>.19)&(u<.6)&(sat<.16))[0]
    da=cg.dijkstra(G,False,sa,min_only=True,limit=.25);dh=cg.dijkstra(G,False,sh,min_only=True,limit=.25);cerca=da<dh
    arm=np.zeros(n,bool)
    for s,(S,E_,R),(ua,fa,ha) in((-1,('shL','elL','wrL'),('uaL','faL','haL')),(1,('shR','elR','wrR'),('uaR','faR','haR'))):
        s0,e,w=J[S],J[E_],J[R];D=(w-s0)/np.linalg.norm(w-s0);t=(Q-s0)@D;r=np.linalg.norm((Q-s0)-t[:,None]*D,axis=1);te=(e-s0)@D;tw=(w-s0)@D
        m=(x*s>.07)&(t>-.04)&((r<np.where(t<.06,.075,.105))|(cerca&(t>.08)&(r<.15)&(u>.02)))&(d>-.05)&((d>.02)|(t<.05)|cerca)&(u<.56)&~((x*s<.118)&(u<.452))&~((x*s<.135)&(u<.42));arm|=m&(t>.03)
        k=ss(-.035,.05,t)*m;b1=ss(te-.045,te+.045,t);b2=ss(tw-.02,tw+.025,t)
        W*=(1-k)[:,None];W[:,ix[ua]]+=k*(1-b1);W[:,ix[fa]]+=k*b1*(1-b2);W[:,ix[ha]]+=k*b1*b2
    # piernas, falda y listones
    for s,(H,K,A),(th,sh,ft,rb) in((-1,('thL','knL','anL'),('thL','shL_','ftL','ribL')),(1,('thR','knR','anR'),('thR','shR_','ftR','ribR'))):
        h,k_,a=J[H],J[K],J[A];lado=(x*s>=0)&(u<.2)&~arm
        ax=np.where(u>k_[1],h[0]+(k_[0]-h[0])*np.clip((h[1]-u)/(h[1]-k_[1]),0,1),k_[0]+(a[0]-k_[0])*np.clip((k_[1]-u)/(k_[1]-a[1]),0,1))
        r=np.hypot(x-ax,d-.055);tela=lado&(((u>-.36)&(r>.082)&~piel)|((u>.0)&~piel)|((np.abs(x)>np.where(u<-.38,.232,.2))&(u>-.56)))
        pierna=lado&~tela
        b0=ss(.17,.06,u);b1=ss(k_[1]+.05,k_[1]-.05,u);b2=ss(a[1]+.05,a[1]-.03,u)
        i=pierna;W[i]=0;W[i,0]=(1-b0)[i];W[i,ix[th]]=(b0*(1-b1))[i];W[i,ix[sh]]=(b0*b1*(1-b2))[i];W[i,ix[ft]]=(b0*b1*b2)[i]
        i=tela;W[i]=0;c=ss(.2,.08,u);e=ss(.03,-.1,u);W[i,0]=(1-c)[i];W[i,ix['skirt']]=(c*(1-e)*.7)[i];W[i,ix[th]]=(c*(1-e)*.3)[i];W[i,ix[rb]]=(c*e)[i]
    # pelo largo
    pe=(d<.02)&(u>.19)&(u<.75)&~arm&(sat<.16)&~piel&((d<-.03)|((np.abs(x)>.1)&~cerca));k=ss(.72,.52,u);W[pe]=0;W[pe,3]=(1-k)[pe];W[pe,ix['hair']]=k[pe];W0=W.copy()
    # suavizar sobre la malla
    cl=np.zeros(n,'u1');cl[arm]=1;cl[pe]=2;np.save(B+'cl.npy',cl)
    q=cl[F];FF=F[~(((q==1).any(1))&((q==2).any(1)))]
    e=np.concatenate([FF[:,[0,1]],FF[:,[1,2]],FF[:,[2,0]]]);A=sp.csr_matrix((np.ones(len(e),'f4'),(e[:,0],e[:,1])),(n,n));A=A+A.T;A=sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel())).astype('f4')@A
    for _ in range(60): W=.15*W+.85*(A@W);W[W.sum(1)<.1]=W0[W.sum(1)<.1]
    W/=W.sum(1,keepdims=True);np.save(B+'w.npy',W);np.save(B+'w0.npy',W0.argmax(1).astype('u1'));return W
W=pesos();_q=np.load(B+'cl.npy')[F];_k=~(((_q==1).any(1))&((_q==2).any(1)));import ren;ren.F=np.ascontiguousarray(F[_k]);ren.UV=np.ascontiguousarray(UV[_k])
E1=[np.linalg.norm(Q[ren.F[:,a]]-Q[ren.F[:,b]],axis=1) for a,b in((0,1),(1,2),(2,0))];E0=np.maximum(np.maximum(E1[0],E1[1]),E1[2]);F1,UV1=ren.F,ren.UV
def rot(ax,a):
    ax=np.array(ax,float)/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def lleva(a,b): # giro mínimo de a hacia b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;n=np.linalg.norm(v);return np.eye(3) if n<1e-6 else rot(v,np.arctan2(n,c))
RX,RY,RZ=(lambda a:rot((1,0,0),a)),(lambda a:rot((0,1,0),a)),(lambda a:rot((0,0,1),a))
def dirb(s,ang,fr=0): # dirección de un brazo: 0 abajo, 90 afuera, 180 arriba; fr hacia el frente
    a=np.radians(ang);f=np.radians(fr);v=np.array([s*np.sin(a),-np.cos(a),0])*np.cos(f);v[2]=np.sin(f);return v
def arma(p):
    """p: hip(mov), hr(giro), sp, ch, hd giros locales; aL/aR=(dir sup, dir ante, giro mano); fL/fR=(pie, giro); hair,rib giros"""
    M={};pos={}
    def pon(b,R,j,jw):M[b]=(R,jw-R@j)
    jh=J['hips']+p['hip'];Rh=p['hr'];pon('hips',Rh,J['hips'],jh);at=lambda b,j:M[b][0]@j+M[b][1]
    Rs=Rh@p['sp'];pon('spine',Rs,J['spine'],at('hips',J['spine']));Rc=Rs@p['ch'];pon('chest',Rc,J['chest'],at('spine',J['chest']))
    Rd=Rc@p['hd'];pon('head',Rd,J['neck'],at('chest',J['neck']))
    for l in 'LR':
        a,b,h=p['a'+l];r1=J['el'+l]-J['sh'+l];r2=J['wr'+l]-J['el'+l]
        R1=Rc@lleva(r1,a);pon('ua'+l,R1,J['sh'+l],at('chest',J['sh'+l]));R2=Rc@lleva(R1.T@R1@(Rc.T@R1@r2),b)@(Rc.T@R1);pon('fa'+l,R2,J['el'+l],at('ua'+l,J['el'+l]));pon('ha'+l,R2@h,J['wr'+l],at('fa'+l,J['wr'+l]))
        H=at('hips',J['th'+l]);ft,Rf=p['f'+l];A=J['an'+l]+ft;d=A-H;l1=np.linalg.norm(J['kn'+l]-J['th'+l]);l2=np.linalg.norm(J['an'+l]-J['kn'+l]);D=min(np.linalg.norm(d),(l1+l2)*.9995);d=d/np.linalg.norm(d)
        fw=Rh@RY(0)@np.array([(-.25 if l=='L' else .25),0,1.]);fw-=d*(fw@d);fw/=np.linalg.norm(fw);c=(l1*l1+D*D-l2*l2)/(2*l1*D);K=H+d*c*l1+fw*np.sqrt(max(0,1-c*c))*l1;A=H+d*D
        # base con eje de rodilla para que no se tuerza
        def base(v,f):v=v/np.linalg.norm(v);f=f-v*(f@v);f/=np.linalg.norm(f);return np.stack([np.cross(v,f),v,f],1)
        f0=np.array([(-.25 if l=='L' else .25),0,1.])
        pon('th'+l,base(K-H,fw)@base(J['kn'+l]-J['th'+l],f0).T,J['th'+l],H);pon('sh'+l+'_',base(A-K,fw)@base(J['an'+l]-J['kn'+l],f0).T,J['kn'+l],K);pon('ft'+l,Rf,J['an'+l],A)
    pon('hair',p['hair'],J['head'],at('head',J['head']));pon('skirt',Rh@p['sk'],J['hips'],jh)
    for l,s in(('L',-1),('R',1)):j=np.array([s*.17,.05,.03]);pon('rib'+l,Rh@p['rb'],j,at('skirt',j))
    return M
def deforma(M,N):
    P=np.zeros_like(Q);n=np.zeros_like(Q)
    for b,(R,t) in M.items():
        w=W[:,ix[b],None];P+=w*(Q@R.T.astype('f4')+t.astype('f4'));n+=w*(N@R.T.astype('f4'))
    return P,n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
N0=normales(V);N0=np.stack([N0[:,0],N0[:,2],-N0[:,1]],1).astype('f4')
def corta(P): # quita triángulos que se estiran como chicle
    e=np.zeros(len(F1),'f4')
    for a,b in((0,1),(1,2),(2,0)): e=np.maximum(e,np.linalg.norm(P[F1[:,a]]-P[F1[:,b]],axis=1))
    k=e<np.maximum(E0*5,.009);ren.F=np.ascontiguousarray(F1[k]);ren.UV=np.ascontiguousarray(UV1[k])
def pinta(P,n,w=640,h=960,esc=None,uc=.02,toon=True,xc=0):
    corta(P);s2=2;S=(esc or h/2.25)*s2;Wd,Hd=w*s2,h*s2;X=np.stack([Wd/2+(P[:,0]-xc)*S,Hd/2-(P[:,1]-uc)*S,P[:,2]*S],1);C,No,Z=cap(X,n,Wd,Hd);m=Z>-1e8
    No/=np.linalg.norm(No,axis=2,keepdims=True)+1e-9;l=No@np.array([-.42,.55,.72],'f4');c=C.astype('f4')/255
    if toon:
        k=np.clip((l-.18)/.16,0,1)[...,None];som=c**1.25*np.array([.98,.80,.80],'f4');im=c*1.06*k+som*(1-k) # sombra violeta en BGR
        rim=np.clip((1-No[...,2]-.62)/.2,0,1)*np.clip(No[...,1]*.5+.6,0,1);im=im+rim[...,None]*np.array([.22,.2,.14],'f4')
        br=np.clip((No@np.array([-.25,.5,.83],'f4')-.965)/.02,0,1)[...,None]*.10;im+=br
        z=np.where(m,Z,-400.);e=np.zeros_like(z)
        for dy,dx in((0,1),(1,0),(1,1),(1,-1)):q=np.roll(z,(dy,dx),(0,1));e=np.maximum(e,np.abs(z-q))
        e=np.clip((e-S*.016)/(S*.02),0,1)*m;e=cv2.dilate(e.astype('f4'),np.ones((2,2)));im=im*(1-.72*e[...,None])+np.array([.36,.16,.25],'f4')*.72*e[...,None]
    else: im=c*(.62+.5*np.clip(l,0,1))[...,None]
    o=np.dstack([np.clip(im,0,1)*m[...,None],m.astype('f4')]);o=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA);return o # premultiplicado
