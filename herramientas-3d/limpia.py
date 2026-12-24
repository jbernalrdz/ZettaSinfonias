from hornea import *
cl=np.load('cl.npy')[d['vi']];C=cv2.imread('medio_color.png').reshape(-1,3);nb=[m.nom[x] for x,_,_ in m.B]
q=np.where(np.linalg.norm(V-[-.227,1.355,-.017],axis=1)<.012)[0];fq=np.isin(F,q).any(1);t=np.isin(mi,np.where(fq)[0]);print('parche BGR',np.median(C[t],0),'pelo',np.median(C[mk&np.isin(mi,np.where((cl[F]==2).all(1))[0])],0))
# 1. en el pelo, colores que no son de pelo
hp_=np.zeros(S*S,bool);hp_[mk]=(cl[F]==2).all(1)[mi[mk]];X=C.astype(int);sat=X.max(1)-X.min(1);med=np.median(X[hp_],0);raro=hp_&((X[:,0]-X[:,2]>27)&(X[:,1]-X[:,2]<14)|(X[:,1]-X[:,2]>40)&(P_:=np.zeros(S*S,bool)))
raro=(cv2.morphologyEx(raro.reshape(S,S).astype('u1'),cv2.MORPH_OPEN,np.ones((3,3)))>0);raro=(cv2.dilate(raro.astype('u1'),np.ones((9,9)))>0).ravel()&hp_;print('parches en pelo',raro.sum(),raro.sum()/hp_.sum())
pos=np.zeros((S*S,3),'f4');pos[mk]=P;ok2=np.where(hp_&~raro)[0];_,k=cKDTree(pos[ok2]).query(pos[raro],k=1,workers=2);C[raro]=C[ok2[k]]
# 2. manchas oscuras en la piel de las piernas
T1=C.reshape(S,S,3).copy();W=d['W'];hs_=W[:,[i for i,x in enumerate(nb) if 'UpLeg' in x or x.endswith('Leg')]].sum(1)>.5;fm=hs_[F].all(1)&(V[F].mean(1)[:,1]>.45)&(V[F].mean(1)[:,1]<1.0);mm=np.zeros(S*S,bool);mm[mk]=fm[mi[mk]];ti=T1.astype(int);pp=mm&(ti.reshape(-1,3)[:,2]>225)&(ti.reshape(-1,3)[:,2]-ti.reshape(-1,3)[:,0]>20)
# color de piel local: mediana de vecinos en 3D
bu=np.where(pp)[0];bu=bu[::7];tr=cKDTree(pos[bu]);al=np.where(mm)[0];D,I=tr.query(pos[al],k=40,workers=2);loc=np.median(C[bu[I]],1);dif=np.abs(C[al].astype(int)-loc).sum(1);x=C[al].astype(int);cerca=D[:,20]<.02;teal=(x[:,1]>x[:,2]+8);oro=(x[:,2]-x[:,0]>75);blanco=x.min(1)>225
s=np.zeros(S*S,'u1');s[al[cerca&(dif>30)&~teal&~oro&~blanco]]=1;v=np.zeros(S*S,'u1');v[al[teal|oro|blanco|~cerca]]=1
# solo manchas lejos de ligas, botas y falda (en 3D)
no=np.where(v)[0];D2,_=cKDTree(pos[no]).query(pos[s>0]);sq=np.where(s>0)[0];sq=sq[D2>.012];s[:]=0;s[sq]=1;s=(cv2.dilate(s.reshape(S,S),np.ones((7,7)))>0).ravel()&mm;print('manchas',s.sum());lo=np.zeros((S*S,3),'f4');lo[al]=loc;C[s]=lo[s]
C=C.reshape(S,S,3);C=C[fu[0],fu[1]];cv2.imwrite('medio_color.png',C)
