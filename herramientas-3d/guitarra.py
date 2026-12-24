# Solo de Rondo Riot: guitarra de aire. 16 pulsos a 120 bpm (8 s), en bucle
from llora import *
hz=float(BASE[I_('Hips')][1,3])
def pulso(q,n=1): return (.5+.5*np.cos(2*np.pi*q/n))
def ven(q,a,b,s=.6): return ss(a-s,a+s*.3,q)*(1-ss(b-s,b+s*.3,q))
def solo(q):
    """q: pulso 0..16"""
    q=q%16;g=pulso(q)**2;atras=ven(q,4,8)+ven(q,20,24);cabeceo=ven(q,8,12);M={};R0=BASE[I_('Hips')][:3,:3]
    aspa=ss(12,15.9,q);lado=np.sin(2*np.pi*q/4)          # se mece cada 4 pulsos
    al=ven(q,12.2,15.6,.5)                                    # remolino del brazo
    M[I_('SmartRigArmature')]=BASE[I_('SmartRigArmature')]
    hp=np.array([.045*lado+.05*atras,hz-.085-.030*g-.03*atras-.02*cabeceo,.02+.05*atras-.03*cabeceo]);gy=-.32+.10*lado
    M[I_('Hips')]=RT(ry(gy)@rz(-.07*lado)@rx(-.10*atras+.10*cabeceo)@R0,hp)
    def hijo(n,G=np.eye(3)): b=I_(n);X=M[m.pad[b]]@LOC[b];X[:3,:3]=G@X[:3,:3];M[b]=X;return X
    ej=ry(gy)@np.array([1.,0,0]);inc=.0-.42*atras+(.20+.14*g)*cabeceo+.05*g
    hijo('Spine2',rota(ej,inc)@rz(.05*lado+.06));hijo('Neck',rota(ej,-.35*inc))
    hijo('Head',ry(.22+.10*lado)@rota(ej,.05+.16*g*(1-atras)-.04*atras+(.24*g-.16)*cabeceo-.22*(1-cabeceo)-.10*al)@rz(-.10*lado))
    for l,s in(('Left',1),('Right',-1)):
        a=I_(l+'UpLeg');k=I_(l+'Leg');f=I_(l+'Foot');H=(M[I_('Hips')]@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[f][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1);p0=np.array([0,0,1.])
        A=np.array([s*.215,b2[1],(.09 if s>0 else -.05)]);v=.30 if s>0 else -.42;p1=np.array([np.sin(v),0,np.cos(v)])
        K,A=ik(H,A,l1,l2,p1);M[a]=RT(marco(K-H,p1)@marco(b1-b0,p0).T@BASE[a][:3,:3],H);M[k]=RT(marco(A-K,p1)@marco(b2-b1,p0).T@BASE[k][:3,:3],K);M[f]=RT(ry(v)@BASE[f][:3,:3],A);M[I_(l+'ToeBase')]=M[f]@LOC[I_(l+'ToeBase')]
    Sp=M[I_('Spine2')];C=Sp[:3,:3]@BASE[I_('Spine2')][:3,:3].T;S0=BASE[I_('Spine2')][:3,3];W_=lambda p:Sp[:3,3]+C@(np.array(p)-S0) # puntos pegados al pecho
    cu=np.array([-.12,hz+.02,.235]);br=np.array([.56,hz+.36,.20]);ne=un(br-cu)           # cuerpo y brazo de la guitarra
    tr=.62+.38*np.sin(2*np.pi*q/4+.6)*(1-atras)+.0*atras-.32*atras+.015*np.sin(2*np.pi*q*3)  # la mano sube y baja por el brazo
    for l,s in(('Left',1),('Right',-1)):
        X=hijo(l+'Shoulder',rz(s*.03));a,k,w=I_(l+'Arm'),I_(l+'ForeArm'),I_(l+'Hand');S=(X@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[w][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1)
        if s>0: g_=W_(cu+(br-cu)*(.38+.62*tr));po=C@np.array([.55,-1.,-.25]);de=C@np.array([-.35,.75,.45])
        else:
            ras=np.sin(2*np.pi*q*2);c0=cu+np.array([.02,.055*ras,.0]);g_=W_(c0);po=C@np.array([-1.,-.25,-.45]);de=C@np.array([.85,-.35+.25*ras,.25])
            th=2*np.pi*((q-12.2)/1.7);ro=S+np.array([-.10-.40*np.sin(th)*.95,.46*np.cos(th),.16]);g_=mix(g_,ro,al);de=mix(de,un(ro-S),al);po=mix(po,np.array([-1.,-.2,-.6]),al)
        E,Wm=ik(S,g_,l1,l2,un(po));R1=lleva(C@(b1-b0),E-S)@C;R2=lleva(R1@(b2-b1),Wm-E)@R1;M[a]=RT(R1@BASE[a][:3,:3],S);M[k]=RT(R2@BASE[k][:3,:3],E);d=R2@(BASE[I_(l+'HandMiddle1')][:3,3]-b2);M[w]=RT(lleva(d,un(mix(un(d),un(de),.75)))@R2@BASE[w][:3,:3],Wm)
    for b in m.orden:
        if b not in M: M[b]=M[m.pad[b]]@LOC[b] if b in m.pad else BASE[b]
    for l,s in(('Left',1),('Right',-1)):
        for j_,d in enumerate(('Index','Middle','Ring','Pinky')):
            qd=(.75+.3*np.sin(2*np.pi*(q*2+j_*.25))) if s>0 else mix(.95,.5,al);pa=M[I_(l+'Hand')]
            for j in(1,2,3):
                b=I_(f'{l}Hand{d}{j}');X=pa@LOC[b]
                if j==1: ej=un(pa[:3,:3]@(LOC[I_(l+'HandIndex1')][:3,3]-LOC[I_(l+'HandPinky1')][:3,3]))
                X[:3,:3]=rota(ej,qd*.9)@X[:3,:3];M[b]=X;pa=X
    return M
def puntos():
    """cuerpo y punta de la guitarra, en coordenadas del pecho"""
    R=BASE[I_('Spine2')][:3,:3];S0=BASE[I_('Spine2')][:3,3];return [(R.T@(np.array(q)-S0)).round(4).tolist() for q in([-.12,hz+.02,.235],[.66,hz+.41,.186])]
if __name__=='__main__':
    bg=np.array([.35,.2,.22]);f=lambda o:(np.clip(o[...,:3]+(1-o[...,3:])*bg,0,1)*255).astype('u1');o=[];fi=Fis()
    for _ in range(15): fi.paso(solo(0))
    for i in range(240):
        q=i/15;M=fi.paso(solo(q))
        if i%12==3: P,n=deforma(M);im=f(rig.pinta(P.astype('f4'),n,w=230,h=360,esc=165,uc=.95)).copy();cv2.putText(im,f'{q:.1f}',(4,16),0,.5,(255,255,255),1);o.append(im)
    cv2.imwrite('gu.png',np.vstack([np.hstack(o[i:i+10]) for i in(0,10)]))
