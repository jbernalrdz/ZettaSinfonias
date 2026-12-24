import sys;sys.path.insert(0,'/home/claude/m3d')
import fbx,glob,os,numpy as np,cv2,ctypes
B='/home/claude/m3d/'
L=ctypes.CDLL(B+'ras.so')
if not os.path.exists(B+'m.npz'):
    v,r=fbx.load(glob.glob(B+'zip/*/*.fbx')[0]);g=[o for n in r if n[0]=='Objects' for o in n[2] if o[0]=='Geometry'][0]
    G=lambda a,k:next(c for c in a if c[0]==k)[1][0]
    V=G(g[2],'Vertices').reshape(-1,3).astype('f4');I=G(g[2],'PolygonVertexIndex').copy();I[I<0]=~I[I<0];F=I.reshape(-1,3)
    u=next(c for c in g[2] if c[0]=='LayerElementUV')[2];print(G(u,'MappingInformationType'),G(u,'ReferenceInformationType'))
    uv=G(u,'UV').reshape(-1,2)[G(u,'UVIndex')].reshape(-1,6).astype('f4')
    m=[o for n in r if n[0]=='Objects' for o in n[2] if o[0]=='Model'][0]
    print([c[1] for q in m[2] if q[0]=='Properties70' for c in q[2] if b'Lcl' in c[1][0]])
    np.savez(B+'m.npz',V=V,F=F.astype('i4'),UV=uv)
d=np.load(B+'m.npz');V,F,UV=d['V'],d['F'],d['UV']
T=np.ascontiguousarray(cv2.imread(glob.glob(B+'zip/*/*texture.png')[0]))
def normales(V):
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];n=np.cross(b-a,c-a);N=np.zeros_like(V)
    for k in range(3):
        for j in range(3): N[:,j]+=np.bincount(F[:,k],n[:,j],len(V))
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
p=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def cap(P,N,W,H):
    P=np.ascontiguousarray(P,'f4');N=np.ascontiguousarray(N,'f4');C=np.zeros((H,W,3),'u1');No=np.zeros((H,W,3),'f4');Z=np.full((H,W),-1e9,'f4');L.ras(len(F),p(F),p(P),p(N),p(UV),p(T),T.shape[0],W,H,p(C),p(No),p(Z));return C,No,Z
