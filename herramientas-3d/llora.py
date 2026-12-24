# Derrota: se pone en cuclillas y llora. Pose hecha a mano sobre el esqueleto de Meshy
from danza import *
I_=lambda n:idn[n]
BASE=nivela(cuadros('Victory_Cheer',30,7.6,7.7))[0][0];_,_p=suelo([BASE]);T0=np.eye(4);T0[1,3]=-_p[0];T0[0,3]=-BASE[I_('Hips')][0,3];BASE={b:T0@M for b,M in BASE.items()}
LOC={b:(np.linalg.inv(BASE[m.pad[b]])@BASE[b] if b in m.pad else BASE[b]) for b in m.orden}
def RT(R,p): X=np.eye(4);X[:3,:3]=R;X[:3,3]=p;return X
rx=lambda a:rota(np.array([1.,0,0]),a);ry=lambda a:rota(np.array([0,1.,0]),a);rz=lambda a:rota(np.array([0,0,1.]),a)
un=lambda v:v/np.linalg.norm(v)
def marco(d,p): d=un(d);p=un(p-d*(p@d));return np.stack([np.cross(d,p),d,p],1)
def ik(a,c,l1,l2,polo): # codo o rodilla
    v=c-a;D=min(np.linalg.norm(v),(l1+l2)*.999);v=un(v);k=(l1*l1+D*D-l2*l2)/(2*l1*D);p=un(polo-v*(polo@v));return a+v*k*l1+p*np.sqrt(max(0,1-k*k))*l1,a+v*D
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));mix=lambda a,b,t:a+(b-a)*t
def pose(u,t):
    """u: 0 de pie, 1 en cuclillas; t: segundos llorando"""
    so=(np.sin(t*2*np.pi*3)*.5+.5)**2*(.55+.45*np.sin(t*2*np.pi*.5))*u # sollozo
    r=ss(1.3,1.7,t%4)*(1-ss(3.2,3.6,t%4))*u # se talla un ojo
    M={};R0=BASE[I_('Hips')][:3,:3];h0=BASE[I_('Hips')][:3,3]
    hp=np.array([mix(h0[0],0,u),mix(h0[1],.455,u)+.013*so,mix(h0[2],-.19,u)]);M[I_('SmartRigArmature')]=BASE[I_('SmartRigArmature')]
    M[I_('Hips')]=RT(rx(.30*u)@R0,hp)
    def hijo(n,G=np.eye(3)): b=I_(n);X=M[m.pad[b]]@LOC[b];X[:3,:3]=G@X[:3,:3];M[b]=X;return X
    hijo('Spine2',rx(.38*u+.05*so));hijo('Neck',rx(-.30*u));hijo('Head',rx(-.86*u-.05*so+.10*r)@rz(.10*u*np.sin(t*np.pi*.5)+.06*u)@ry(-.16*u))
    for l,s in(('Left',1),('Right',-1)):
        a=I_(l+'UpLeg');k=I_(l+'Leg');f=I_(l+'Foot');H=(M[I_('Hips')]@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[f][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1)
        A=b2+np.array([s*(.035*u),0,.02*u-0]);A=np.array([mix(b2[0],s*.115,u),b2[1],mix(b2[2],.0,u)]);p0=np.array([0,0,1.]);p1=np.array([s*.34*u,.12*u,1.]);K,A=ik(H,A,l1,l2,p1)
        M[a]=RT(marco(K-H,p1)@marco(b1-b0,p0).T@BASE[a][:3,:3],H);M[k]=RT(marco(A-K,p1)@marco(b2-b1,p0).T@BASE[k][:3,:3],K);M[f]=RT(ry(s*.22*u)@BASE[f][:3,:3],A);M[I_(l+'ToeBase')]=M[f]@LOC[I_(l+'ToeBase')]
    C=M[I_('Spine2')][:3,:3]@BASE[I_('Spine2')][:3,:3].T;hd=M[I_('Head')];hf=hd[:3,:3]@BASE[I_('Head')][:3,:3].T
    for l,s in(('Left',1),('Right',-1)):
        X=hijo(l+'Shoulder',rz(s*.10*so));a,k,w=I_(l+'Arm'),I_(l+'ForeArm'),I_(l+'Hand');S=(X@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[w][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1)
        abr=np.array([-s*.05,.42+.012*so+(.04 if s>0 else 0),.40+(.03 if s>0 else 0)]) # abraza las rodillas
        ojo=hd[:3,3]+hf@np.array([s*.105,.02,.175])+np.array([s*.012*np.sin(t*2*np.pi*2.5),.010*np.cos(t*2*np.pi*2.5),0])
        g=mix(b2,abr,ss(.25,1,u));q=r if s<0 else 0;g=mix(g,ojo,q);g=g+np.array([0,0,.12])*np.sin(np.pi*ss(.2,1,u))*(1-q)
        p1=mix(mix(np.array([s*.3,-.2,-1.]),np.array([s*1.,-.15,-.05]),u),np.array([s*.8,-1.,.1]),q);E,W=ik(S,g,l1,l2,un(p1))
        p0=C@np.array([s*.3,-.2,-1.]);R1=lleva(C@(b1-b0),E-S)@C;R2=lleva(R1@(b2-b1),W-E)@R1;M[a]=RT(R1@BASE[a][:3,:3],S);M[k]=RT(R2@BASE[k][:3,:3],E)
        dedos=mix(R2@(BASE[I_(l+'HandMiddle1')][:3,3]-b2),np.array([-s*.9,-.45,.1]),ss(.4,1,u)*(1-q));dedos=mix(dedos,np.array([-s*.45,.9,-.12]),q)
        M[w]=RT(lleva(R2@(BASE[I_(l+'HandMiddle1')][:3,3]-b2),dedos)@R2@BASE[w][:3,:3],W)
    for b in m.orden:
        if b not in M: M[b]=M[m.pad[b]]@LOC[b] if b in m.pad else BASE[b]
    # dedos doblados al tallarse el ojo y al abrazar
    for l,s in(('Left',1),('Right',-1)):
        q=(r if s<0 else 0)*.9+.35*u
        for d in('Index','Middle','Ring','Pinky'):
            pa=M[I_(l+'Hand')]
            for j in(1,2,3): b=I_(f'{l}Hand{d}{j}');X=pa@LOC[b];pal=un(np.cross(un(pa[:3,:3]@(LOC[I_(l+'HandIndex1')][:3,3]-LOC[I_(l+'HandPinky1')][:3,3])),un(X[:3,3]-pa[:3,3]+1e-9)));ej=un(pa[:3,:3]@(LOC[I_(l+'HandIndex1')][:3,3]-LOC[I_(l+'HandPinky1')][:3,3])) if j==1 else ej;X[:3,:3]=rota(ej,(-1 if CURL else 1)*q*.9)@X[:3,:3];M[b]=X;pa=X
    return M
CURL=1
def lleva(a,b): return ali(un(a),un(b))
def piso(M): pp,ps=suelo([M]);return ps[0]
if __name__=='__main__':
    bg=np.array([.35,.2,.22]);f=lambda o:(np.clip(o[...,:3]+(1-o[...,3:])*bg,0,1)*255).astype('u1');fil=[]
    import cara,ren;TX=cara.texturas()
    for gi in(.45,):
        fi=Fis();o=[];R=RT(ry(gi),[0,0,0])
        for i in range(110):
            t=i/30;M={b:R@v for b,v in pose(ss(0,.8,t),max(0,t-.8)).items()};M=fi.paso(M)
            M={b:RT(ry(.5*ss(0,.8,t)),[0,0,0])@v for b,v in M.items()} if False else M
            if i in(0,8,14,30,50,85,100): ren.T=np.ascontiguousarray(TX['llora' if i<60 else 'llora2']);P,n=deforma(M);o.append(f(rig.pinta(P,n,w=420,h=620,esc=300,uc=.95)))
        fil.append(np.hstack(o))
    cv2.imwrite('ll.png',np.vstack(fil));print('piso',[round(float(piso(pose(u,1))),3) for u in(0,.5,1)])
