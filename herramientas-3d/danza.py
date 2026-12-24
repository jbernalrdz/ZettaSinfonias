# Bailes de Meshy sobre el modelo detallado, con botas niveladas
from mov import *
import pickle,cara,ren
from scipy.ndimage import gaussian_filter1d as gf, median_filter
PI=pickle.load(open(B+'pies.pkl','rb'));D=Mix(glob.glob(B+'dan/*/*.fbx')[0])
def pt(S,s): A=(WW[s][:,:,None,None]*S[IX[s]][:,:,:3,:]).sum(1);return ((A[:,:,:3]@Qf[s][:,:,None])[:,:,0]+A[:,:,3])
def cuadros(n,fps=30,a=0,b=None):
    an={(idn[k[0]],k[1],k[2]):v for k,v in D.mov[n].items() if k[0] in idn};t1=max(t[-1] for t,_ in an.values());b=b or t1;old=m.an;m.an=an
    # desenrolla ángulos una sola vez
    R=[m.mundo(t) for t in np.arange(a,b-1e-6,1/fps)];m.an=old;return R
def angs(MS):
    r={l:[] for l in PI};al={l:[] for l in PI};H={l:[] for l in PI}
    for M in MS:
        S=m.piel(M).astype('f4')
        for l in PI:
            p=pt(S,PI[l][0]).mean(0);q=pt(S,PI[l][1]).mean(0);v=q-p;r[l].append(np.degrees(np.arctan2(v[1],np.hypot(v[0],v[2]))));al[l].append(min(p[1],q[1]));H[l].append(v)
    return {l:np.array(v) for l,v in r.items()},{l:np.array(v) for l,v in al.items()},{l:np.array(v) for l,v in H.items()}
OFF=44.5
def rota(eje,q): K=np.array([[0,-eje[2],eje[1]],[eje[2],0,-eje[0]],[-eje[1],eje[0],0]]);return np.eye(3)+np.sin(q)*K+(1-np.cos(q))*K@K
def nivela(MS):
    A,al,H=angs(MS);out=[dict(M) for M in MS]
    for l in PI:
        # corrige el error fijo en el eje del propio pie (no el del mundo), así funciona también cuando el pie va en el aire
        for i,M in enumerate(MS):
            v=H[l][i];h=np.hypot(v[0],v[2]);
            leg=M[idn[l+'Leg']][:3,:3];S=m.piel(M).astype('f4')
            up=pt(S,PI[l][1]);w=up-up.mean(0);e=np.linalg.svd(w,full_matrices=False)[2][0]  # eje ancho de la punta = eje lateral
            if e@np.cross([0,1,0],v)<0 and h>.03: e=-e
            elif h<=.03 and i and e@pre<0: e=-e
            pre=e;x=A[l][i]-OFF;y=45*np.tanh(x/45) if x<0 else 32*np.tanh(x/32);q=np.radians(A[l][i]-y);G=rota(e,q);c=M[idn[l+'Foot']][:3,3]
            for b_ in('Foot','ToeBase'): X=out[i][idn[l+b_]].copy();X[:3,:3]=G@X[:3,:3];X[:3,3]=c+G@(X[:3,3]-c);out[i][idn[l+b_]]=X
    return out,A,al
suela={l:np.concatenate(PI[l]) for l in PI}
def suelo(MS):
    pp={l:[] for l in PI}
    for M in MS:
        S=m.piel(M).astype('f4')
        for l in suela: pp[l].append(pt(S,suela[l]))
    pp={l:np.array(v) for l,v in pp.items()};return pp,np.minimum(*[pp[l][:,:,1].min(1) for l in pp])
