# Modelo detallado (2 M de triángulos) movido con el esqueleto de Meshy
import glob,os
from mix import *
import ren,cv2
from scipy.spatial import cKDTree
B='/home/claude/m3d/'
m=Mix(glob.glob(B+'mix/*/*Walk.fbx')[0])
Q=np.stack([ren.V[:,0],ren.V[:,2],-ren.V[:,1]],1).astype(float)
# alinear con la malla de Meshy
a0,a1=Q.min(0),Q.max(0);b0,b1=m.V.min(0),m.V.max(0);print('esc',(b1-b0)/(a1-a0));k=((b1-b0)/(a1-a0))[1];Q=(Q-(a0+a1)/2)*k+(b0+b1)/2
if not os.path.exists(B+'wh.npz'):
    # punto más cercano sobre los triángulos de baja: muestrea la superficie y mezcla pesos, con normal compatible
    N=ren.normales(ren.V);N=np.stack([N[:,0],N[:,2],-N[:,1]],1)
    A,Bb,C=m.V[m.F[:,0]],m.V[m.F[:,1]],m.V[m.F[:,2]];fn=np.cross(Bb-A,C-A);ar=np.linalg.norm(fn,axis=1);fn/=ar[:,None]+1e-12
    rng=np.random.RandomState(0);t=np.concatenate([np.arange(len(ar)),rng.choice(len(ar),500000,p=ar/ar.sum())]);u=rng.rand(len(t),2);u[u.sum(1)>1]=1-u[u.sum(1)>1];u[:len(ar)]=1/3
    b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1);P=(m.V[m.F[t]]*b[...,None]).sum(1)
    tr=cKDTree(P);d,i=tr.query(Q,k=12,workers=2);ok=(fn[t[i]]*N[:,None]).sum(2);co=d+np.where(ok>0,0,.05)+.01*(1-ok);j=co.argmin(1);r=np.arange(len(Q));f=i[r,j];print('dist',np.percentile(d[r,j],[50,95,99.9]),'normal mala',(ok[r,j]<0).mean())
    W=(m.W[m.F[t[f]]]*b[f][...,None]).sum(1).astype('f4')
    ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);np.savez(B+'wh.npz',ix=ix.astype('u1'),w=w)
