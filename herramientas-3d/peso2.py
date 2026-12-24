from ver2 import *
import rig, scipy.sparse as sp
cl=np.load(B+'cl.npy');n=len(Q)
nb=[m.nom[b] for b,_,_ in m.B];pelo=np.array([x.startswith('Bone_') and int(x[5:])>=28 for x in nb]);brz=np.array([any(k in x for k in('Arm','Hand')) for x in nb])
A,Bb,C=m.V[m.F[:,0]],m.V[m.F[:,1]],m.V[m.F[:,2]];ar=np.linalg.norm(np.cross(Bb-A,C-A),axis=1);rng=np.random.RandomState(0);t=rng.choice(len(ar),600000,p=ar/ar.sum());u=rng.rand(len(t),2);u[u.sum(1)>1]=1-u[u.sum(1)>1]
b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1);P=(m.V[m.F[t]]*b[...,None]).sum(1);Wp=(m.W[m.F[t]]*b[...,None]).sum(1).astype('f4')
wa=Wp[:,brz].sum(1);wh=Wp[:,pelo].sum(1)
d=np.load(B+'wh.npz');W=np.zeros((n,len(nb)),'f4');np.put_along_axis(W,d['ix'].astype(int),d['w'],1)
for c,sel,quita in((1,wh<.1,pelo),(2,wa<.1,brz)):
    q=np.where(cl==c)[0];mal=q[W[q][:,quita].sum(1)>.02];_,i=cKDTree(P[sel]).query(Q[mal],k=4,workers=2);w=Wp[sel][i].mean(1);w[:,quita]=0;W[mal]=w;print(c,len(q),'corregidos',len(mal))
W/=W.sum(1,keepdims=True)+1e-9
F=rig.F1;e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);G=sp.csr_matrix((np.ones(len(e),'f4'),(e[:,0],e[:,1])),(n,n));G=G+G.T;dg=np.asarray(G.sum(1)).ravel();G=sp.diags(1/np.maximum(1,dg)).astype('f4')@G
W0=W.copy()
for _ in range(25): W=.2*W+.8*(G@W);W[dg==0]=W0[dg==0]
ix=np.argsort(-W,1)[:,:6];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);np.savez(B+'wh.npz',ix=ix.astype('u1'),w=w)
