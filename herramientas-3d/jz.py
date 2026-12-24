from danza import *
import film4
J=['Hips','LeftHand','RightHand','LeftFoot','RightFoot','Head','LeftForeArm','RightForeArm']
def acentos(n,a=0,b=None):
    MS=cuadros(n,60,a,b);P=np.array([[M[idn[q]][:3,3] for q in J] for M in MS]);v=np.linalg.norm(np.diff(P,axis=0),axis=2)*60;e=gf(v.sum(1),3);ac=np.maximum(gf(-np.diff(e),2),0);t=np.arange(len(ac));r=[]
    for bpm in np.arange(80,182,.5):
        T=3600/bpm;z=(ac*np.exp(2j*np.pi*t/T)).sum()/ac.sum();r.append((abs(z),bpm,(np.angle(z)/(2*np.pi)*60/bpm)%(60/bpm)))
    r.sort(reverse=True);print(n,'giro',np.degrees(np.unwrap([np.arctan2(*(M[idn['Hips']][:3,:3]@M0[idn['Hips']][:3,:3].T@np.array([0,0,1.]))[[0,2]]) for M in MS]))[::15].round().astype(int).tolist());print('  ',[(round(a,3),b,round(c,3)) for a,b,c in r[:7]],'cierre',round(float(np.linalg.norm(P[0]-P[-1],axis=1).max()),3),'x',P[:,0,0].min().round(2),P[:,0,0].max().round(2))
def hoja(n,ts,f):
    MS=film4.cabeza(nivela(cuadros(n,30))[0]);_,ps=suelo(MS);o=[]
    for t in ts:
        i=min(len(MS)-1,int(t*30));X=np.eye(4);X[1,3]=-min(ps[i],np.median(ps)+.045);X[0,3]=-MS[i][idn['Hips']][0,3]*.85
        P,nn=deforma({b:X@v for b,v in MS[i].items()});r=rig.pinta(P.astype('f4'),nn,w=190,h=300,esc=140,uc=.93)
        im=(np.clip(r[...,:3]+.35*(1-r[...,3:]),0,1)*255).astype('u1').copy();cv2.putText(im,f'{t:.1f}',(4,16),0,.5,(255,255,255),1,cv2.LINE_AA);o.append(im)
    c=10
    while len(o)%c:o.append(np.zeros_like(o[0]))
    cv2.imwrite(f,np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
if __name__=='__main__':
    for n in('jazz_danc','Denim_Pop_Dance','Cherish_Pop_Dance'): acentos(n)
    hoja('jazz_danc',np.arange(0,2.73,.137),'jz1.png');hoja('Denim_Pop_Dance',np.arange(0,16,.4),'jz2.png');hoja('Cherish_Pop_Dance',np.arange(0,15.6,.4),'jz3.png')
