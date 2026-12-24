# Zetta bajando del cielo: brazos abiertos, una rodilla doblada y puntas estiradas
from llora import *
def vuelo(t):
    o=np.sin(t*2*np.pi*.5);o2=np.sin(t*2*np.pi*.5+1.1);M={};R0=BASE[I_('Hips')][:3,:3];h0=BASE[I_('Hips')][:3,3];M[I_('SmartRigArmature')]=BASE[I_('SmartRigArmature')]
    M[I_('Hips')]=RT(rx(-.06)@R0,np.array([0,h0[1]+.05,h0[2]]))
    def hijo(n,G=np.eye(3)): b=I_(n);X=M[m.pad[b]]@LOC[b];X[:3,:3]=G@X[:3,:3];M[b]=X;return X
    hijo('Spine2',rx(-.13+.02*o));hijo('Neck',rx(-.02));hijo('Head',rx(-.02+.03*o)@rz(.07*o2))
    for l,s in(('Left',1),('Right',-1)):
        a=I_(l+'UpLeg');k=I_(l+'Leg');f=I_(l+'Foot');H=(M[I_('Hips')]@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[f][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1);p0=np.array([0,0,1.])
        if s>0: A=np.array([.055,b2[1]+.035,.02+.015*o])          # pierna estirada
        else: A=np.array([-.075,b2[1]+.33+.02*o2,-.30])            # rodilla doblada hacia atrás
        p1=np.array([s*.12,0,1.]);K,A=ik(H,A,l1,l2,p1);M[a]=RT(marco(K-H,p1)@marco(b1-b0,p0).T@BASE[a][:3,:3],H);M[k]=RT(marco(A-K,p1)@marco(b2-b1,p0).T@BASE[k][:3,:3],K);M[f]=RT(rx(.62 if s>0 else 1.15)@BASE[f][:3,:3],A);M[I_(l+'ToeBase')]=M[f]@LOC[I_(l+'ToeBase')]
    C=M[I_('Spine2')][:3,:3]@BASE[I_('Spine2')][:3,:3].T
    for l,s in(('Left',1),('Right',-1)):
        X=hijo(l+'Shoulder',rz(s*.12));a,k,w=I_(l+'Arm'),I_(l+'ForeArm'),I_(l+'Hand');S=(X@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[w][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1);v=o if s>0 else o2
        g=S+np.array([s*.44,.17+.05*v+(.10 if s<0 else 0),.07]);E,W=ik(S,g,l1,l2,un(np.array([s*.1,-1.,-.3])));R1=lleva(C@(b1-b0),E-S)@C;R2=lleva(R1@(b2-b1),W-E)@R1;M[a]=RT(R1@BASE[a][:3,:3],S);M[k]=RT(R2@BASE[k][:3,:3],E);d=R2@(BASE[I_(l+'HandMiddle1')][:3,3]-b2);M[w]=RT(lleva(d,np.array([s*1.,.05-.25*v,.12]))@R2@BASE[w][:3,:3],W)
    for b in m.orden:
        if b not in M: M[b]=M[m.pad[b]]@LOC[b] if b in m.pad else BASE[b]
    return M
if __name__=='__main__':
    bg=np.array([.35,.2,.22]);f=lambda o:(np.clip(o[...,:3]+(1-o[...,3:])*bg,0,1)*255).astype('u1');o=[]
    for gi in(0,.6,1.57,3.14):
        fi=Fis();R=RT(ry(gi),[0,0,0])
        for i in range(20): M=fi.paso({b:R@v for b,v in vuelo(i/30).items()})
        P,n=deforma(M);o.append(f(rig.pinta(P,n,w=420,h=520,esc=215,uc=1.0)))
    cv2.imwrite('vu.png',np.hstack(o))
