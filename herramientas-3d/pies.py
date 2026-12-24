from mov import *
# altura de talón y punta de cada bota y avance del pie apoyado
idx={}
for l in('Left','Right'):
    w=np.zeros(len(Q))
    for b in('Foot','ToeBase'):
        k=[m.nom[x] for x,_,_ in m.B].index(l+b);w+=(WW*(IX==k)).sum(1)
    s=np.where((w>.7)&(Q[:,1]<.03))[0];z=Q[s,2];print(l,len(s),z.min(),z.max(),Q[s,0].min(),Q[s,0].max())
    idx[l]=(s[z<np.percentile(z,12)],s[z>np.percentile(z,88)])
import pickle;pickle.dump(idx,open('pies.pkl','wb'))
prev=None
for i in range(0,90,2):
    M=m.mundo(i/30);S=m.piel(M).astype('f4');r=[]
    for l in idx:
        for s in idx[l]: A=(WW[s][:,:,None,None]*S[IX[s]][:,:,:3,:]).sum(1);p=(A[:,:,:3]@Qf[s][:,:,None])[:,:,0]+A[:,:,3];r.append(p.mean(0))
    print(i,' '.join('%s y%.3f z%.2f x%.2f |'%(n,p[1],p[2],p[0]) for n,p in zip(('Ltal','Lpun','Rtal','Rpun'),r)))
