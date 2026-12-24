# Empaca a Zetta 3D para el juego: malla ligera, huesos, bailes, caras y textura
from danza import *
import film4,json,struct,llora,vuela,guitarra,neon
OUT='/home/claude/ritmo/juego/z3/';os.makedirs(OUT,exist_ok=True)
d=np.load(B+'lp.npz');V0,F,UVl=d['V'],d['F'],d['UV'];N=np.load(B+'lpn.npy');n=len(V0)
uv=np.zeros((n,2),'f4');uv[F.ravel()]=UVl.reshape(-1,2);assert np.abs(uv[F.ravel()]-UVl.reshape(-1,2)).max()<1e-6
nb=[m.nom[b] for b,_,_ in m.B];K=len(nb)
# pesos: sin mezclar pelo con brazos
W=m.W.copy();pelo=np.array([x.startswith('Bone_') and int(x[5:])>=28 for x in nb]);brz=np.array([any(k in x for k in('Arm','Hand')) for x in nb]);ph=W[:,pelo].sum(1);pb=W[:,brz].sum(1);W[np.ix_(ph>pb,brz)]=0;W[np.ix_(ph<=pb,pelo)]*=(pb[ph<=pb]<.02)[:,None];W/=W.sum(1,keepdims=True)
ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
# textura: quita las manchas oscuras de la piel
T1=cv2.imread(glob.glob(B+'mix/*/*Walk.png')[0]);mm=np.zeros((2048,2048),'u1');hs=W[:,[i for i,x in enumerate(nb) if 'UpLeg' in x or x.endswith('Leg')]].sum(1)>.5
for f in F:
    if hs[f].all() and .45<V0[f,1].mean()<1.0: cv2.fillConvexPoly(mm,np.round(np.stack([uv[f,0],1-uv[f,1]],1)*2047).astype(int),255)
