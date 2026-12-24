import sys,glob;sys.path.insert(0,'/home/claude/m3d')
import fbx,numpy as np
# Lee un FBX de Meshy/Mixamo: malla, huesos, pesos y animación
def eul(r): # XYZ de FBX: Rz*Ry*Rx
    x,y,z=np.radians(r);cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
class Mix:
    def __init__(s,p):
        v,r=fbx.load(p);O=[o for n in r if n[0]=='Objects' for o in n[2]];C=[c[1] for n in r if n[0]=='Connections' for c in n[2]];g=lambda a,k:next(c for c in a[2] if c[0]==k)
        s.mod={o[1][0]:o for o in O if o[0]=='Model'};s.nom={i:o[1][1].split(b'\0')[0].decode().replace('mixamorig:','') for i,o in s.mod.items()}
        s.loc={}
        for i,o in s.mod.items():
            d={'T':[0,0,0],'R':[0,0,0],'S':[1,1,1]};extra={}
            for q in o[2]:
                if q[0]=='Properties70':
                    for c in q[2]:
                        n=c[1][0].decode()
                        if n.startswith('Lcl '): d[n[4]]=[float(x) for x in c[1][4:7]]
                        elif n in('PreRotation','PostRotation','RotationOffset','RotationPivot','ScalingPivot'): extra[n]=c[1][4:7]
            if extra: print(s.nom[i],extra)
            s.loc[i]=d
        s.pad={c[1]:c[2] for c in C if c[0]==b'OO' and c[1] in s.mod and c[2] in s.mod}
        s.orden=[];
        def baja(i):
            s.orden.append(i);[baja(k) for k,q in s.pad.items() if q==i]
        [baja(i) for i in s.mod if i not in s.pad]
        if any(o[0]=='Geometry' for o in O):
            G=next(o for o in O if o[0]=='Geometry');s.V=g(G,'Vertices')[1][0].reshape(-1,3).astype(float)
            I=g(G,'PolygonVertexIndex')[1][0].copy();I[I<0]=~I[I<0];s.F=I.reshape(-1,3)
            cl={o[1][0]:o for o in O if o[0]=='Deformer' and o[1][2]==b'Cluster'};s.B=[];W=[]
            for i,o in cl.items():
                b=next(c[1] for c in C if c[2]==i and c[1] in s.mod);L=g(o,'TransformLink')[1][0].reshape(4,4).T;T=g(o,'Transform')[1][0].reshape(4,4).T
                w=np.zeros(len(s.V))
                try: w[g(o,'Indexes')[1][0]]=g(o,'Weights')[1][0]
                except StopIteration: pass
                s.B.append((b,L,T));W.append(w)
            s.W=np.array(W).T;s.W/=np.maximum(s.W.sum(1,keepdims=True),1e-9)
        cu={o[1][0]:(g(o,'KeyTime')[1][0]/46186158000,g(o,'KeyValueFloat')[1][0].astype(float)) for o in O if o[0]=='AnimationCurve'}
        nod={c[1]:(c[2],c[3].decode()[4]) for c in C if c[0]==b'OP' and c[2] in s.mod and c[3].startswith(b'Lcl')}
        s.an={}
        for c in C:
            if c[0]==b'OP' and c[1] in cu and c[2] in nod: m,k=nod[c[2]];s.an[(m,k,'XYZ'.index(c[3].decode()[-1]))]=cu[c[1]]
        s.dur=max([t[-1] for t,_ in s.an.values()] or [0])
        # varios movimientos en un archivo: pila -> capa -> nodo
        capa={c[1]:c[2] for c in C if c[0]==b'OO'};s.mov={}
        for o in O:
            if o[0]=='AnimationStack':
                L={i for i,q in capa.items() if q==o[1][0]};an={}
                for c in C:
                    if c[0]==b'OP' and c[1] in cu and c[2] in nod and capa.get(c[2]) in L: mm,kk=nod[c[2]];an[(s.nom[mm],kk,'XYZ'.index(c[3].decode()[-1]))]=cu[c[1]]
                s.mov[o[1][1].split(b'\0')[0].decode()]=an
    def mundo(s,t=None,cambio=None):
        M={}
        for i in s.orden:
            d=s.loc[i];v={k:list(d[k]) for k in 'TRS'}
            if t is not None:
                for k in 'TRS':
                    for a in range(3):
                        if (i,k,a) in s.an: x,y=s.an[(i,k,a)];v[k][a]=np.interp(t,x,np.degrees(np.unwrap(np.radians(y))) if k=='R' else y)
            m=np.eye(4);m[:3,:3]=eul(v['R'])*np.array(v['S']);m[:3,3]=v['T']
            if cambio and s.nom[i] in cambio: m[:3,:3]=m[:3,:3]@cambio[s.nom[i]]
            M[i]=M[s.pad[i]]@m if i in s.pad else m
        return M
    def piel(s,M): return np.array([M[b]@np.linalg.inv(L) for b,L,T in s.B])
if __name__=='__main__':
    for p in sorted(glob.glob('/home/claude/m3d/mix/*/*.fbx')):
        m=Mix(p);print(p[-30:],m.V.min(0),m.V.max(0),m.dur,len(m.an))
        S=m.piel(m.mundo());print('reposo vs bind',np.abs(S-np.eye(4)).max());print('T*L',max(np.abs(L@T-np.eye(4)).max() for _,L,T in m.B))
        def h(i,n): 
            print(' '*n+m.nom[i],round(float(m.W[:,[b for b,_,_ in m.B].index(i)].sum()),1) if any(b==i for b,_,_ in m.B) else '');[h(k,n+1) for k,q in m.pad.items() if q==i]
        if m.dur>1: h(m.orden[0],0) ;an={m.nom[i] for i,_,_ in m.an};print('animados',len(an),[x for x in an if 'Bone' in x],'sin animar',[m.nom[i] for i in m.mod if m.nom[i] not in an and 'Bone' not in m.nom[i]])
