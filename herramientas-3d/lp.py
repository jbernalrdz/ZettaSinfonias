from danza import *
import film4
tl=cv2.imread(glob.glob(B+'mix/*/*Walk.png')[0]);print(tl.shape)
F=m.F;V0=m.V.astype('f4');print('uv: leer');v,r=fbx.load(glob.glob(B+'mix/*/*Walk.fbx')[0]);g=[o for n in r if n[0]=='Objects' for o in n[2] if o[0]=='Geometry'][0];G=lambda a,k:next(c for c in a if c[0]==k)[1][0]
u=next(c for c in g[2] if c[0]=='LayerElementUV')[2];print([c[0] for c in u]);uv=G(u,'UV').reshape(-1,2);uvi=G(u,'UVIndex') if any(c[0]=='UVIndex' for c in u) else np.arange(len(uv));print(G(u,'MappingInformationType'),len(uv),len(uvi));UVl=(uv[uvi] if len(uvi)==F.size else uv[F.ravel()]).reshape(-1,6).astype('f4')
nn=next(c for c in g[2] if c[0]=='LayerElementNormal')[2];print([ (c[0],c[1][0][:20] if isinstance(c[1][0],bytes) else '') for c in nn if c[1]])
np.savez(B+'lp.npz',V=V0,F=F.astype('i4'),UV=UVl)
# vértices repetidos por costuras
_,inv=np.unique(np.round(V0*1e5).astype(int),axis=0,return_inverse=True);inv=inv.ravel();print('unicos',inv.max()+1)
# normales finas tomadas del modelo detallado
tr=cKDTree(Qf);_,i=tr.query(V0,k=24);N=N0[i].mean(1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
a,b,c=V0[F[:,0]],V0[F[:,1]],V0[F[:,2]];fn=np.cross(b-a,c-a);Ng=np.zeros((inv.max()+1,3));[np.add.at(Ng,inv[F[:,k]],fn) for k in range(3)];Ng/=np.linalg.norm(Ng,axis=1)[:,None]+1e-9;Ng=Ng[inv].astype('f4')
bad=(N*Ng).sum(1)<.5;N[bad]=Ng[bad];np.save(B+'lpn.npy',N.astype('f4'))
MS,d,pp=film4.prepara('Superlove_Pop_Dance',0,8.5)
out=[]
for i in(25,80,130,190):
    S=m.piel(MS[i]).astype('f4');A=np.einsum('nk,kij->nij',m.W.astype('f4'),S[:,:3]);P=(A[:,:,:3]@V0[:,:,None])[:,:,0]+A[:,:,3];n=(A[:,:,:3]@N[:,:,None])[:,:,0];n/=np.linalg.norm(n,axis=1)[:,None]
    sv=(ren.T,ren.F,ren.UV,rig.F1,rig.UV1,rig.E0);ren.T=np.ascontiguousarray(tl);rig.F1=F.astype('i4');rig.UV1=UVl;rig.E0=np.full(len(F),9.,'f4');lo=rig.pinta(P,n,w=480,h=620,esc=280,uc=1.05)
    ren.T,ren.F,ren.UV,rig.F1,rig.UV1,rig.E0=sv;P,n=deforma(MS[i]);hi=rig.pinta(P,n,w=480,h=620,esc=280,uc=1.05)
    bg=np.array([.35,.2,.22]);f=lambda o:(np.clip(o[...,:3]+(1-o[...,3:])*bg,0,1)*255).astype('u1');out.append(np.hstack([f(hi),f(lo)]))
cv2.imwrite('lp.png',np.vstack([np.hstack(out[:2]),np.hstack(out[2:])]))
