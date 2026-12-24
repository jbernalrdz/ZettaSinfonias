# Escribe z3/malla.bin, zetta_g.webp y relieve_g.webp: la Zetta detallada
from mov import *
import json,struct,cara,luz
OUT='/home/claude/ritmo/juego/z3/';d=np.load('medio.npz');V0,F,uv,W=d['V'],d['F'],d['UV'],d['W'].astype(float);N=np.load('medio_n.npz')['N'];n=len(V0);nb=[m.nom[b] for b,_,_ in m.B]
ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
a0=np.stack([ren.V[:,0],ren.V[:,2],-ren.V[:,1]],1)[d['vi']];Qr,Nr,C,Z=cara.frente();R=cara.R;x0,x1,y0,y1=190,834,380,860
fx=512+a0[:,0]*cara.ES/2;fy=512-(a0[:,1]-.72)*cara.ES/2;fu=np.stack([(fx-x0)/(x1-x0),(fy-y0)/(y1-y0)],1);dentro=(fu>-.1).all(1)&(fu<1.1).all(1);px=np.clip(fx*2,0,R-1).astype(int);py=np.clip(fy*2,0,R-1).astype(int);zi=cv2.dilate(Z,np.ones((5,5)))[py,px]/cara.ES;ca=dentro&(zi-a0[:,2]<.014)&(N[:,2]>.02);print('cara',ca.sum())
cab=[];blobs=[]
def pon(k,a): a=np.ascontiguousarray(a);b=a.tobytes();o=sum(len(x) for x in blobs);cab.append((k,a.dtype.str,o,a.size));blobs.append(b+b'\0'*((-len(b))%4))
esc=1.95;T=cv2.imread('medio_color.png');cb=W[:,[i for i,x in enumerate(nb) if x.startswith('Bone_') or x=='Head']].sum(1);S=cv2.cvtColor(T,cv2.COLOR_BGR2HSV)[np.clip((1-uv[:,1])*2047,0,2047).astype(int),np.clip(uv[:,0]*2047,0,2047).astype(int),1];pe=np.clip((cb-.4)/.3,0,1)*(S<60)*(~ca);AO=luz.oclusion(V0.astype('f4'),N,F)
pon('p',np.round(V0/esc*32767).astype('<i2'));pon('n',np.round(np.c_[N,np.zeros(n)]*127).astype('i1'));pon('u',np.round(np.c_[uv[:,0],1-uv[:,1]]*65535).clip(0,65535).astype('<u2'));pon('b',ix.astype('u1'));pon('w',wq.astype('u1'));pon('f',np.c_[np.round(np.clip(fu,-.5,1.5)*16000),ca*16000].astype('<i2'));pon('a',np.round(np.c_[AO,pe]*255).clip(0,255).astype('u1'))
# orden de triángulos amable con la tarjeta gráfica
c=V0[F].mean(1);o=np.lexsort((c[:,0].round(2),c[:,2].round(2),(c[:,1]*25).astype(int)));pon('i',F[o].astype('<u2'))
H=json.dumps(dict(esc=esc,cab=cab,ni=int(F.size)),separators=(',',':')).encode();H+=b' '*((-len(H))%4);open(OUT+'malla.bin','wb').write(struct.pack('<I',len(H))+H+b''.join(blobs))
cv2.imwrite(OUT+'zetta_g.webp',T,[cv2.IMWRITE_WEBP_QUALITY,86]);r=cv2.imread('medio_rel.png');r=cv2.resize(r,(1536,1536),interpolation=cv2.INTER_AREA);cv2.imwrite(OUT+'relieve_g.webp',r,[cv2.IMWRITE_WEBP_QUALITY,84])
