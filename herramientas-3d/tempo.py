from danza import *
import subprocess
from scipy.signal import find_peaks
for n in('Superlove_Pop_Dance','Shake_It_Off_Dance'):
    MS=cuadros(n,60);J=['Hips','LeftHand','RightHand','LeftFoot','RightFoot','Head','LeftForeArm','RightForeArm'];P=np.array([[M[idn[b]][:3,3] for b in J] for M in MS]);v=np.linalg.norm(np.diff(P,axis=0),axis=2)*60;e=gf(v.sum(1),3);ac=-np.diff(e);ac=np.maximum(gf(ac,2),0) # frenadas = acentos
    best=[]
    for bpm in np.arange(85,160,.5):
        T=60/bpm*60;t=np.arange(len(ac))
        for h in(1,):
            z=(ac*np.exp(2j*np.pi*t/T)).sum()/ac.sum();best.append((abs(z),bpm,(-np.angle(z)/(2*np.pi))%1*60/bpm*-1%(60/bpm)))
    best.sort(reverse=True);print(n,len(MS)/60,[(round(a,3),b,round(c,3)) for a,b,c in best[:8]])
# voz: canal central, banda vocal, armónica
def pcm(ch):
    r=subprocess.run(['ffmpeg','-v','error','-i','/home/claude/ritmo/juego/snd/m_weareone.mp3','-f','f32le','-ac','2','-ar','22050','-'],capture_output=True).stdout;return np.frombuffer(r,'f4').reshape(-1,2)
x=pcm(0);N=2048;hop=551;w=np.hanning(N);S=lambda y:np.abs(np.fft.rfft(np.stack([y[i:i+N]*w for i in range(0,len(y)-N,hop)]),axis=1));Lm,Rm=S(x[:,0]),S(x[:,1]);Mi=S(x.mean(1));Si=S((x[:,0]-x[:,1])/2);ce=np.maximum(Mi-1.3*Si,0)
fz=np.fft.rfftfreq(N,1/22050);har=median_filter(ce,(9,1));per=median_filter(ce,(1,17));H=ce*(har**2/(har**2+per**2+1e-9));b=(fz>280)&(fz<3600);E=np.log1p(H[:,b]).sum(1)/b.sum();E=gf(E,1.5);np.save('voz.npy',E)
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
fig,a=plt.subplots(2,1,figsize=(18,7));t=np.arange(len(E))*hop/22050;a[0].plot(t,E,lw=.6);a[0].set_xticks(range(0,86,4));a[0].grid();a[1].imshow(np.log1p(H[:,(fz>150)&(fz<4000)]).T,origin='lower',aspect='auto',extent=[0,t[-1],150,4000]);plt.tight_layout();plt.savefig('voz.png',dpi=70)