g=cv2.medianBlur(T1,61).astype(int);piel=(g[...,2]>225)&(g[...,2]-g[...,0]>14)&(mm>0);ti=T1.astype(int);verde=cv2.dilate(((ti[...,1]>ti[...,2]+12)|((ti[...,2]-ti[...,0]>70))).astype('u1'),np.ones((41,41)))>0;man=(piel&~verde&((g.sum(2)-ti.sum(2))>45)).astype('u1');nc,lb,stt,_=cv2.connectedComponentsWithStats(man);ok=np.isin(lb,[i for i in range(1,nc) if 6<stt[i,4]<900]);ok=cv2.dilate(ok.astype('u1'),np.ones((9,9)));print('manchas',ok.sum());T1=cv2.inpaint(T1,ok,5,cv2.INPAINT_TELEA)
cv2.imwrite(OUT+'zetta.webp',T1,[cv2.IMWRITE_WEBP_QUALITY,88])
# caras: recorte frontal con transparencia
Qr,Nr,C,Z=cara.frente();X,_,_=cara.expres(C);R=cara.R;S2=R/1024;x0,x1,y0,y1=190,834,380,860;ORD=['normal','sonrisa','feliz','guino','canta','canta_o','parpadeo','triste','llora','llora2'];cw,ch=400,298;at=np.zeros((ch*3,cw*4,4),'f4')
for j,k in enumerate(ORD):
    dif=(np.abs(X[k].astype(int)-X['normal']).max(2)>2).astype('u1');dif=cv2.morphologyEx(dif,cv2.MORPH_CLOSE,np.ones((9,9)));a=cv2.GaussianBlur(cv2.dilate(dif,np.ones((3,3))).astype('f4'),(0,0),1.6);c=np.dstack([X[k].astype('f4'),a*255])[int(y0*S2):int(y1*S2),int(x0*S2):int(x1*S2)];at[(j//4)*ch:(j//4+1)*ch,(j%4)*cw:(j%4+1)*cw]=cv2.resize(c,(cw,ch),interpolation=cv2.INTER_AREA)
at[:2]=0;cv2.imwrite(OUT+'caras.webp',np.clip(at,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,90])
# coordenadas de la cara por vértice (en la escala original del modelo detallado)
a0=np.stack([ren.V[:,0],ren.V[:,2],-ren.V[:,1]],1);lo,hi=a0.min(0),a0.max(0);kk=((m.V.max(0)-m.V.min(0))/(hi-lo))[1];Vo=(V0-(m.V.min(0)+m.V.max(0))/2)/kk+(lo+hi)/2
fx=512+Vo[:,0]*cara.ES/2;fy=512-(Vo[:,1]-.72)*cara.ES/2;fu=np.stack([(fx-x0)/(x1-x0),(fy-y0)/(y1-y0)],1);dentro=(fu>-.1).all(1)&(fu<1.1).all(1);zi=np.full(n,-9.);px=np.clip(fx*2,0,R-1).astype(int);py=np.clip(fy*2,0,R-1).astype(int);Zm=cv2.dilate(Z,np.ones((5,5)));zi=Zm[py,px]/cara.ES;ca=dentro&(zi-Vo[:,2]<.014)&(N[:,2]>.02);print('vértices de cara',ca.sum())
cab=[];blobs=[]
def pon(k,a): a=np.ascontiguousarray(a);b=a.tobytes();o=sum(len(x) for x in blobs);cab.append((k,a.dtype.str,o,a.size));blobs.append(b+b'\0'*((-len(b))%4))
esc=1.95
pon('p',np.round(V0/esc*32767).astype('<i2'));pon('n',np.round(np.c_[N,np.zeros(n)]*127).astype('i1'));pon('u',np.round(np.c_[uv[:,0],1-uv[:,1]]*65535).clip(0,65535).astype('<u2'));pon('b',ix.astype('u1'));pon('w',wq.astype('u1'));pon('f',np.c_[np.round(np.clip(fu,-.5,1.5)*16000),ca*16000].astype('<i2'));import luz;AO=luz.oclusion(V0,N/np.linalg.norm(N,axis=1,keepdims=True),F);luz.relieve(OUT+'relieve.webp');print('ao',np.percentile(AO,[1,10,50,90]))
Tc=cv2.cvtColor(T1,cv2.COLOR_BGR2HSV)[np.clip((1-uv[:,1])*2047,0,2047).astype(int),np.clip(uv[:,0]*2047,0,2047).astype(int)];cb=W[:,[i for i,x in enumerate(nb) if x.startswith('Bone_') or x=='Head']].sum(1);pe=np.clip((cb-.4)/.3,0,1)*(Tc[:,1]<60)*(~ca)
pon('a',np.round(np.c_[AO,pe]*255).clip(0,255).astype('u1'));pon('i',F.astype('<u2'))
sk={b:i for i,(b,_,_) in enumerate(m.B)};pon('L',np.array([np.linalg.inv(L)[:3] for _,L,_ in m.B]).astype('<f4'))
ch=set(b for c in CH for b in c);fij=[b for b,_,_ in m.B if b not in ch];CJ=[]
for c,t in zip(CH,TIP):
    pa=m.pad[c[0]];iv=np.linalg.inv(M0[pa]);CJ.append(dict(p=sk[pa],b=[sk[b] for b in c],l=[(iv@M0[b])[:3].round(5).ravel().tolist() for b in c],t=(iv@M0[c[-1]]@np.array([0,t,0,1]))[:3].round(5).tolist()))
def quat(R):
    from scipy.spatial.transform import Rotation as Ro
    return Ro.from_matrix(R).as_quat()
def clip(k,n_,a=0,b=None,MS=None,fijo=None):
    MS=MS or film4.cabeza(nivela(cuadros(n_,30,a,b))[0]);pp,ps=suelo(MS);ps=gf(np.minimum(ps,np.median(ps)+.045),.8);x=gf(np.array([M[idn['Hips']][0,3] for M in MS]),24)
    if fijo is not None: ps=np.full(len(MS),fijo);x=x*0
    A=np.zeros((len(MS),len(fij),7))
    for i,M in enumerate(MS):
        A[i,:,:4]=quat(np.array([M[b][:3,:3] for b in fij]));A[i,:,4:]=np.array([M[b][:3,3] for b in fij])-[x[i]*.85,ps[i],0]
    for i in range(1,len(MS)): s=(A[i,:,:4]*A[i-1,:,:4]).sum(1)<0;A[i,s,:4]*=-1
    A[...,:4]*=32767;A[...,4:]*=32767/2.5;pon('A'+k,np.round(A).clip(-32767,32767).astype('<i2'));print(k,len(MS));return len(MS)
def bucle(n):
    """baile corto que avanza: lo deja en su lugar y cierra con el primer cuadro"""
    MS=film4.cabeza(nivela(cuadros(n,30))[0]);z=[M[idn['Hips']][2,3] for M in MS];x=np.arange(len(MS));a,c=np.polyfit(x,z,1);o=[]
    for i,M in enumerate(MS): X=np.eye(4);X[2,3]=-(a*i+c)+.02;o.append({b:X@v for b,v in M.items()})
    return o+[o[0]]
AN={'sl':clip('sl','Superlove_Pop_Dance'),'si':clip('si','Shake_It_Off_Dance',0,11),'te':clip('te','Love_You_Pop_Dance'),'vi':clip('vi','Victory_Cheer'),'ca':clip('ca','Red_Carpet_Walk'),'ll':clip('ll','',MS=[llora.pose(llora.ss(0,.8,i/30),max(0,i/30-.8)) for i in range(145)]),'co':clip('co','',MS=nivela(cuadros('Running',30,0,.6334))[0],fijo=.037),'ci':clip('ci','',MS=[vuela.vuelo(i/30) for i in range(61)],fijo=0.),'jz':clip('jz','',MS=bucle('jazz_danc')),'ch':clip('ch','Cherish_Pop_Dance'),'de':clip('de','Denim_Pop_Dance',0,8.5),'gu':clip('gu','',MS=[guitarra.solo(i/15) for i in range(241)])}
GUIA=[]
for k,Fn in(('tc',neon.teclado),('mi',neon.micro),('ci',neon.cinta)):
    r=[Fn(i/15) for i in range(241)];AN[k]=clip(k,'',MS=[a for a,_ in r],fijo=0.)
    if k!='tc': pon('G'+k,np.round(np.array([b for _,b in r])*10000).astype('<i2').reshape(-1))
import film3;av=np.r_[film3.raiz[:,1],film3.raiz[-1,1]][:AN['ca']];print('avance',av[-1])
# voz de We Are One Tonight: una letra cada 0.08 s
E=np.load('voz.npy');tt=np.arange(len(E))*551/22050;mu=gf(E,16);o=''
for t in np.arange(0,84,.08):
    i=min(len(E)-1,int(t/(551/22050)));can=any(a<=t<=b for a,b in((10.2,31.8),(33,47.9),(57,72.6),(73.2,79)));o+='-' if not can or E[i]<.1 else 'A' if E[i]>mu[i]*1.02 else 'O'
o=''.join(o);print(o)
def hij(i): return [i]+[z for k,q in m.pad.items() if q==i for z in hij(k)]
H=json.dumps(dict(manos=[sk[idn['LeftHandMiddle1']],sk[idn['RightHandMiddle1']]],tecl=[neon.RAD,neon.ALT,neon.CZ],guit=guitarra.puntos(),avance=av.round(4).tolist(),arriba=[sk[b] for b in hij(idn['Spine2']) if b in fij],esc=esc,cab=cab,fij=[sk[b] for b in fij],cad=CJ,an=AN,cap=[(sk[idn[a]],sk[idn[b]],r) for a,b,r in CAP],cabeza=sk[idn['Head']],cuello=sk[idn['Neck']],pecho=sk[idn['Spine2']],nh=K,ni=int(F.size)),separators=(',',':')).encode();H+=b' '*((-len(H))%4)
open(OUT+'zetta.bin','wb').write(struct.pack('<I',len(H))+H+b''.join(blobs));json.dump(o,open('voz_wao.json','w'))
