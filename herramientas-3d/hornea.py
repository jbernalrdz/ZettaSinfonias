# Vuelve a hornear color y relieve del diseño original sobre la malla intermedia
from mov import *
import ctypes
from scipy.ndimage import distance_transform_edt as edt
S=2048;L=ctypes.CDLL('/home/claude/m3d/uvras.so');p=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def ras(U,ex):
    U=np.ascontiguousarray(U.reshape(-1,6).astype('f4'));i=np.full(S*S,-1,'i4');b=np.zeros((S*S,3),'f4');d=np.full(S*S,1e9,'f4');L.uvras(len(U),p(U),S,ctypes.c_float(ex),p(i),p(b),p(d));return i,b
d=np.load('medio.npz');V,F,UV=d['V'],d['F'],d['UV']
_,inv=np.unique(np.round(V*1e6).astype('i8'),axis=0,return_inverse=True);inv=inv.ravel();a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];fn=np.cross(b-a,c-a);N=np.zeros((inv.max()+1,3));[np.add.at(N,inv[F[:,k]],fn) for k in range(3)];N=(N/(np.linalg.norm(N,axis=1)[:,None]+1e-12))[inv]
T=cv2.imread(glob.glob(B+'zip/*/*texture.png')[0]).reshape(-1,3).astype('f4')
hF=rig.F1;hi,hb=ras(rig.UV1,0.);ok=hi>=0;hp=np.zeros((S*S,3),'f4');hn=hp.copy();hp[ok]=np.einsum('nk,nkj->nj',hb[ok],Qf[hF[hi[ok]]]);hn[ok]=np.einsum('nk,nkj->nj',hb[ok],N0[hF[hi[ok]]]);hn/=np.linalg.norm(hn,axis=1)[:,None]+1e-9;print('texeles del original',ok.mean())
# color azulado plano: relleno que Meshy deja donde no vio nada
hs=cv2.cvtColor(T.reshape(S,S,3).astype('u1'),cv2.COLOR_BGR2HSV).reshape(-1,3);raro=(T[:,0]-T[:,2]>28)&(T[:,0]>215)&(T[:,1]>180)&(T[:,1]-T[:,2]<30)&ok;raro=(cv2.morphologyEx(raro.reshape(S,S).astype('u1'),cv2.MORPH_OPEN,np.ones((5,5)))>0).ravel();raro=(cv2.dilate(raro.reshape(S,S).astype('u1'),np.ones((7,7)))>0).ravel()&ok;print('azulados',raro.sum())
bu=np.where(ok&~raro)[0];tr=cKDTree(hp[bu]);
mi,mb=ras(UV[F],1.5);mk=mi>=0;f=F[mi[mk]];w=mb[mk];P=np.einsum('nk,nkj->nj',w,V[f]);n=np.einsum('nk,nkj->nj',w,N[f]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
j=np.where(mk)[0].copy();mal=~ok[j]|raro[j]|(np.linalg.norm(hp[j]-P,axis=1)>.012)|((hn[j]*n).sum(1)<.2);print('texeles',len(j),'por buscar',mal.sum())
q=np.where(mal)[0];D,I=tr.query(P[q],k=8,workers=2);pen=D+.03*(1-(hn[bu[I]]*n[q][:,None]).sum(2));k=pen.argmin(1);j[q]=bu[I[np.arange(len(q)),k]]
C=np.zeros((S*S,3),'f4');O=C.copy();C[mk]=T[j];O[mk]=hn[j]
# marco tangente de cada triángulo, como lo arma el sombreador
u=UV[F];e1,e2=b-a,c-a;d1,d2=u[:,1]-u[:,0],u[:,2]-u[:,0];r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];r=np.where(np.abs(r)<1e-14,1e-14,r)[:,None];Tu=(e1*d2[:,1:]-e2*d1[:,1:])/r;Tv=(e2*d1[:,:1]-e1*d2[:,:1])/r
tu,tv=Tu[mi[mk]],Tv[mi[mk]];tu=tu-n*(tu*n).sum(1)[:,None];tv=tv-n*(tv*n).sum(1)[:,None];tu/=np.linalg.norm(tu,axis=1)[:,None]+1e-12;tv/=np.linalg.norm(tv,axis=1)[:,None]+1e-12
o=O[mk];M=np.stack([(o*tu).sum(1),(o*tv).sum(1),np.clip((o*n).sum(1),.15,1)],1);M[:,:2]=np.clip(M[:,:2],-.9,.9);M/=np.linalg.norm(M,axis=1)[:,None];R=np.zeros((S*S,3),'f4');R[:,2]=1;R[mk]=M
fu=edt(~mk.reshape(S,S),return_distances=False,return_indices=True);C=C.reshape(S,S,3)[fu[0],fu[1]];R=R.reshape(S,S,3)[fu[0],fu[1]]
cv2.imwrite('medio_color.png',np.clip(C,0,255).astype('u1'));R=cv2.GaussianBlur(R,(0,0),.7);R/=np.linalg.norm(R,axis=2)[...,None];np.savez('medio_n.npz',R=R.astype('f2'),N=N.astype('f4'));cv2.imwrite('medio_rel.png',(R[...,::-1]*127.5+127.5).round().clip(0,255).astype('u1'))
