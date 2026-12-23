# Genera juego/partituras.js a partir de los golpes de cada canción. Uso, desde la carpeta del proyecto:
#   python3 herramientas/partituras.py      (necesita ffmpeg, numpy y scipy)
# Para agregar una canción: pon juego/snd/m_NOMBRE.mp3, súmala a CANCIONES y a SONGS en juego/reglas.js.
# Ninguna canción puede pasar de 90 segundos: "fin" la corta y el juego baja el volumen al final.
import numpy as np,subprocess,json,random
from scipy.signal import stft,butter,sosfilt
def load(n):
    p=subprocess.run(['ffmpeg','-v','error','-i',f'juego/snd/m_{n}.mp3','-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(p,np.float32)
sr=44100
MAX=90
# nombre, BPM, segundo aproximado del primer pulso, corcheas para repartir la intensidad, corchea donde termina
# (el acorde final cae 4 corcheas antes), y si las notas siguen la fuerza de cada sección (con dieciseisavos en difícil)
CANCIONES=[('weareone',120,.024,324,324,True),('rehearsal',120,.024,324,322,True),('bloom',150,.022,396,396,True)]
DIFS=[('facil',1.35),('normal',2.45),('dificil',3.75)] # notas por segundo buscadas
intro=8;out=[]
def experto(off,E,total,cut,S,bruto,pit,st,T,rng):
    """Cinco carriles para dos manos: 0, 1 y centro a la izquierda; centro, 3 y 4 a la derecha.
    Trabaja en medias corcheas (g). Una misma mano nunca repite antes de una corchea completa."""
    med=np.array([st[(T>off+(s+.5)*E-.025)&(T<off+(s+.5)*E+.025)].max() for s in range(total)]);rapida=E<.22
    fin=cut-4;ev={};holds={}
    for b in range(intro//8,(fin+7)//8):
        a=b*8;q=b/(fin/8);en=float(np.clip(bruto[a:a+8].mean()/bruto[8:].mean(),.75,1.25));cierre=b%8==7
        sl=[s for s in range(a,min(a+8,fin-1))];n8=min(8,round(8*min(1,en*(.74 if cierre else 1)+.02)))
        for s in sorted(sl,key=lambda s:-(S[s]+(.9 if s%2==0 else 0)))[:n8]: ev[2*s]=1
        largo=(b%4==2) and not cierre and a+4<fin-2
        if largo and 2*a in ev: holds[2*a]=8
        mx=(1 if rapida else 2)+(en>1)+(q>.6 and not rapida)-2*cierre
        op=sorted([s for s in sl if 2*s in ev and 2*s+2 in ev and not (largo and s<a+5)],key=lambda s:-med[s]);k=0
        for s in op:
            if k<mx: ev[2*s+1]=1;k+=1
        k=0
        for s in sorted([s for s in sl if s%2==0 and 2*s in ev],key=lambda s:-S[s]):
            if k<2+(q>.65) and S[s]>.1 and 2*s-1 not in ev and 2*s+1 not in ev and not (largo and s<a+5): ev[2*s]=2;k+=1
    notas=[];lt=[-9,-9];bu=[-9,-9];ll=[-1]*5;ult=1;prev=[None,None];rep=[0,0];uso=[0]*5;manos=[[0,1,2],[4,3,2]]
    gs=sorted(ev);tono=[pit[g//2] for g in gs]
    def carril(h,g,alto,otro=None):
        best=None
        for c in manos[h]:
            if g-ll[c]<2 or c==otro: continue
            p=abs(c/4-alto)*1.6+uso[c]*.16+(1.4 if c==prev[h] and rep[h]>=1 else .25 if c==prev[h] else 0)+rng.random()*.35
            if best is None or p<best[0]: best=(p,c)
        return best and best[1]
    def pon(h,g,c,d=0):
        notas.append([g/2 if g%2 else g//2,c,d]);rep[h]=rep[h]+1 if c==prev[h] else 0;prev[h]=c;lt[h]=g;ll[c]=g+2*d;bu[h]=g+2*d if d else -9
        for i in range(5): uso[i]*=.9
        uso[c]+=1
    for ix,g in enumerate(gs):
        ven=tono[max(0,ix-10):ix+11];alto=(sum(v<tono[ix] for v in ven)+.5*sum(v==tono[ix] for v in ven))/len(ven)
        libre=[h for h in(0,1) if g-lt[h]>=2 and g>bu[h]+1]
        if not libre: continue
        if ev[g]==2 and len(libre)==2:
            a=carril(0,g,.2);b2=carril(1,g,.8,a)
            if a is not None and b2 is not None: pon(0,g,a);pon(1,g,b2);continue
        h=1-ult if 1-ult in libre else libre[0]
        if len(libre)==2 and abs(alto-.5)>.3 and g+1 not in ev: h=int(alto>.5)
        c=carril(h,g,alto)
        if c is None: continue
        d=holds.get(g,0)//2
        if d and c==2: c=0 if h==0 else 4
        if d and g-ll[c]<2: d=0
        pon(h,g,c,d);ult=h
    notas=[z for z in notas if z[0]+z[2]<fin-.9]+[[fin,0,0],[fin,4,0]]
    return sorted(notas)
for (n,bpm,off0,total,cut,vivo),(li,(dif,nps)) in [(c,d) for c in CANCIONES for d in enumerate(DIFS)]:
    assert cut*30/bpm+1.2<=MAX,(n,'pasa de 90 segundos')
    x=load(n);B=60/bpm;E=B/2
    # desfase fino: ataque medio de los golpes a 1 ms
    env=np.abs(sosfilt(butter(2,3000,'hp',fs=sr,output='sos'),x));m=44;e=env[:len(env)//m*m].reshape(-1,m).mean(1);te=np.arange(len(e))*m/sr
    K=int(E*1000);h=np.zeros(K);c=np.zeros(K);i=((te%E)/E*K).astype(int)%K;np.add.at(h,i,e);np.add.at(c,i,1);h/=np.maximum(c,1)
    d=np.roll(h,-4)-np.roll(h,4);pk=int(np.argmax(d));fine=pk/K*E
    off=fine+round((off0-fine)/E)*E
    f,t,Z=stft(x,sr,nperseg=1024,noverlap=768);M=np.log1p(100*np.abs(Z));D=np.maximum(np.diff(M,axis=1),0);T=t[1:]
    st=D[(f>150)&(f<9000)].sum(0);st=st/np.convolve(st,np.ones(700)/700,'same')
    f2,t2,Z2=stft(x[::4],sr/4,nperseg=2048,noverlap=2048-256);P=np.abs(Z2)
    midi=69+12*np.log2(np.maximum(f2,1)/440);bank=np.array([[P[(midi>p-.5)&(midi<=p+.5)].sum(0)] for p in range(55,85)])[:,0]
    S=[];pit=[]
    for s in range(total):
        tt=off+s*E;S.append(st[(T>tt-.03)&(T<tt+.03)].max());k=(t2>tt+.03)&(t2<tt+E*.9);v=bank[:,k].mean(1) if k.any() else bank[:,0]
        pit.append(int(np.argmax(v)))
    S=np.array(S);bruto=S.copy();S=(S-S.mean())/S.std()
    # preferencia por el pulso segun la dificultad
    w=np.array([ [1.6,-9,.6,-9,1.2,-9,.6,-9],[1.0,-.5,.7,-.3,.9,-.5,.7,-.2],[.7,0,.55,.1,.7,0,.55,.15]][li])
    score=S*.8+np.array([w[s%8] for s in range(total)])
    rng=random.Random(7+li);sel=set();bars=total//8
    for b in range(intro//8,bars):
        q=b/bars;rise=.75+.5*q+(.12 if (b//4)%2 else -.06)
        if vivo: rise*=float(np.clip(bruto[b*8:b*8+8].mean()/bruto[8:].mean(),.75,1.25))
        if b%8==7: rise*=.72   # respiro al cerrar la frase
        k=max(2,round(nps*rise*8*E));k=min(k,[4,7,8][li])
        for s in sorted(range(b*8,b*8+8),key=lambda s:-score[s])[:k]: sel.add(s)
    sel=sorted(sel);notes=[];prev=1;prevs=-9;run=0
    i=0;busy=[-1]*4;hands={0:0,1:0,2:1,3:1};last=[-9]*4
    skip=-1
    for ix,s in enumerate(sel):
        if s<=skip: continue
        nxt=sel[ix+1] if ix+1<len(sel) else total
        dp=pit[s]-(pit[prevs] if prevs>=0 else pit[s]);lane=prev+(0 if abs(dp)<1 else (1 if dp>0 else -1)*(2 if abs(dp)>7 else 1))
        if lane<0 or lane>3: lane=prev+(2 if lane<0 else -2)
        gap=s-prevs
        if lane==prev:
            run+=1
            if gap<=1 or run>2: lane=[2,3,0,1][prev] if gap<=1 else (prev+rng.choice([1,3]))%4;run=0
        else: run=0
        if gap<=1 and s-last[lane]<=2 and li<2: 
            o=[q for q in range(4) if s-last[q]>2];lane=o[0] if o else lane
        # evita que se usen siempre los mismos carriles
        cnt=[sum(1 for z in notes[-16:] if z[1]==q) for q in range(4)]
        if cnt[lane]>6: lane=min((q for q in range(4) if q!=prev),key=lambda q:cnt[q])
        ln=0;bar=s//8
        if li>=1 and s%8 in(0,4) and (bar%4==(3 if li==1 else 1)) and s+4<total and s%8==0:
            ln=4;skip=s+(3 if li==1 else 1)
        elif li==0 and s%8==0 and bar%8==7 and s+4<total: ln=4;skip=s+4
        notes.append([s,lane,ln]);last[lane]=s+ln
        strong=S[s]>(1.35 if li==1 else .75) and s%2==0
        if ln==0 and ((li==1 and strong and s%4==0 and bar>8) or (li==2 and strong and s%4 in(0,2) and gap>1)):
            o=3-lane if li==1 else rng.choice([q for q in range(4) if q!=lane and hands[q]!=hands[lane]])
            if s-last[o]>1: notes.append([s,o,0]);last[o]=s
        prev=lane;prevs=s
    # difícil en canciones lentas: dieciseisavos sueltos donde la canción sí tiene un golpe intermedio
    if vivo and li==2 and bpm<140:
        med=np.array([st[(T>off+(s+.5)*E-.025)&(T<off+(s+.5)*E+.025)].max() for s in range(total)]);um=np.quantile(med,.72);por={z[0]:z for z in notes};ult=-9
        solos={z[0] for z in notes if z[2]==0 and sum(y[0]==z[0] for y in notes)==1}
        for s in range(intro+8,cut-6):
            if med[s]>um and s in solos and s+1 in solos and s-ult>=3:
                a,b2=por[s][1],por[s+1][1];q=[k for k in (range(2,4) if a<2 else range(0,2)) if k!=b2]
                if q: notes.append([s+.5,q[s%len(q)],0]);ult=s
        notes.sort()
    # nada puede caer en un carril con flor larga, y mientras se sostiene toca la otra mano
    holds=[z for z in notes if z[2]];cl=[]
    for z in notes:
        bad=[h for h in holds if h is not z and h[0]<=z[0]<=h[0]+h[2]+1]
        if bad:
            h=bad[0]
            if z[0]==h[0]: continue
            if hands[z[1]]==hands[h[1]]: z=[z[0],3-z[1],z[2]]
            if z[2]: continue
        cl.append(z)
    cl=[z for z in cl if z[0]%1==0 or not any(y is not z and y[1]==z[1] and y[0]-1<z[0]<y[0]+y[2]+1 for y in cl)]
    # gran final: acorde
    total=cut;fin=total-4;cl=[z for z in cl if z[0]+z[2]<fin-1]+[[fin,0,0],[fin,3,0]]
    ded={(z[0],z[1]):z for z in cl};cl=[ded[k] for k in sorted(ded)]
    dur=total*E;print(n,dif,'off',round(off,3),'notas',len(cl),'nps',round(len(cl)/dur,2),'dur',round(dur,1),'carriles',[sum(z[1]==q for z in cl) for q in range(4)],'largas',sum(z[2]>0 for z in cl),'dobles',len(cl)-len({z[0] for z in cl}))
    sim=[z for z in cl]
    for q in range(4):
        a=[z for z in cl if z[1]==q]
        for u,v in zip(a,a[1:]): assert v[0]>u[0]+u[2],(u,v)
    print('  min misma pista (corcheas):',min(v[0]-u[0]-u[2] for q in range(4) for a in [[z for z in cl if z[1]==q]] for u,v in zip(a,a[1:])))
    out.append(dict(map=f'{n}-{dif}',off=round(off,3),bpm=bpm,end=total,notes=cl))
    if li==2:
        ex=experto(off,E,len(S),cut,S,bruto,pit,st,T,random.Random(41));out.append(dict(map=f'{n}-experto',off=round(off,3),bpm=bpm,end=total,notes=ex))
        print(n,'experto notas',len(ex),'nps',round(len(ex)/(cut*E),2),'carriles',[sum(z[1]==q for z in ex) for q in range(5)],'largas',sum(z[2]>0 for z in ex),'dobles',len(ex)-len({z[0] for z in ex}),'rápidas',sum(z[0]%1>0 for z in ex))
js="// Partituras generadas a partir de los golpes de cada canción (herramientas/partituras.py).\n// off: segundo del primer pulso. end: duración en corcheas. Cada nota: [corchea, carril de izquierda a derecha, duración en corcheas].\nconst CHARTS = {\n"
for o in out: js+="  '%s': { off: %s, bpm: %d, end: %d, notes: %s },\n"%(o['map'],o['off'],o['bpm'],o['end'],json.dumps(o['notes'],separators=(',',':')))
open('juego/partituras.js','w').write(js+"};\n")
