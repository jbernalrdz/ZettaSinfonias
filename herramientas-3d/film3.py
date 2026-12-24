# Entrada al escenario: botas niveladas, pies plantados y cámara con la perspectiva real del piso
from mov import *
import sys,pickle,cara,ren
from scipy.ndimage import gaussian_filter1d as gf
PI=pickle.load(open(B+'pies.pkl','rb'));Nf=179
def pt(S,s): A=(WW[s][:,:,None,None]*S[IX[s]][:,:,:3,:]).sum(1);return ((A[:,:,:3]@Qf[s][:,:,None])[:,:,0]+A[:,:,3])
def nivela(M):
    """la bota de plataforma quedó 44° hacia arriba: la baja y limita cuánto apunta la punta al piso"""
    R=dict(M);S=m.piel(M).astype('f4')
    for l in PI:
        a=pt(S,PI[l][0]).mean(0);b=pt(S,PI[l][1]).mean(0);v=b-a;h=np.hypot(v[0],v[2]);ang=np.degrees(np.arctan2(v[1],h));x=ang-OFF;y=40*np.tanh(x/40) if x<0 else 28*np.tanh(x/28)
        lado=np.cross([0,1,0],[v[0]/h,0,v[2]/h]);K=np.array([[0,-lado[2],lado[1]],[lado[2],0,-lado[0]],[-lado[1],lado[0],0]]);q=np.radians(ang-y);G=np.eye(3)+np.sin(q)*K+(1-np.cos(q))*K@K
        c=M[idn[l+'Foot']][:3,3]
        for b_ in('Foot','ToeBase'): X=R[idn[l+b_]].copy();X[:3,:3]=G@X[:3,:3];X[:3,3]=c+G@(X[:3,3]-c);R[idn[l+b_]]=X
    return R
OFF=44.5
# recorrido real: el pie apoyado no se mueve
MS=[nivela(m.mundo(i/30)) for i in range(Nf)]
suela={l:np.concatenate(PI[l]) for l in PI};pp={l:[] for l in PI}
for M in MS:
    S=m.piel(M).astype('f4')
    for l in suela: pp[l].append(pt(S,suela[l]))
pp={l:np.array(v) for l,v in pp.items()};bajo={l:pp[l][:,:,1].min(1) for l in pp};piso=np.minimum(*bajo.values())
ce={l:np.array([p[np.argsort(p[:,1])[:60]].mean(0) for p in pp[l]]) for l in pp}
paso=np.zeros((Nf,2))
# velocidad del pie apoyado = avance del cuerpo; se ignoran los cambios de pie
med={l:pp[l].mean(1) for l in pp}
for i in range(1,Nf):
    w=[];d=[]
    for l in pp: d.append((med[l][i]-med[l][i-1])[[0,2]]);w.append(np.exp(-(max(bajo[l][i]-piso[i],0)+max(bajo[l][i-1]-piso[i-1],0))/.008)*(1 if d[-1][1]<.004 else 1e-3)+1e-9)
    w=np.array(w)/sum(w);paso[i]=-(w[0]*d[0]+w[1]*d[1])
paso[:,1]=np.clip(paso[:,1],0,.06);paso[:,0]=np.clip(paso[:,0],-.01,.01);paso=gf(paso,1.2,axis=0);raiz=np.cumsum(paso,0);piso=gf(piso,.7)
if __name__=='__main__':
    print('recorrido',raiz[-1],'por cuadro',np.percentile(paso[1:,1],[0,10,50,90,100]).round(3),'piso',piso.min(),piso.max())
    des=np.zeros((Nf,3));des[:,[0,2]]=raiz-raiz[-1];des[:,1]=-piso;des[:,0]-=np.linspace(des[0,0],0,Nf)
    k0=int(sys.argv[1]);Wd,Hd=720,900;Yh=600;Dc=6.;E=400;f=E*Dc;hc=(848-Yh)/E
    st=cv2.imread('/mnt/user-data/uploads/7b8a6c82-image.png').astype('f4')/255;k=Hd/st.shape[0];st=cv2.resize(st,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);x0=(st.shape[1]-Wd)//2;st=st[:Hd,x0:x0+Wd]
    fi=Fis();TX=cara.texturas()
    def gesto(i):
        for a in(16,78,146):
            if a<=i<a+4: return 'parpadeo'
        if 34<=i<66: return 'feliz'
        if 98<=i<134: return 'guino'
        if i>=156: return 'feliz'
        return 'sonrisa'
    for _ in range(25): fi.paso(MS[0])
    def proy(p): z=Dc-p[...,2];return np.stack([Wd/2+p[...,0]*f/z,Yh+(hc-p[...,1])*f/z],-1),z
    for i in range(Nf):
        X=np.eye(4);X[:3,3]=des[i];M={b:X@v for b,v in fi.paso(MS[i]).items()}
        if i%2!=k0: continue
        ren.T=np.ascontiguousarray(TX[gesto(i)]);P,n=deforma(M);z=Dc-P[:,2];hp=M[idn['Hips']][:3,3];zc=Dc-hp[2];e=f/zc
        vis=-np.stack([P[:,0],P[:,1]-hc,-z],1);vis/=np.linalg.norm(vis,axis=1)[:,None]
        G=np.stack([P[:,0]/z*zc,(P[:,1]-hc)/z*zc,P[:,2]-hp[2]],1).astype('f4');o=rig.pinta(G,n,w=Wd,h=Hd,esc=e,uc=(Yh-Hd/2)/e)
        # reflejo real: el mismo modelo de cabeza bajo el piso
        G2=np.stack([P[:,0]/z*zc,(-P[:,1]-hc)/z*zc,P[:,2]-hp[2]],1).astype('f4');n2=n*np.array([1,-1,1],'f4');r=rig.pinta(G2,n2,w=Wd//2,h=Hd//2,esc=e/2,uc=(Yh/2-Hd/4)/(e/2),toon=False);r=cv2.resize(r,(Wd,Hd))
        yy=np.arange(Hd)[:,None,None];pie=proy(np.array([hp[0],0,hp[2]]))[0][1];r=cv2.GaussianBlur(r,(0,0),2.2)*(.42*np.clip(1-(yy-pie)/(e*.75),0,1)).astype('f4')
        # luz del seguidor y sombra de contacto por bota
        q=np.zeros((Hd//4,Wd//4),'f4');c=proy(np.array([hp[0],0,hp[2]]))[0]/4;a=[proy(np.array([hp[0],0,hp[2]+s]))[0][1]/4 for s in(-.75,.75)];cv2.ellipse(q,(int(c[0]),int(sum(a)/2)),(int(e*.75/4),max(2,int((a[1]-a[0])/2))),0,0,360,1,-1);q=cv2.resize(cv2.GaussianBlur(q,(0,0),3.5),(Wd,Hd))[...,None]
        s=np.zeros((Hd,Wd),'f4')
        for l in PI:
            u=pp[l][i]+des[i];alto=max(0,u[:,1].min());g=u.copy();g[:,1]=0;h_=cv2.convexHull(proy(g)[0].astype('f4')).astype(int);t=np.zeros((Hd,Wd),'f4');cv2.fillConvexPoly(t,h_,1);s=np.maximum(s,cv2.GaussianBlur(t,(0,0),2.5+alto*70)*np.exp(-alto*7))
        im=st*.72+q*np.array([.30,.24,.19],'f4');im=r[...,:3]+im*(1-r[...,3:]);im*=1-.85*s[...,None];im=o[...,:3]+im*(1-o[...,3:])
        cv2.imwrite(f'cu/{i:03d}.jpg',(np.clip(im,0,1)*255).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,96])
