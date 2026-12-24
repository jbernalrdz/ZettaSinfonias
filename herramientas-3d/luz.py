# Materiales para la luz del juego: oclusión por vértice (huecos oscuros), qué parte es pelo, y relieve de Meshy reducido
import numpy as np,ctypes,cv2,glob
def oclusion(V,N,F,dirs=220,W=700):
    L=ctypes.CDLL('/home/claude/m3d/ao.so');F=np.ascontiguousarray(F.astype('i4'));i=np.arange(dirs)+.5;ph=np.arccos(1-2*i/dirs);th=np.pi*(1+5**.5)*i;D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
    su=np.zeros(len(V));to=su.copy();c=(V.max(0)+V.min(0))/2;r=np.linalg.norm(V-c,axis=1).max()
    for d in D:
        a=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);a/=np.linalg.norm(a);b=np.cross(d,a);Q=V-c;P=np.stack([(Q@a/r*.49+.5)*W,(Q@b/r*.49+.5)*W,Q@d],1).astype('f4');P=np.ascontiguousarray(P);Z=np.empty((W,W),'f4')
        L.prof(len(F),F.ctypes.data_as(ctypes.c_void_p),P.ctypes.data_as(ctypes.c_void_p),W,Z.ctypes.data_as(ctypes.c_void_p))
        w=np.maximum(N@d,0);q=Q+N*.012;x=((q@a/r*.49+.5)*W).astype(int).clip(0,W-1);y=((q@b/r*.49+.5)*W).astype(int).clip(0,W-1);prof=Z[y,x]-(q@d);ta=np.where(prof<.01,0,np.clip(1.25-prof/.55,.0,1)) # lo lejano casi no tapa
        su+=w*(1-ta);to+=w
    return su/np.maximum(to,1e-6)
def relieve(sal,px=1024):
    n=cv2.imread(glob.glob('/home/claude/m3d/dan/*/*_normal.png')[0]).astype('f4')/127.5-1;n=cv2.resize(n,(px,px),interpolation=cv2.INTER_AREA);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-6;cv2.imwrite(sal,np.clip(n*127.5+127.5,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,86])
