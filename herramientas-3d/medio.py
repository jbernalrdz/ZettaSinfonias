# Versión intermedia de Zetta a partir del diseño original (2 M de triángulos): mismas UV, esqueleto y bailes
from mov import *
import ctypes,time,sys,cara
META=int(sys.argv[1]) if len(sys.argv)>1 else 40000
nb=[m.nom[b] for b,_,_ in m.B]
F=rig.F1.astype('i4');UV=rig.UV1.reshape(-1,3,2);V=Qf.astype('f8');nv=len(V)
q=np.round(UV.reshape(-1,2)*65536).astype('i8');key=F.ravel().astype('i8')<<34|(q[:,0]&131071)<<17|(q[:,1]&131071);_,pr,FW=np.unique(key,return_index=True,return_inverse=True);FW=FW.ravel().astype('i4').reshape(-1,3);UVw=UV.reshape(-1,2)[pr];VW=F.ravel()[pr]
print('vertices',nv,'esquinas UV',len(pr),'vertices en costura',int((np.bincount(VW,minlength=nv)>1).sum()))
import luz
if not os.path.exists('ao_hi.npy'): t=time.time();np.save('ao_hi.npy',luz.oclusion(V.astype('f4'),N0,F,dirs=90,W=900).astype('f4'));print('ao',time.time()-t)
ao=np.load('ao_hi.npy');W=np.zeros((nv,len(nb)),'f4');np.put_along_axis(W,IX,WW,1)
man=W[:,[i for i,x in enumerate(nb) if 'Hand' in x]].sum(1);cab=W[:,[nb.index('Head')]].sum(1)
a0=np.stack([ren.V[:,0],ren.V[:,2],-ren.V[:,1]],1);fx=512+a0[:,0]*cara.ES/2;fy=512-(a0[:,1]-.72)*cara.ES/2;fr=(fx>250)&(fx<775)&(fy>380)&(fy<880)&(a0[:,2]>.04)
imp=.12+np.clip(ao/.45,0,1)**1.5;imp=imp*(1+2.5*(man>.5))*(1+4.*fr)*(1+.6*(cab>.5));imp=imp.astype('f4')
L=ctypes.CDLL('/home/claude/m3d/qem.so');p=lambda a:a.ctypes.data_as(ctypes.c_void_p);f=np.ascontiguousarray(F.copy());w=np.ascontiguousarray(FW.copy());V_=np.ascontiguousarray(V);t=time.time()
n=L.reduce(nv,len(f),p(V_),p(f),p(w),p(imp),META,ctypes.c_double(.6),ctypes.c_double(1e9));print('tiempo',round(time.time()-t,1));f=f[:n];w=w[:n]
u,inv=np.unique(w,return_inverse=True);Fm=inv.ravel().reshape(-1,3).astype('i4');vi=VW[u];print('triangulos',n,'vertices del juego',len(u),'posiciones',len(np.unique(vi)))
np.savez('medio.npz',V=V[vi],F=Fm,UV=UVw[u],vi=vi,W=W[vi],ao=ao[vi])
