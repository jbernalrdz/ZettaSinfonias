# Momentos de neón de las otras canciones: teclado (We Are One Tonight), micrófono de pie (Rehearsal Is Over) y cinta (Still in Bloom)
# Cada uno devuelve (pose, guía): 16 pulsos a 120 bpm, en bucle. La guía son puntos que el juego usa para dibujar el objeto
from llora import *
hz=float(BASE[I_('Hips')][1,3]);PI2=2*np.pi;V=lambda *a:np.array(a,float)
golpe=lambda q:(.5+.5*np.cos(PI2*q))**2
def ven(q,a,b,s=.6): return ss(a-s,a+s*.3,q)*(1-ss(b-s,b+s*.3,q))
def cuerpo(hp,gc,pecho,cuello,cabeza,pies,manos,vuelta=0):
    """manos/pies: {'Left':(meta, polo, dedos o giro, curva)}"""
    M={};R0=BASE[I_('Hips')][:3,:3];M[I_('SmartRigArmature')]=BASE[I_('SmartRigArmature')];M[I_('Hips')]=RT(gc@R0,hp)
    def hijo(n,G=np.eye(3)): b=I_(n);X=M[m.pad[b]]@LOC[b];X[:3,:3]=G@X[:3,:3];M[b]=X;return X
    hijo('Spine2',pecho);hijo('Neck',cuello);hijo('Head',cabeza)
    for l,s in(('Left',1),('Right',-1)):
        a=I_(l+'UpLeg');k=I_(l+'Leg');f=I_(l+'Foot');H=(M[I_('Hips')]@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[f][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1);p0=V(0,0,1)
        (x,y,z),v,pt=pies[l];p1=V(np.sin(v),0,np.cos(v));K,A=ik(H,V(x,b2[1]+y,z),l1,l2,p1);M[a]=RT(marco(K-H,p1)@marco(b1-b0,p0).T@BASE[a][:3,:3],H);M[k]=RT(marco(A-K,p1)@marco(b2-b1,p0).T@BASE[k][:3,:3],K);M[f]=RT(ry(v)@rx(pt)@BASE[f][:3,:3],A);M[I_(l+'ToeBase')]=M[f]@LOC[I_(l+'ToeBase')]
    C=M[I_('Spine2')][:3,:3]@BASE[I_('Spine2')][:3,:3].T
    for l,s in(('Left',1),('Right',-1)):
        g,po,de,_=manos[l];su=np.clip((g[1]-hz-.45)/.4,0,1)
        X=hijo(l+'Shoulder',rz(s*(.03+.22*su)));a,k,w=I_(l+'Arm'),I_(l+'ForeArm'),I_(l+'Hand');S=(X@LOC[a])[:3,3];b0,b1,b2=BASE[a][:3,3],BASE[k][:3,3],BASE[w][:3,3];l1,l2=np.linalg.norm(b1-b0),np.linalg.norm(b2-b1)
        E,W=ik(S,g,l1,l2,un(po));R1=lleva(C@(b1-b0),E-S)@C;R2=lleva(R1@(b2-b1),W-E)@R1;M[a]=RT(R1@BASE[a][:3,:3],S);M[k]=RT(R2@BASE[k][:3,:3],E);d=R2@(BASE[I_(l+'HandMiddle1')][:3,3]-b2);M[w]=RT(lleva(d,un(mix(un(d),un(de),.8)))@R2@BASE[w][:3,:3],W)
    for b in m.orden:
        if b not in M: M[b]=M[m.pad[b]]@LOC[b] if b in m.pad else BASE[b]
    for l in('Left','Right'):
        cu=manos[l][3]
        for j_,d in enumerate(('Index','Middle','Ring','Pinky')):
            pa=M[I_(l+'Hand')]
            for j in(1,2,3):
                b=I_(f'{l}Hand{d}{j}');X=pa@LOC[b]
                if j==1: ej=un(pa[:3,:3]@(LOC[I_(l+'HandIndex1')][:3,3]-LOC[I_(l+'HandPinky1')][:3,3]))
                X[:3,:3]=rota(ej,(cu[j_] if np.ndim(cu) else cu)*.9)@X[:3,:3];M[b]=X;pa=X
    if vuelta: Y=RT(ry(vuelta),V(0,0,0));M={b:Y@v for b,v in M.items()}
    return M
# ---- teclado: arco a la altura de la cintura, centrado en ella ----
RAD=.44;ALT=hz+.055;CZ=.06
def tecla(an,al=0,r=RAD): return V(np.sin(an)*r,ALT+al,CZ+np.cos(an)*r)
def teclado(q):
    q=q%16;g=golpe(q);la=np.sin(PI2*q/4);gl=ven(q,7,8,.35);br=ven(q,14,15.7,.5);h={}
    # cada mano salta de tecla en tecla; notas en corcheas
    no={'Left':[.95,.62,.78,.45,.95,.62,.5,.32],'Right':[-.35,-.62,-.5,-.85,-.4,-.7,-.95,-.55]}
    for l,s in(('Left',1),('Right',-1)):
        u=q*(1 if s>0 else 2)+(0 if s>0 else .0);i=int(np.floor(u));f=u-i;N=no[l];a0,a1=N[i%8],N[(i+1)%8];x=ss(.45,1,f);an=mix(a0,a1,x);y=.045+.10*np.sin(np.pi*np.clip((f-.35)/.65,0,1))**1
        if s<0: an=mix(an,mix(-.95,.25,ss(7,8,q)),gl);y=mix(y,.05,gl)
        t=tecla(an,y+.035,RAD-.055);po=V(s*1.,-.35,-.45);de=V(np.sin(an)*.5,-.35,1.)
        if s<0: t=mix(t,V(-.34,hz+.93+.04*g,.12),br);de=mix(de,V(-.25,1,.1),br);po=mix(po,V(-1,.1,-.3),br)
        h[l]=(t,po,de,mix(.35,.1,br) if s<0 else .35)
    # cabeza
    ca=ry(.16*la-.10*br)@rx(-.20+.17*g-.08*br)@rz(-.10*la)
    return cuerpo(V(.05*la,hz-.045-.032*g,-.02),ry(.12*la)@rz(-.06*la),rx(.06+.05*g-.10*br)@rz(.05*la),rx(-.02),ca,{'Left':((.17,0,.04),.30,0),'Right':((-.17,0,.0),-.30,0)},h),np.zeros((2,3))
# ---- micrófono de pie ----
def boca(M): H=M[I_('Head')];return H[:3,3]+H[:3,:3]@BASE[I_('Head')][:3,:3].T@V(.0,-.075,.13)
def micro(q):
    a=_micro(q,V(.0,1.53,.27));return _micro(q,boca(a[0]))
def _micro(q,cab):
    q=q%16;g=golpe(q);la=np.sin(PI2*q/8);la4=np.sin(PI2*q/4);ab=ven(q,4,7.6);inc=ven(q,8,12);ar=ven(q,12.2,15.7,.5)
    hp=V(.05*la4*(1-inc)-.07*inc,hz-.03-.025*g-.04*inc,-.03+.03*inc)
    pun=cab+V(.03,-.062,.075)  # cabeza del micrófono
    base=V(.05+.27*inc,.02,.36-.02*inc);d=un(base-pun);
    iz=pun+d*(.30);de_=pun+d*.10;h={}
    h['Left']=(iz+V(.035,0,-.055),V(.9,-1,-.3),V(-.7,.25,.65),.95)
    t=de_+V(-.035,0,-.06);po=V(-.9,-1,-.2);dd=V(.7,.35,.6);cu=.95
    barre=V(-.52+.10*np.sin(PI2*(q-4)/4),hz+.55+.10*np.sin(PI2*(q-4)/8),.30);alto=V(-.27+.05*la4,hz+.93+.05*g,.10)
    t=mix(t,barre,ab);dd=mix(dd,V(-1,.15,.45),ab);po=mix(po,V(-.4,-1,-.2),ab);cu=mix(cu,.05,ab);t=mix(t,alto,ar);dd=mix(dd,V(-.1,1,.1),ar);po=mix(po,V(-1,.1,-.3),ar);cu=mix(cu,1.1,ar)
    h['Right']=(t,po,dd,cu)
    M=cuerpo(hp,ry(.10*la)@rz(-.05*la4*(1-inc)+.10*inc),rx(.03+.04*g+.05*inc-.12*ar)@rz(.04*la4*(1-inc)+.10*inc),rx(-.02),ry(-.10*ab+.05*la)@rx(-.16+.10*g-.10*ar)@rz(-.07*la4*(1-inc)+.10*inc),{'Left':((.15+.03*inc,0,.02),.30,0),'Right':((-.13-.05*inc,.05*golpe(q/2)*(1-inc),.0),-.28,.25*golpe(q/2)*(1-inc))},h)
    return M,np.stack([base,pun])
# ---- cinta: la mano derecha dibuja; gira sobre sí misma entre los pulsos 12 y 14 ----
def mano_c(q):
    q=q%16;a=PI2*q/2
    # 0-4 círculos a un lado, 4-8 ochos grandes al frente, 8-12 círculos arriba, 12-16 vuelta con el brazo abierto
    c1=V(-.44+.14*np.cos(a),hz+.42+.24*np.sin(a),.22);c2=V(-.12+.42*np.sin(a/2),hz+.30+.17*np.sin(a),.42);c3=V(-.16+.20*np.cos(a),hz+.90+.05*np.sin(a),.12+.14*np.sin(a));c4=V(-.55,hz+.42+.18*np.sin(a),.16)
    w=[ven(q,0,4,.8)+ven(q,16,20,.8),ven(q,4,8,.8),ven(q,8,12,.8),ven(q,12,16,.8)];return sum(x*c for x,c in zip(w,(c1,c2,c3,c4)))/sum(w),w[3]/sum(w)
def cinta(q):
    q=q%16;g=golpe(q/2);la=np.sin(PI2*q/4);mr,gi=mano_c(q);ar=ven(q,8,12,.8);vu=-PI2*ss(12.2,15.4,q);di=un(mr-V(-.119,1.42,.05));giro=np.sin(np.pi*np.clip((q-12.2)/3.2,0,1))
    h={'Right':(mr,V(-.6,-1,-.3),di,.9),'Left':(mix(mix(V(.50,hz+.33+.06*la,.16),V(.24,hz+.02,.10),ven(q,4,8,.8)),V(.42,hz+.62,.12),ar+gi*.6),V(.5,-1,-.4),V(1,.25,.2),.12)}
    pun=giro
    M=cuerpo(V(.05*la*(1-giro),hz-.015-.02*g+.02*giro,.0),ry(.18*la*(1-giro))@rz(-.06*la*(1-giro)),rz(.06*la)@rx(-.03-.08*ar),rx(-.02),ry(-.16*np.clip(mr[0]*-1.5,-.5,1)*(1-ar))@rx(.03-.16*ar)@rz(-.08*la),{'Left':((.10-.04*giro,0,.03),.25,0),'Right':((-.10-.05*(1-giro)*max(0,la),.22*pun,-.03-.12*pun),-.25,.5*pun)},h,vu)
    w=M[I_('RightHand')][:3,3];dv=un(M[I_('RightHandMiddle1')][:3,3]-w);return M,np.stack([w+dv*.07,w+dv*.36])
if __name__=='__main__':
    import sys
    bg=np.array([.35,.2,.22]);f=lambda o:(np.clip(o[...,:3]+(1-o[...,3:])*bg,0,1)*255).astype('u1')
    for nom in sys.argv[1:] or('teclado','micro','cinta'):
        F=globals()[nom];o=[];fi=Fis();w_,h_,e_,u_=230,360,165,.95
        for _ in range(15): fi.paso(F(0)[0])
        pr=lambda p:(int(w_/2+p[0]*e_*6/(6-p[2])),int(h_/2-((p[1]-u_)*6/(6-p[2]))*e_))
        G=[F(i/15)[1] for i in range(240)]
        for i in range(240):
            q=i/15;M,gu=F(q);M=fi.paso(M)
            if i%12==3:
                P,n=deforma(M);im=f(rig.pinta(P.astype('f4'),n,w=w_,h=h_,esc=e_,uc=u_)).copy();cv2.putText(im,f'{q:.1f}',(4,16),0,.5,(255,255,255),1)
                if nom=='micro': cv2.line(im,pr(gu[0]),pr(gu[1]),(216,224,47),2,16);cv2.circle(im,pr(gu[1]),6,(255,255,255),-1,16)
                if nom=='teclado': cv2.polylines(im,[np.array([pr(tecla(a,b)) for a,b in[(x,0) for x in np.linspace(-1.15,1.15,20)]+[(x,-.11) for x in np.linspace(1.15,-1.15,20)]])],True,(216,224,47),1,16)
                if nom=='cinta': cv2.line(im,pr(gu[0]),pr(gu[1]),(255,255,255),2,16);cv2.polylines(im,[np.array([pr(G[(i-k)%240][1]) for k in range(45)])],False,(216,100,247),2,16)
                o.append(im)
        cv2.imwrite(f'ne_{nom}.png',np.vstack([np.hstack(o[i:i+10]) for i in(0,10)]))
