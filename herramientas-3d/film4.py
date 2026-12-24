from danza import *
import sys
k0=int(sys.argv[1]) if len(sys.argv)>1 else 0;FPS=24;Wd,Hd=600,750
LISTA=[('Hip_Hop_Dance_1',0,3.33),('Love_You_Pop_Dance',0,8),('Shake_It_Off_Dance',1.5,10),('Superlove_Pop_Dance',0,8.5),('Victory_Cheer',0,6.6)]
def cabeza(MS):
    """si mira demasiado al piso, le sube la barbilla"""
    o=[];R0=M0[idn['Head']][:3,:3]
    y=np.array([(M[idn['Head']][:3,:3]@R0.T@np.array([0,0,1.]))[1] for M in MS]);y=gf(y,FPS*.12);des=[idn['Head']]
    def hijos(i): return [i]+[z for k,q in m.pad.items() if q==i for z in hijos(k)]
    H=hijos(idn['Head'])
    for M,v in zip(MS,y):
        a=np.arcsin(np.clip(v,-1,1));meta=a if a>-.05 else -.05+(a+.05)*.25;q=meta-a
        if q>1e-3:
            fw=M[idn['Head']][:3,:3]@R0.T@np.array([0,0,1.]);e=np.cross(fw,[0,1,0]);e/=np.linalg.norm(e)+1e-9;G=rota(e,q);c=M[idn['Head']][:3,3];M=dict(M)
            for b in H: X=M[b].copy();X[:3,:3]=G@X[:3,:3];X[:3,3]=c+G@(X[:3,3]-c);M[b]=X
        o.append(M)
    return o
def caras(n,N,fps=FPS):
    """canta por sílabas, parpadea y guiña"""
    r=np.random.RandomState(len(n));c=['sonrisa']*N;i=int(fps*.5)
    if n=='Victory_Cheer':
        c=['feliz']*N
        for k in range(int(N*.62),N): c[k]='sonrisa' if (k//(fps))%2 else 'feliz'
        return c
    while i<N:
        for s in range(r.randint(5,9)): # frase cantada
            d=r.randint(2,5);g=['canta','canta_o'][r.randint(2)]
            for k in range(i,min(N,i+d)): c[k]=g
            i+=d
            for k in range(i,min(N,i+1)): c[k]='sonrisa'
            i+=1
        d=int(fps*r.uniform(.5,.9));g=['sonrisa','guino','feliz'][r.randint(3)]
        for k in range(i,min(N,i+d)): c[k]=g
        i+=d
    for k in range(int(fps*1.3),N-4,int(fps*2.4)):
        if c[k]=='sonrisa':
            for j in range(3): c[k+j]='parpadeo'
    return c
def prepara(n,a,b,fps=FPS):
    MS=cabeza(nivela(cuadros(n,fps,a,b))[0]);pp,ps=suelo(MS);ps=gf(np.minimum(ps,np.median(ps)+.045),.8);x=gf(np.array([M[idn['Hips']][0,3] for M in MS]),fps*.8)
    d=np.stack([-x*.85,-ps,np.zeros(len(MS))],1);fi=Fis()
    for _ in range(25): fi.paso(MS[0])
    return [fi.paso(M,dt=1/fps,sub=7) for M in MS],d,pp
if __name__=='__main__':
    TX=cara.texturas();Yh=600*Hd/900;Dc=6.;E=335;f=E*Dc;hc=(705-Yh)/E
    st=cv2.imread('/mnt/user-data/uploads/7b8a6c82-image.png').astype('f4')/255;k=Hd/st.shape[0];st=cv2.resize(st,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);x0=(st.shape[1]-Wd)//2;st=st[:Hd,x0:x0+Wd]
    def proy(p): z=Dc-p[...,2];return np.stack([Wd/2+p[...,0]*f/z,Yh+(hc-p[...,1])*f/z],-1)
    q=np.zeros((Hd//4,Wd//4),'f4');cv2.ellipse(q,(Wd//8,int(705/4)),(int(E*.8/4),int(E*.1/4)),0,0,360,1,-1);q=cv2.resize(cv2.GaussianBlur(q,(0,0),4),(Wd,Hd))[...,None];base=st*.72+q*np.array([.30,.24,.19],'f4');yy=np.arange(Hd)[:,None,None]
    for j,(n,a,b) in enumerate(LISTA):
        MS,d,pp=prepara(n,a,b);C=caras(n,len(MS))
        for i,M in enumerate(MS):
            if i%2!=k0: continue
            X=np.eye(4);X[:3,3]=d[i];ren.T=np.ascontiguousarray(TX[C[i]]);P,nn=deforma({b_:X@v for b_,v in M.items()});z=Dc-P[:,2]
            G=np.stack([P[:,0]/z*Dc,(P[:,1]-hc)/z*Dc,P[:,2]],1).astype('f4');o=rig.pinta(G,nn,w=Wd,h=Hd,esc=E,uc=(Yh-Hd/2)/E)
            G2=np.stack([P[:,0]/z*Dc,(-P[:,1]-hc)/z*Dc,P[:,2]],1).astype('f4');r=rig.pinta(G2,nn*np.array([1,-1,1],'f4'),w=Wd//2,h=Hd//2,esc=E/2,uc=(Yh/2-Hd/4)/(E/2),toon=False);r=cv2.GaussianBlur(cv2.resize(r,(Wd,Hd)),(0,0),2)*(.42*np.clip(1-(yy-705)/(E*.75),0,1)).astype('f4')
            s=np.zeros((Hd,Wd),'f4')
            for l in PI:
                u=pp[l][i]+d[i];al=max(0,u[:,1].min());g=u.copy();g[:,1]=0;t=np.zeros((Hd,Wd),'f4');cv2.fillConvexPoly(t,cv2.convexHull(proy(g).astype('f4')).astype(int),1);s=np.maximum(s,cv2.GaussianBlur(t,(0,0),2.2+al*60)*np.exp(-al*7))
            im=r[...,:3]+base*(1-r[...,3:]);im=im*(1-.85*s[...,None]);im=o[...,:3]+im*(1-o[...,3:]);cv2.imwrite(f'cd/{j}_{i:03d}.jpg',(np.clip(im,0,1)*255).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,95])
    print('fin',k0)
