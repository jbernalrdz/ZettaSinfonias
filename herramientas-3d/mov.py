from ver2 import *
import rig
d_=np.load(B+'wh.npz');IX,WW=d_['ix'].astype(int),d_['w'].astype('f4');Qf=Q.astype('f4')
N0=ren.normales(ren.V);N0=np.stack([N0[:,0],N0[:,2],-N0[:,1]],1).astype('f4')
rig.E1=None
_e=np.zeros(len(rig.F1),'f4')
for a,b in((0,1),(1,2),(2,0)): _e=np.maximum(_e,np.linalg.norm(Qf[rig.F1[:,a]]-Qf[rig.F1[:,b]],axis=1))
rig.E0=_e
idn={v:k for k,v in m.nom.items()};bi={b:i for i,(b,_,_) in enumerate(m.B)}
CH=[[33,32,31,30,29,28],[39,38,37,36,35,34],[45,44,43,42,41,40],[51,50,49,48,47,46],[57,56,55,54,53,52],[61,60,59,58],[65,64,63,62],[5,4,3,2],[9,8,7,6]]
CH=[[idn['Bone_%03d'%k] for k in c] for c in CH]
# largo de la última pieza: hasta el vértice más lejano que le pertenece
M0=m.mundo();TIP=[]
for c in CH:
    b=c[-1];w=m.W[:,bi[b]]>.4;p=M0[b][:3,3];q=np.linalg.inv(M0[b])@np.c_[m.V[w],np.ones(w.sum())].T if w.any() else np.zeros((4,1))
    TIP.append(max(.02,q[1].max()))
def ali(a,b):
    v=np.cross(a,b);c=a@b;return np.eye(3)+np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])+(lambda K:K@K)(np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]))/(1+c+1e-9)
CAP=[('Hips','Spine2',.105),('Spine2','Neck',.10),('Neck','Head',.055),('LeftUpLeg','LeftLeg',.075),('RightUpLeg','RightLeg',.075),('LeftArm','LeftForeArm',.05),('RightArm','RightForeArm',.05),('LeftForeArm','LeftHand',.085),('RightForeArm','RightHand',.085),('LeftLeg','LeftFoot',.07),('RightLeg','RightFoot',.07)]
class Fis:
    """resortes para pelo, moños, aretes y listones"""
    def __init__(s): s.P=None
    def paso(s,M,dt=1/30,sub=6):
        obj=[]
        for c,t in zip(CH,TIP): obj.append(np.array([M[b][:3,3] for b in c]+[(M[c[-1]]@np.array([0,t,0,1]))[:3]]))
        cap=[(M[idn[a]][:3,3],M[idn[b]][:3,3],r) for a,b,r in CAP]
        if s.P is None: s.P=[o.copy() for o in obj];s.O=[o.copy() for o in obj];s.ob=obj;s.cap=cap
        for k in range(1,sub+1):
            f=k/sub;h=dt/sub
            for i,o1 in enumerate(obj):
                o=s.ob[i]+(o1-s.ob[i])*f;P,O=s.P[i],s.O[i];n=len(P);L=np.linalg.norm(np.diff(o1,axis=0),axis=1)
                rig_=np.linspace(1,.12,n)[:,None]*(260 if i<5 else 200 if i>6 else 120);am=.975 if i<5 else .968
                v=(P-O)*am;O[:]=P;P+=v+((o-P)*rig_+np.array([0,-1.2,-1.1 if i!=5 and i!=6 else 0]))*h*h;P[0]=o[0]
                for _ in range(3):
                    if i not in(5,6):
                        for (a0,b0,r),(a1,b1,_r) in zip(s.cap,cap):
                            a=a0+(a1-a0)*f;b=b0+(b1-b0)*f;ab=b-a;t=np.clip((P-a)@ab/(ab@ab),0,1);d=P-a-t[:,None]*ab;l=np.linalg.norm(d,axis=1)
                            # respeta la distancia de reposo si ya estaba más cerca
                            do=o-a-np.clip((o-a)@ab/(ab@ab),0,1)[:,None]*ab;lo=np.minimum(np.linalg.norm(do,axis=1),r+.02);x=l<lo;x[:2]=False
                            P[x]+=d[x]/(l[x,None]+1e-9)*(lo-l)[x,None]
                    for j in range(1,n): e=P[j]-P[j-1];P[j]=P[j-1]+e*L[j-1]/(np.linalg.norm(e)+1e-9)
        s.ob=obj;s.cap=cap;R=dict(M)
        for i,c in enumerate(CH):
            P=s.P[i]
            for j,b in enumerate(c):
                A=M[b][:3,:3];d0=obj[i][j+1]-obj[i][j];d1=P[j+1]-P[j];X=np.eye(4);X[:3,:3]=ali(d0/np.linalg.norm(d0),d1/np.linalg.norm(d1))@A;X[:3,3]=P[j];R[b]=X
        return R
def deforma(M):
    S=m.piel(M).astype('f4');P=np.zeros_like(Qf);n=np.zeros_like(Qf)
    A=np.einsum('nk,nkij->nij',WW,S[IX][:,:,:3,:]) if False else (WW[:,:,None,None]*S[IX][:,:,:3,:]).sum(1)
    P=(A[:,:,:3]@Qf[:,:,None])[:,:,0]+A[:,:,3];n=(A[:,:,:3]@N0[:,:,None])[:,:,0]
    return P,n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
