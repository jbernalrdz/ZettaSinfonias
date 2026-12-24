// Escenarios con luces: pinta los cuatro escenarios, a Zetta, sombras, reflejos, haces y resplandor con la tarjeta gráfica (WebGL2).
// El tablero, las flores y el público se siguen dibujando en el otro lienzo, encima de este.
// Si el equipo no puede, LUZ.ok queda en falso y la canción se juega con el escenario normal.
const LUZ = (() => {
  const cv = document.getElementById('gl'), HOJAS = ['baile', 'giro', 'sinfonia', 'salto', 'tropiezo', 'canta', 'derrota'];
  let g = null, listo = null, lost = false; const T = {}, P = {}, B = {};
  // nivel 0: todo. Cada nivel baja la resolución de las luces; el último quita los rayos y la niebla
  const NIV = [[2, 1900e3, 2, 500], [1.5, 760e3, 1, 220], [1.25, 520e3, 1, 160], [1, 360e3, 1, 120], [.75, 230e3, 0, 90]];
  /* Cada escenario: img y rel (colores; relieve y brillo), ax/ay/hy (cómo cae la imagen; hy es el borde del piso), k (altura de ese borde),
     ray (de dónde salen los rayos), am (luz base de fondo, piso y Zetta), sol (contraluz: color y lado), foc (fuerza de los focos), nie (niebla), pol (chispas: color y hacia dónde van) */
  const ESC = {
    opera: { id: 0, img: 'lz_opera', rel: 'lz_relieve', ax: .37304, ay: .86861, hy: .72993, k: .8403, ray: [0, -.69], rf: 1, am: [[.034, .03, .085], [.05, .045, .11], [.2, .19, .31]], sol: [0, 0, 0, 0], foc: 1, las: 1, nie: 1, pol: [0, 0, 0, 1] },
    concierto: { id: 1, img: 'st_concierto', rel: 'lz_concierto', ax: .42857, ay: 1, hy: .898, k: .898, ray: [.12, -.24], rf: .8, am: [[.5, .5, .6], [.07, .06, .14], [.24, .23, .4]], sol: [.2, .28, .75, 0], foc: .75, las: .75, nie: 1.2, pol: [.05, .08, .16, 1] },
    azotea: { id: 2, img: 'st_azotea', rel: 'lz_azotea', ax: .42857, ay: 1, hy: .832, k: .832, ray: [-.14, -.2], rf: 1.1, am: [[.8, .72, .78], [.2, .13, .17], [.3, .19, .3]], sol: [1.35, .42, .1, -.3], foc: .5, las: .55, nie: .7, pol: [.5, .17, .03, 1] },
    parque: { id: 3, img: 'st_parque', rel: 'lz_parque', ax: .42857, ay: 1, hy: .767, k: .767, ray: [-.1, -.6], rf: .8, am: [[.8, .8, .8], [.5, .5, .52], [.62, .62, .7]], sol: [.35, .34, .3, .4], foc: 1, las: 1, nie: .4, pol: [.1, .3, .1, 1] }
  }; let E0 = ESC.opera, noche = 0;
  const api = { ok: false, nivel: 0, modo: 'auto', ema: 0, focos: [], load, frame, info };

  const VS = `#version 300 es
in vec2 a;uniform vec4 r;uniform vec2 R;out vec2 q;out vec2 u;void main(){u=a;q=r.xy+a*r.zw;vec2 c=q/R*2.-1.;gl_Position=vec4(c.x,-c.y,0,1);}`;
  const COM = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform vec3 G;uniform float t,pul,hot,fx;uniform vec4 L[4];uniform vec3 C[4];uniform vec3 F[2];uniform vec4 Z;uniform float cel,ce,alz;uniform vec3 hit;uniform float hitx;
// música: 16 bandas, golpe de bajo, edad de la onda, agudos, láseres
uniform vec4 B[4];uniform vec4 mu;
// escenario: luz base, contraluz, noche (0 día, .5 atardecer, 1 noche) y niebla
uniform vec3 am;uniform vec4 sol;uniform vec2 no;
uniform sampler2D N,S;
vec3 enc(vec3 c){return sqrt(1.-exp(-c));}
float haz(int i,vec2 p){vec2 d=L[i].zw-L[i].xy;float n=length(d);d/=n;vec2 e=p-L[i].xy;float a=dot(e,d);if(a<0.)return 0.;float w=.006+a*.058,k=abs(e.x*d.y-e.y*d.x)/w;return exp(-k*k)*(.42+1.*exp(-a*2.1))*smoothstep(n*1.08,n*.8,a);}
`;
  // Fondo y piso. p: posición con el borde del escenario en 0 y la altura de la imagen como unidad
  const FS = e => COM + `
#define ESC ${e.id}
const vec2 AX=vec2(${e.ax.toFixed(5)},${e.ay.toFixed(5)});const float HY=${e.hy.toFixed(5)};
in vec2 q;out vec4 o;uniform sampler2D A,Zt;uniform vec3 ap;
float ban(float x){return B[int(clamp(x,0.,15.))>>2][int(clamp(x,0.,15.))&3];}
// color propio del escenario, antes de los focos. y: altura, e: brillo
vec3 propio(vec3 a,float e,float y){
#if ESC==0
 return a*vec3(.2,.18,.3)+a*e*(1.6+pul*1.4+hot*1.2);
#elif ESC==1
 return a*vec3(.3,.3,.4)+a*a*.12+a*e*(.12+pul*.22+hot*.25);
#elif ESC==2
 vec3 b=max(mix(vec3(dot(a,vec3(.33))),a,1.3),0.);return b*vec3(.52,.4,.5)+a*e*(.5+pul*.5);
#else
 float L=dot(a,vec3(.3,.5,.2)),h=clamp(-y*1.35,0.,1.);vec3 d=a*.62,t=mix(a*vec3(.9,.36,.3),mix(vec3(1.7,.46,.07),vec3(.5,.13,.6),h)*L*1.05,.85),n=mix(a*vec3(.09,.12,.34),mix(vec3(.13,.1,.44),vec3(.03,.04,.2),h)*L*1.2,.55);
 return no.x<.5?mix(d,t,no.x*2.):mix(t,n,no.x*2.-1.)+a*e*smoothstep(.55,1.,no.x)*(1.2+pul*.6);
#endif
}
float za(vec2 uv,float l){vec2 k=smoothstep(vec2(0),vec2(.04),uv)*smoothstep(vec2(1),vec2(.96),uv);return textureLod(Zt,vec2((clamp(uv.x,.02,.98)+cel)*ce,uv.y),l).a*k.x*k.y;}
void main(){
 vec2 p=vec2(q.x-G.x,q.y-G.y)/G.z;vec3 c;
 if(p.y<0.){
  vec2 uv=vec2(.5+p.x*AX.x,HY+p.y*AX.y);
#if ESC==0
  {float bx=abs(abs(p.x)-.7);if(bx<.05&&p.y<-.08&&p.y>-.5){vec2 d=vec2(abs(p.x)-.7,(fract((p.y+.505)*13.1)-.5)/13.1);uv.x-=sign(p.x)*d.x*.37304*.16*mu.x*exp(-dot(d,d)*1600.);uv.y-=d.y*.8686*.16*mu.x*exp(-dot(d,d)*1600.);}}
#elif ESC==1
  {vec2 c0=vec2(sign(p.x)*1.054,-.253),c1=vec2(sign(p.x)*1.054,-.12);vec2 d=p-c0,e=p-c1;uv-=AX*(d*.16*exp(-dot(d,d)*900.)+e*.18*exp(-dot(e,e)*380.))*mu.x;}
#elif ESC==3
  if(p.y>-.205&&p.y<-.055)uv+=vec2(sin(p.y*260.+t*2.6)*.0016,sin(p.x*90.+t*1.7)*.0011);
#endif
  vec3 a=texture(A,uv).rgb;a*=a;vec4 m=texture(N,uv);
  vec3 n=normalize(vec3(m.xy*2.-1.,.5));float oro=clamp((a.r-a.b)*2.6,0.,1.);
  vec3 l=am,s=vec3(0);
#if ESC>0
  // al aire libre: los focos pegan en lo cercano (orillas y barandal) y apenas en lo lejano
  float cer=max(smoothstep(.6,.74,abs(p.x)),smoothstep(-.1,-.04,p.y)),lej=.10+.9*cer;
  for(int i=0;i<4;i++){vec3 d=vec3(L[i].z-p.x,-.2-p.y,.3);float r=dot(d,d);d*=inversesqrt(r);float k=lej/(1.+r*5.);l+=C[i]*k*max(dot(n,d),0.)*.9;s+=C[i]*k*pow(max(dot(n,normalize(d+vec3(0,0,1))),0.),22.)*cer;l+=C[i]*haz(i,p)*.35;}
  l+=hit*.2*cer;c=propio(a,m.b,p.y)+a*(l-am)*1.5+s*.25;float ax=abs(p.x);
 #if ESC==1
  // la ciudad es el ecualizador: las ventanas se encienden hasta donde llega cada banda
  if(ax<.7&&p.y>-.46&&p.y<-.085){float v=ban(ax*22.8),hh=(-.1-p.y)/.34,en=smoothstep(v+.04,v-.06,hh)*step(.02,v),bo=exp(-pow((hh-v)*15.,2.))*step(.05,v);vec3 co=mix(mix(vec3(.08,.9,.85),vec3(.75,.3,1.),smoothstep(0.,.5,hh)),vec3(1.,.3,.6),smoothstep(.45,.95,hh));c=mix(c,vec3(dot(a,vec3(.33)))*co*1.35,en*.85*m.b);c+=co*en*m.b*(.12+a.b*.7)*(.3+v)+co*bo*m.b*.3;}
  // tira de luces y reflectores del borde: corren con el ritmo
  if(p.y>-.09){float v=ban(mod(floor(ax*9.)+floor(t*4.),16.));c+=a*m.b*(.8*v+mu.x*.9);}
  // pantallas, vía láctea y luna
  c+=a*m.b*step(.75,ax)*(mu.x*.8+.3*sin(p.y*70.-t*5.))*.8;c+=a*m.b*step(p.y,-.5)*(.4+1.6*mu.z*(.5+.5*sin(p.x*40.+t*2.)));
 #elif ESC==2
  // nubes: el sol las enciende en anillos que salen con la música, graves cerca del sol
  float ds=length((p-vec2(-.14,-.2))*vec2(.75,1.)),nu=clamp((a.r-a.b)*2.4,0.,1.)*step(p.y,-.09);c+=a*vec3(1.25,.8,.55)*nu*ban(ds*17.)*.62*(1.-m.b);
  c+=a*nu*exp(-pow((ds-mu.y*1.1)*9.,2.))*(1.-mu.y)*.8;
  c+=vec3(1.3,.42,.08)*exp(-ds*ds*26.)*(.16+mu.x*.26)*step(p.y,-.06);
  // ciudad: ventanas por banda; neón
  if(p.y>-.18)c+=a*m.b*vec3(1.3,.95,.6)*ban(ax*22.)*2.2;c+=a*m.b*step(.7,ax)*(mu.x*2.2+.6);
 #else
  float d1=smoothstep(.45,1.,no.x),d2=1.-abs(no.x*2.-1.);
  // sol, atardecer y estrellas
  c+=vec3(1.4,.6,.2)*d2*exp(-dot((p-vec2(-.1,-.24))*vec2(.8,1.5),(p-vec2(-.1,-.24))*vec2(.8,1.5))*9.)*(.4+mu.x*.3)*step(p.y,-.2);
  if(p.y<-.3){vec2 g=floor(p*95.),f=fract(p*95.)-.5;float h=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5);c+=vec3(.8,.9,1.2)*step(.972,h)*exp(-dot(f,f)*30.)*d1*(.35+.65*sin(t*(1.+h*3.)+h*90.)*.5+mu.z*.9)*smoothstep(.5,.2,dot(a,vec3(.4)));}
  // fuentes danzantes en el lago: un chorro por banda, graves al centro
  if(p.y>-.52&&p.y<-.075){float pa=.041,ix=floor(ax/pa),v=ban(ix)*step(ix,15.5),dx=ax-(ix+.5)*pa,al=.04+v*.38,hh=(-.085-p.y)/al;if(hh>=0.&&hh<1.12){float an=.0034+.0085*hh*hh+.008*smoothstep(.75,1.05,hh),ch=exp(-dx*dx/(an*an))*smoothstep(1.12,.75,hh),go=.55+.6*texture(S,vec2(ax*7.,p.y*3.+t*(.9+.2*fract(ix*.37)))).r;vec3 co=mix(vec3(.75,.92,1.1),mix(mix(vec3(.1,1.,.95),vec3(.6,.35,1.),fract(ix*.21)),vec3(1.,.4,.7),fract(ix*.13+t*.05)),.25+.6*max(d1,d2*.6));c+=co*ch*go*(.5+.6*v)*(1.-.35*hh)+co*exp(-pow((hh)*al*60.,2.))*exp(-dx*dx*3500.)*v*.5;}
   if(p.y>-.2)c+=vec3(.7,.9,1.)*pow(texture(S,vec2(p.x*5.+t*.05,p.y*22.-t*.12)).r,6.)*(1.2+mu.z*2.)*(1.-.4*d1);}
  // flores del borde: florecen de luz con cada golpe
  c+=a*m.b*step(-.1,p.y)*vec3(1.2,.7,1.1)*(mu.x*1.4+.25)*(.35+d1*1.6);
 #endif
#else
  for(int i=0;i<4;i++){vec3 d=vec3(L[i].z-p.x,-.2-p.y,.3);float r=dot(d,d);d*=inversesqrt(r);float k=1./(1.+r*7.);l+=C[i]*k*max(dot(n,d),0.)*.62;
   vec3 h=normalize(d+vec3(0,0,1));s+=C[i]*k*pow(max(dot(n,h),0.),26.);l+=C[i]*haz(i,p)*.6;}
  // dos focos desde abajo: proyectan la sombra gigante de Zetta en el órgano
  float som=0.,tot=dot(F[0]+F[1],vec3(1))+.02;for(int j=0;j<2;j++){float z=j==0?-1.:1.;vec3 d=normalize(vec3(z*.55-p.x*.4,.32,.5));float w=Z.z*1.6,h=Z.w*1.42;vec2 k=vec2((p.x+z*.27)/w+.5,1.+(p.y-.03)/h);
   float b=1.-.96*za(k,2.);som+=(1.-b)*dot(F[j],vec3(1))/tot;float at=exp(-p.x*p.x*2.4)*(.4+.75*smoothstep(-.95,-.1,p.y))*1.5;l+=F[j]*at*b*max(dot(n,d),0.);s+=F[j]*at*b*pow(max(dot(n,normalize(d+vec3(0,0,1))),0.),18.)*.7;}
  l+=hit*.25*exp(-abs(p.y)*5.)*exp(-abs(p.x-hitx)*3.);
  // el órgano es un ecualizador: cada tubo sube con su nota, del grave (centro) al agudo (orillas)
  float ax=abs(p.x),bi=(floor((ax-.165)*76.)/76.)/.475*15.99;if(ax>.165&&ax<.64&&p.y<-.24&&p.y>-.68){int b=int(clamp(bi,0.,15.));float v=B[b>>2][b&3],hh=(-.25-p.y)/.4;float en=smoothstep(v+.03,v-.05,hh)*step(.02,v),bo=exp(-pow((hh-v)*16.,2.))*step(.05,v);vec3 co=mix(mix(vec3(.06,.8,.75),vec3(1.,.16,.55),smoothstep(.0,.55,hh)),vec3(1.,.66,.2),smoothstep(.5,1.,hh));c=vec3(0);l+=co*en*(.6+.7*v)*(.4+oro);s+=co*(en*.5+bo*1.5)*max(n.z,0.)*.55;}
  float nicho=clamp((min(a.r,a.b*1.6)-a.g*1.5)*5.,0.,1.)*step(p.y,-.02)*step(-.27,p.y);l+=vec3(1.,.25,.7)*nicho*mu.x*.8;
  if(m.b>.05&&p.y<-.4&&ax<.17){float an=atan(p.x,-.69-p.y);m.b*=.8+.9*B[1][int(mod(an*1.2732+4.,4.))]*(.6+.4*sin(an*12.+t*2.));}
  float vela=.75+.25*sin(t*9.+p.x*60.)*sin(t*6.3+p.y*47.);float frio=step(a.r,a.b*1.25+.02);
  c=(a*l*1.7+s*oro*a*4.2)*(1.-.78*som)+a*m.b*mix(1.3*vela,.75+pul*.75+hot*.8,frio);
#endif
 }else{
  float y=p.y*G.z,Y=R.y-G.y,k=clamp(y/Y,0.,1.);vec3 a=texture(A,vec2(.5+p.x*AX.x*(1.-.25*k),HY+.0015+(1.-HY-.004)*(1.-pow(1.-k,1.8)))).rgb;a=a*a*.55+.012;
#if ESC==3
  a=mix(a,vec3(dot(a,vec3(.33))),.35*no.x)*vec3(.42,.38,.42);
#endif
  float gr=texture(S,vec2(p.x*(2.6-k*1.6),k*.9)).r-.5;vec2 e=vec2(p.x+gr*.05*(p.y+.05),-p.y*1.05-.004);vec2 uv=vec2(.5+e.x*AX.x,HY+e.y*AX.y);
  float lo=1.5+p.y*4.;vec3 rf=textureLod(A,uv,lo).rgb;rf*=rf;float em=textureLod(N,uv,lo).b;rf=propio(rf,em,e.y);
#if ESC==1||ESC==2
  {float v=ban(abs(e.x)*22.8);rf+=rf*em*v*3.;}
#elif ESC==3
  {float v=ban(abs(e.x)/.041);rf+=vec3(.35,.6,.75)*v*exp(-p.y*7.)*.22;}
#endif

  vec3 l=ap;float fy=Z.y+Z.w;
  for(int i=0;i<4;i++){vec2 d=(p-L[i].zw)*vec2(1.,2.1);float po=exp(-dot(d,d)*30.)*2.1+exp(-dot(d,d)*3.2)*.5;
   float dy=p.y-fy,al=dy/(Z.w*.8),in_=(L[i].x-0.)*1.05;float so=al>0.&&al<1.?za(vec2((p.x+in_*dy*.95)/(Z.z*(1.+al*.35))+.5,1.-al),1.2+al*3.6)*(1.-al*.55):0.;
   float lz=po*(1.-.92*so);l+=C[i]*lz;rf+=C[i]*exp(-pow((p.x-L[i].x*.55-L[i].z*.45)*9.,2.))*.05*exp(-p.y*3.)*(1.-so);}
  // cada golpe de bajo suelta una onda de luz desde los pies de Zetta
  {float d=length(vec2(p.x,(p.y-fy)*2.3)),w=exp(-pow((d-.06-mu.y*1.25)*(15.-mu.y*7.),2.))*(1.-mu.y)*(1.-mu.y);l+=(C[0]+C[2]+vec3(.1))*w*2.4;rf+=(C[1]+C[3])*w*.35;}
  // sombra de contacto y reflejo de Zetta
  float dy=p.y-fy;vec2 zu=vec2((p.x+gr*.02)/Z.z+.5,1.-(dy-alz)/Z.w);if(dy>0.&&zu.y>0.){float v=.5*exp(-dy*5.);vec4 z=textureLod(Zt,vec2((clamp(zu.x,.02,.98)+cel)*ce,zu.y),1.+dy*9.);rf=mix(rf,z.rgb*z.rgb*.55,z.a*v);}
  vec2 co=vec2(p.x/(Z.z*.36),(p.y-fy+.012)/.028);l*=1.-.75*exp(-dot(co,co));
  float fr=mix(.62,.16,smoothstep(0.,.55,p.y));c=a*l*2.4+rf*fr;
#if ESC==2
  c+=vec3(1.2,.5,.15)*exp(-pow((p.x+.14+gr*.12)*4.2,2.))*fr*(.3+mu.x*.25)*exp(-p.y*1.6);
#endif
c+=hit*.1*exp(-pow((p.x-hitx)*2.2,2.))*smoothstep(.1,.9,k);
 }
 float hu=texture(S,vec2(p.x*.55+t*.018,p.y*.7-t*.011)).r*.6+texture(S,vec2(p.x*1.3-t*.026,p.y*1.5)).g*.6;vec3 lz=vec3(0);
 for(int i=0;i<4;i++)lz+=C[i]*haz(i,p);c+=lz*(.16+.62*hu);
 if(mu.w>.01&&p.y<.02){vec2 e=vec2(abs(p.x)-.62,-.01-p.y);float r=length(e),an=atan(e.x,e.y)+.62,pa=.17,sw=sin(t*.9)*.35;float f=abs(mod(an+sw,pa)-pa*.5)*r;float la=exp(-pow(f*G.z/1.7,2.))+.22*exp(-pow(f*G.z/7.,2.));la*=smoothstep(1.35,.1,r)*smoothstep(-.95,-.6,an-.62)*smoothstep(1.2,.8,an-.62);vec3 lc=mod(floor((an+sw)/pa),2.)<.5?vec3(.1,1.,.75):vec3(1.,.18,.62);c+=lc*la*mu.w*(.3+.75*hu);}
 if(fx>.5){float ni=exp(-pow((p.y-.015)/.085,2.))*smoothstep(.35,.95,hu);vec3 lu=vec3(.05,.04,.09);for(int i=0;i<4;i++)lu+=C[i]*exp(-pow((p.x-L[i].z)*3.2,2.))*.42;c+=lu*ni*(.36+mu.x*.3)*sol.w;}
 o=vec4(enc(c*1.25),1);}`;
  // Zetta: relieve sacado de su silueta, luz de cada foco y borde brillante
  const FZ = COM + `in vec2 q;in vec2 u;out vec4 o;uniform sampler2D Zt;
float al(vec2 uv,float l){return textureLod(Zt,vec2((clamp(uv.x,.01,.99)+cel)*ce,clamp(uv.y,0.,1.)),l).a;}
void main(){
 vec4 z=texture(Zt,vec2((clamp(u.x,.004,.996)+cel)*ce,u.y));if(z.a<.01)discard;vec3 a=pow(z.rgb/z.a,vec3(2.7));a=max(mix(vec3(dot(a,vec3(.3,.6,.1))),a,1.2),0.);vec2 p=vec2(q.x-G.x,q.y-G.y)/G.z;
 float e=.022;vec2 g1=vec2(al(u-vec2(e,0),2.)-al(u+vec2(e,0),2.),al(u-vec2(0,e),2.)-al(u+vec2(0,e),2.)),g2=vec2(al(u-vec2(.06,0),4.)-al(u+vec2(.06,0),4.),al(u-vec2(0,.06),4.)-al(u+vec2(0,.06),4.));
 vec2 g=-(g1*.9+g2*.8);float br=clamp(1.-al(u,3.2),0.,1.);vec3 n=normalize(vec3(g,.55));
 vec3 l=am,r=vec3(0);
 for(int i=0;i<4;i++){vec3 d=normalize(vec3(L[i].x*1.1-p.x,L[i].y-p.y,.45));float k=.35+.65*exp(-pow(L[i].z*3.,2.));l+=C[i]*k*(.04+.6*max(dot(n,d),0.));r+=C[i]*k*pow(max(dot(normalize(g+1e-4),normalize(d.xy)),0.),2.)*smoothstep(.12,.75,br+length(g1)*.7);}
 for(int j=0;j<2;j++){float s=j==0?-1.:1.;l+=F[j]*(.12+.3*max(dot(n,normalize(vec3(s*.8,.35,.5))),0.));}
 {vec2 sd=normalize(vec2(no.y-p.x,-.45-p.y));r+=sol.rgb*(pow(max(dot(normalize(g+1e-4),sd),0.),1.5)*.95+.08)*smoothstep(.15,.8,br+length(g1)*.7);l+=sol.rgb*max(dot(n,normalize(vec3(sd,.2))),0.)*.35;}
 float ba=smoothstep(.55,1.,u.y);l+=hit*(.12+.3*ba);r+=hit*ba*br*.5;l+=vec3(1.,.82,.4)*hot*(.07+pul*.08);r+=vec3(1.,.85,.5)*hot*br*.35;
 vec3 c=a*l*1.75+a*a*.15+r*.7;o=vec4(enc(c*1.25)*z.a,z.a);}`;
  // Zetta 3D: usa su volumen real (dirección de cada punto, sombra propia y brillo) que dibuja zetta3d.js
  const FZ3 = COM + `in vec2 q;in vec2 u;out vec4 o;uniform sampler2D Zt,Zn;uniform vec4 ne;uniform vec3 nc;
float al(vec2 v,float l){return textureLod(Zt,clamp(v,vec2(.01,0.),vec2(.99,1.)),l).a;}
void main(){
 vec4 z=texture(Zt,u);if(z.a<.01)discard;vec4 m=texture(Zn,u)/z.a;vec3 a=pow(z.rgb/z.a,vec3(2.5));a=max(mix(vec3(dot(a,vec3(.3,.6,.1))),a,1.38),0.);vec2 p=vec2(q.x-G.x,q.y-G.y)/G.z,nx=clamp(m.xy*2.-1.,-1.,1.);nx.y=-nx.y;
 vec3 n=normalize(vec3(nx,sqrt(max(1.-dot(nx,nx),.0025))));const float e=.02;vec2 g=vec2(al(u-vec2(e,0),2.)-al(u+vec2(e,0),2.),al(u-vec2(0,e),2.)-al(u+vec2(0,e),2.));vec2 bo=normalize(g+nx*.5+1e-4);float sh=clamp(m.z,0.,1.),f=smoothstep(.16,.8,1.-al(u,3.)+length(g)*.55)*(.45+.55*smoothstep(.05,.5,1.-n.z)),fi=.3+.7*sh,pi=smoothstep(.02,.3,a.r-a.b)*smoothstep(.25,.6,a.r);
 vec3 av=mix(am,vec3(dot(am,vec3(.4,.35,.25))),.45),l=mix(am*vec3(.42,.32,.66),av*vec3(2.25,2.08,1.92),sh)*(.92-.2*n.y),r=vec3(0),sp=am*.8;
 for(int i=0;i<4;i++){vec3 d=normalize(vec3(L[i].x*1.1-p.x,L[i].y-p.y,.5));float k=.35+.65*exp(-pow(L[i].z*3.,2.)),w=smoothstep(.08,.6,dot(n,d));l+=C[i]*k*(.01+.40*w)*fi;r+=C[i]*k*1.7*f*smoothstep(-.1,.75,dot(bo,normalize(d.xy)));sp+=C[i]*k*.4;}
 for(int j=0;j<2;j++){float s=j==0?-1.:1.;l+=F[j]*(.05+.5*max(dot(n,normalize(vec3(s*.8,.4,.42))),0.))*(.5+.5*sh);r+=F[j]*f*max(dot(bo,normalize(vec2(s,.3))),0.)*.6;}
 {vec2 sd=normalize(vec2(no.y-p.x,-.45-p.y));r+=sol.rgb*f*smoothstep(-.2,.8,dot(bo,sd))*1.7;l+=sol.rgb*max(dot(n,normalize(vec3(sd,.25))),0.)*.42;sp+=sol.rgb*.3;}
 l+=hit*(.05+.75*max(dot(n,normalize(vec3((hitx-p.x)*1.5,.75,.5))),0.));vec3 or=vec3(1.,.82,.4)*hot;l+=or*(.05+pul*.07)*(.5+sh);r+=or*f*.5;
 {vec3 d=vec3(ne.xy-p,.07);float D=dot(d,d);l+=nc*ne.w*max(dot(n,normalize(d))*.8+.2,0.)*1.5*.5/(1.+D*ne.z);r+=nc*ne.w*f*1.5*max(dot(bo,normalize(d.xy)),0.)/(1.+D*ne.z*.5);}
 l*=mix(vec3(1),mix(vec3(1.34,.92,.88),vec3(1.16,1.,.95),sh),pi);vec3 c=a*l*1.12+r*(.42+a*.75)+m.w*sp*(.16+a*.5)*fi;o=vec4(enc(c*1.25)*z.a,z.a);}`;
  // Polvo: solo brilla cuando cruza un haz
  const VP = COM.replace('precision highp int;', '') + `in vec3 a;out vec4 k;uniform float dp;uniform vec4 pol;void main(){float s=a.z;vec2 p=vec2((fract(a.x+sin(t*.13+s*40.)*.03+t*.004*(s-.5))-.5)*R.x/G.z,-.86+fract(a.y-t*(.008+s*.014))*1.02);
 vec3 c=vec3(.0);for(int i=0;i<4;i++)c+=C[i]*haz(i,p);float b=(.5+.45*sin(t*(1.+s*2.)+s*90.))*(.75+mu.z*1.3);k=vec4(c*b+pol.rgb*pol.w*pow(b,2.)*(.4+mu.x*.7)*step(.45,s),1.);vec2 q=p*G.z+G.xy;vec2 z=q/R*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);gl_PointSize=(1.4+s*3.4)*dp;}`;
  const FP = `#version 300 es
precision mediump float;in vec4 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(k.rgb*(1.-smoothstep(.2,1.,d))*.95,0.);}`;
  const FB = `#version 300 es
precision mediump float;in vec2 u;out vec4 o;uniform sampler2D I;uniform vec2 px;void main(){vec2 v=vec2(u.x,1.-u.y);vec3 c=texture(I,v+px*vec2(-1,-1)).rgb+texture(I,v+px*vec2(1,-1)).rgb+texture(I,v+px*vec2(-1,1)).rgb+texture(I,v+px).rgb;c*=.25;float m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.7,1.,m),1);}`;
  const FD = `#version 300 es
precision mediump float;in vec2 u;out vec4 o;uniform sampler2D I;uniform vec2 px;void main(){vec2 v=vec2(u.x,1.-u.y);vec3 c=texture(I,v).rgb*.227;c+=(texture(I,v+px*1.385).rgb+texture(I,v-px*1.385).rgb)*.316;c+=(texture(I,v+px*3.23).rgb+texture(I,v-px*3.23).rgb)*.0703;o=vec4(c,1);}`;
  // Rayos que salen del vitral y que Zetta tapa al bailar
  const FR = `#version 300 es
precision mediump float;in vec2 u;out vec4 o;uniform sampler2D I;uniform vec2 c;void main(){vec2 v=vec2(u.x,1.-u.y),d=(c-v)*.075;vec3 s=vec3(0);float w=1.;for(int i=0;i<12;i++){v+=d;s+=texture(I,v).rgb*w;w*=.9;}o=vec4(s*.13,1);}`;
  const FW = `#version 300 es
precision mediump float;in vec2 u;out vec4 o;uniform sampler2D I;uniform float v;void main(){vec4 c=texture(I,u);o=vec4(c.rgb*v*vec3(1.,.8,.5),c.a*v*.72);}`; // alas doradas
  const FC = `#version 300 es
precision highp float;in vec2 u;in vec2 q;out vec4 o;uniform sampler2D I,Bl,Ra,Bg;uniform float fuerza,ray,des,zo,cro;uniform vec2 R,ce;
void main(){vec2 v=vec2(u.x,1.-u.y);v=ce+(v-ce)*(1.-zo);vec3 c=texture(I,v).rgb;if(cro>0.){vec2 d=(v-ce)*cro;c.r=texture(I,v+d).r;c.b=texture(I,v-d).b;}vec3 b=texture(Bl,v).rgb+texture(Bg,v).rgb*.38,r=texture(Ra,v).rgb*ray;c=1.-(1.-c)*(1.-min(b*fuerza,vec3(.85)))*(1.-min(r,vec3(.7)));
 vec2 k=u-vec2(.5,.36);c*=1.-smoothstep(.25,1.,dot(k,k)*2.1)*.5;c*=mix(.62,1.,smoothstep(0.,120.,q.y));c+=des;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/200.;o=vec4(c,1);}`;

  function prog(v, f) {
    const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h) }
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = g.getUniformLocation(p, k) } return { p, u };
  }
  function tex(src, mip, rep) {
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); const w = rep ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); return t;
  }
  function buf(k, w, h) {
    const b = B[k]; if (b && b.w === w && b.h === h) return b; if (b) { g.deleteTexture(b.t); g.deleteFramebuffer(b.f) }
    const t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return B[k] = { t, f, w, h };
  }
  const pic = n => new Promise((y, x) => { const i = new Image(); i.onload = () => i.decode().then(() => y(i), () => y(i)); i.onerror = x; i.src = `img/${n}.webp` });
  const PF = {}, TX = {};
  function load(img, st) { listo ??= prep(img).catch(e => { listo = null; throw e }); return listo.then(() => esc(st)).then(() => api.ok = true).catch(e => { console.warn('Luces:', e); return api.ok = false }) }
  async function esc(st) { // imágenes y programa de cada escenario, la primera vez que se juega
    const e = ESC[st]; if (!TX[st]) { const [a, n] = await Promise.all([pic(e.img), pic(e.rel)]); if (g.isContextLost()) throw Error('contexto'); TX[st] = [tex(a, true), tex(n, true)] } PF[st] ??= prog(VS, FS(e)); api.st = st; E0 = e; T.A = TX[st][0]; T.N = TX[st][1]; P.f = PF[st];
  }
  api.borde = st => ESC[st].k;
  async function prep(img) {
    g ??= cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false }); if (!g || g.isContextLost()) throw Error('sin WebGL2');
    if (g.getParameter(g.MAX_TEXTURE_SIZE) < 3200) throw Error('textura máxima');
    const z = await Promise.all(HOJAS.map(img)); if (z.some(i => !i)) throw Error('faltan imágenes');
    P.z = prog(VS, FZ); P.p = prog(VP, FP); P.b = prog(VS, FB); P.d = prog(VS, FD); P.r = prog(VS, FR); P.c = prog(VS, FC);
    HOJAS.forEach((h, i) => T[h] = tex(z[i], true));
    { const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), d = x.createImageData(s, s), R = [3, 7].map(() => [4, 8, 16, 32].map(k => Float32Array.from({ length: k * k }, Math.random))); // nubes suaves que se repiten
      for (let y = 0; y < s; y++) for (let i = 0; i < s; i++) for (let q = 0; q < 2; q++) { let v = 0, m = .5; [4, 8, 16, 32].forEach((k, o) => { const u = i / s * k, w = y / s * k, u0 = u | 0, w0 = w | 0, f = (u - u0) ** 2 * (3 - 2 * (u - u0)), h = (w - w0) ** 2 * (3 - 2 * (w - w0)), r = R[q][o], e = (a, b) => r[(b % k) * k + a % k]; v += m * ((e(u0, w0) * (1 - f) + e(u0 + 1, w0) * f) * (1 - h) + (e(u0, w0 + 1) * (1 - f) + e(u0 + 1, w0 + 1) * f) * h); m *= .5 }); d.data[(y * s + i) * 4 + q] = v / .94 * 255; d.data[(y * s + i) * 4 + 3] = 255 }
      x.putImageData(d, 0, 0); T.S = tex(c, true, true) }
    T.q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, T.q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
    T.d = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, T.d); g.bufferData(g.ARRAY_BUFFER, Float32Array.from({ length: 1500 }, Math.random), g.STATIC_DRAW); if (g.getError()) throw Error('gl');
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; Z3.olvida(g); listo = null; api.ok = false; T.w = P.w = P.z3 = null; for (const o of [B, PF, TX]) for (const k in o) delete o[k] });
  cv.addEventListener('webglcontextrestored', () => { lost = false });

  /* ---- Coreografía de los focos: cambia cada 8 pulsos ---- */
  const hex = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2), TE = hex('#2fe0d8'), LI = hex('#a884ff'), RO = hex('#ff5fb4'), OR = hex('#ffc65a'), BL = hex('#fff1d8');
  const NOM = new Map([[TE, '#2fe0d8'], [LI, '#b79bff'], [RO, '#ff7ec0'], [OR, '#ffd35c']]), PAZ = [[OR, RO, LI, OR], [RO, OR, OR, RO], [LI, RO, RO, LI], [OR, LI, RO, OR], [RO, OR, LI, RO]], PAL = [[TE, RO, LI, OR], [RO, OR, OR, RO], [TE, LI, LI, TE], [LI, TE, RO, LI], [OR, RO, TE, OR]], Lz = new Float32Array(16), Cz = new Float32Array(12), Fz = new Float32Array(6), mir = [0, 0, 0, 0].map(() => ({ x: 0, y: .08, c: [0, 0, 0] })), S = Math.sin;
  let hit = [0, 0, 0], hx = 0, las = 0;
  function luces(s, dt) {
    const an = Math.min(.72, s.W / 2 / s.h * 1.02), b = s.beat, m = ((Math.floor(b / 8) % 5) + 5) % 5, ca = s.calm, k = Math.min(1, dt * 4.5), fin = s.lost ? .12 : 1;
    for (let i = 0; i < 4; i++) {
      const q = (i - 1.5) / 1.5, w = mir[i]; let x, y = .085;
      if (s.hot > .5) { x = ca ? q * .3 : S(b * .39 + i * 1.57) * .5; y = .07 + .05 * S(b * .39 + i * 1.57 + 1.6) } // Sinfonía: giran alrededor de ella
      else if (m === 0) x = q * .12; // todos sobre Zetta
      else if (m === 1) x = -q * .75 + (ca ? 0 : S(b * .39) * .12); // cruzados
      else if (m === 2) x = q * .55 + (ca ? 0 : S(b * .196 + i) * .3); // barrido
      else if (m === 3) x = i % 2 ? q * .1 : q * .9; else x = q * .85 * (.6 + .4 * S(b * .39));
      w.x += (x * an - w.x) * k; w.y += (y - w.y) * k; const c = s.hot > .5 ? (i % 2 ? OR : BL) : (E0.id === 2 ? PAZ : PAL)[m][i], p = (s.over ? 1.25 : .62 + s.m.ener * .55) * (ca ? 1 : .6 + s.m.g[i] * .55) * (s.vida < 25 ? .55 : 1) * (.82 + s.pul * .3 - s.hot * .4) * fin;
      Lz.set([[-.82, -.3, .3, .82][i] * an, -.93, w.x, w.y], i * 4); for (let j = 0; j < 3; j++) { w.c[j] += (c[j] * p - w.c[j]) * Math.min(1, dt * 7); Cz[i * 3 + j] = w.c[j] * .85 * E0.foc * (E0.id === 3 ? .14 + .86 * noche * noche : 1) }
    }
    // para alumbrar al público en el otro lienzo
    api.focos = mir.map((w, i) => { const c = s.hot > .5 ? '#ffd35c' : NOM.get((E0.id === 2 ? PAZ : PAL)[m][i]); return { x: s.cx + (w.x * .75 + [-.82, -.3, .3, .82][i] * an * .25) * s.h, c, v: Math.min(1.1, (w.c[0] + w.c[1] + w.c[2]) * .62 * (E0.id === 3 ? .35 + .65 * noche : 1)) } });
    // focos de abajo: se turnan en cada compás, para que la sombra del órgano salte de lado
    const a = ca ? .5 : .5 + .5 * S(b * Math.PI / 4), f0 = s.hot > .5 ? OR : PAL[m][0], f1 = s.hot > .5 ? RO : PAL[m][2], e = (.3 + s.m.ener * .08 + s.m.bajo * .24) * fin * (s.vida < 25 ? .5 : 1); for (let j = 0; j < 3; j++) { Fz[j] = f0[j] * e * (.25 + 1.5 * a) + .02; Fz[3 + j] = f1[j] * e * (1.75 - 1.5 * a) + .02 }
    // cada acierto ilumina a Zetta y el piso con el color de su carril
    let n = 0, sx = 0; const r = [0, 0, 0]; s.glow.forEach((v, l) => { if (v > .02) { const c = hex(s.col[l]); n += v; sx += v * (l + .5 - s.glow.length / 2) / s.glow.length; for (let j = 0; j < 3; j++) r[j] += c[j] * v } });
    const u = Math.min(1, dt * 12); for (let j = 0; j < 3; j++) hit[j] += (Math.min(1.6, r[j]) - hit[j]) * u; if (n) hx += (sx / n * 1.2 * an - hx) * u;
  }

  /* ---- Rendimiento: si los cuadros tardan, baja la calidad; si bajar no ayuda (modo de bajo consumo), la regresa ---- */
  let ant = 0, cam = 0, fijo = false; try { api.modo = localStorage.getItem('sf-ritmo-graf') || 'auto'; api.nivel = Math.min(4, +(localStorage.getItem('sf-ritmo-grafn') || 0) || 0) } catch { }
  const guarda = () => { try { localStorage.setItem('sf-ritmo-graf', api.modo); localStorage.setItem('sf-ritmo-grafn', api.nivel) } catch { } };
  api.cambia = () => { api.modo = { auto: 'ultra', ultra: 'alta', alta: 'baja', baja: 'no', no: 'auto' }[api.modo] || 'auto'; api.nivel = 0; fijo = false; ant = 0; cam = 0; guarda() };
  function mide(dt, now) {
    if (dt <= 0) return; api.ema = api.ema ? api.ema + (dt - api.ema) * .02 : dt; cam ||= now; if (api.modo !== 'auto' || fijo || now - cam < 2500) return;
    if (ant && api.nivel > 2 && Math.abs(api.ema - .0333) < .0015 && Math.abs(ant - .0333) < .0015) { api.nivel = 0; fijo = true; return guarda() } // el tope es del equipo, no de las luces
    if (api.ema > .0195 && api.nivel < 4) { ant ||= api.ema; api.nivel++; cam = now; guarda() } else if (api.nivel === 4 && api.ema > .04 && now - cam > 5000) { api.lento = true; cam = 0; api.ema = 0 } // ni así alcanza: escenario normal
  }
  const niv = () => ({ ultra: 0, alta: 1, baja: 4 }[api.modo] ?? api.nivel);
  function info() { return { modo: { auto: 'Automáticos', ultra: 'Ultra', alta: 'Altos', baja: 'Ligeros', no: 'Sin luces' }[api.modo], nivel: ['ultra', 'alta', 'media', 'básica', 'ligera'][niv()] } }

  const quad = (o, x, y, w, h, W, H) => { g.uniform4f(o.u.r, x, y, w, h); if (o.u.R) g.uniform2f(o.u.R, W, H); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) }, usa = (o, ...t) => { g.useProgram(o.p); t.forEach(([n, x], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); g.uniform1i(o.u[n], i) }) }, a = (o, w, h) => { g.bindFramebuffer(g.FRAMEBUFFER, o); g.viewport(0, 0, w, h) }, punta = (b, n) => { g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, n, g.FLOAT, false, 0, 0) };
  /* s: { W, H, cx, yh: borde del piso, h: alto de la imagen, beat, pul, hot 0–1, vida, lost, over, calm, glow, col, des, z: { im, f, x, y, w, h } } */
  const zeta = h => { try { Z3.lite = niv() > 2; return Z3.dibuja(g, h, 1) } catch (e) { console.warn('Zetta 3D:', e); Z3.ok = false; return null } };
  function frame(s, now, dt) {
    if (!api.ok || lost) return false; mide(dt, now); if (api.lento) return api.lento = false; const n = NIV[niv()], { W, H } = s, k = Math.min(devicePixelRatio || 1, n[0], Math.sqrt(n[1] / (W * H))), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2), E = buf('e', w, h), b1 = buf('b1', bw, bh), b2 = buf('b2', bw, bh), b3 = buf('b3', bw, bh), ra = buf('ra', bw, bh), gw = Math.max(2, w >> 4), gh = Math.max(2, h >> 4), g1 = buf('g1', gw, gh), g2 = buf('g2', gw, gh), z3 = s.z.d3 ? zeta(s.z.h * k * 1.15) : null, zt = z3 ? z3.t : T[s.z.im] || T.baile, pz = z3 ? P.z3 ??= prog(VS, FZ3) : P.z;
    { const u = s.calm ? .35 : Math.max(0, Math.min(1, (s.pr - .12) / .66)); noche = E0.id === 3 ? u : 0 } luces(s, Math.min(.05, dt)); const lm = s.lost || s.calm ? 0 : Math.max(0, Math.min(1, (s.m.ener - .52) * 3.4)) * (.35 + s.m.agudo * .7) * (1 - s.hot * .35) * E0.las * (E0.id === 3 ? noche * noche : 1); las += (lm - las) * Math.min(1, dt * 8); const t = (now / 1000) % 1000;
    const mez = (d, t, n) => d.map((v, i) => noche < .5 ? v + (t[i] - v) * noche * 2 : t[i] + (n[i] - t[i]) * (noche * 2 - 1)), pq = E0.id === 3;
    const amz = pq ? mez(E0.am[2], [.4, .29, .38], [.2, .2, .36]) : E0.am[2], amp = pq ? mez(E0.am[1], [.42, .24, .27], [.09, .09, .2]) : E0.am[1], so = pq ? mez(E0.sol, [1.3, .55, .25, -.1], [.2, .3, .7, 0]) : E0.sol, nb = pq ? .15 + noche * .9 : E0.nie, po = pq ? [.45 - noche * .25, .35 + noche * .25, .12, .15 + noche] : E0.pol;
    const com = o => { const u = o.u; if (u.am) g.uniform3fv(u.am, o === P.f ? E0.am[0] : amz); if (u.sol) g.uniform4f(u.sol, so[0], so[1], so[2], nb); if (u.no) g.uniform2f(u.no, noche, o === P.f ? 1 : so[3]); if (u.pol) g.uniform4fv(u.pol, s.calm ? [0, 0, 0, 0] : po); g.uniform2f(u.R, W, H); g.uniform3f(u.G, s.cx, s.yh, s.h); g.uniform1f(u.t, s.calm ? 0 : t); if (u.pul) g.uniform1f(u.pul, s.pul); if (u.hot) g.uniform1f(u.hot, s.hot); if (u.fx) g.uniform1f(u.fx, n[2]); g.uniform4fv(u.L, Lz); g.uniform3fv(u.C, Cz); if (u.F) g.uniform3fv(u.F, Fz); if (u.Z) g.uniform4f(u.Z, (s.z.x - s.cx) / s.h, (s.z.y - s.yh) / s.h, s.z.w / s.h, s.z.h / s.h); if (u.cel) g.uniform1f(u.cel, s.z.d3 ? 0 : s.z.f); if (u.alz) g.uniform1f(u.alz, (s.z.alto || 0) / s.h); if (u.ce) g.uniform1f(u.ce, s.z.d3 ? 1 : .125); if (u.hit) { g.uniform3fv(u.hit, hit); } if (u.hitx) g.uniform1f(u.hitx, hx); if (u.B) g.uniform4fv(u.B, s.m.b); if (u.mu) g.uniform4f(u.mu, s.calm ? 0 : s.m.golpe * .5 + s.m.bajo * .5, s.calm ? 1 : s.m.onda, s.m.agudo, las) };
    g.disable(g.BLEND); punta(T.q, 2); a(E.f, w, h); usa(P.f, ['A', T.A], ['N', T.N], ['S', T.S], ['Zt', zt]); com(P.f); if (P.f.u.ap) g.uniform3fv(P.f.u.ap, amp); quad(P.f, 0, 0, W, H, W, H);
    g.enable(g.BLEND); if (s.al) { P.w ??= prog(VS, FW); T.w ??= tex(s.al.im, true); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); usa(P.w, ['I', T.w]); g.uniform1f(P.w.u.v, s.al.v); quad(P.w, s.al.x, s.al.y, s.al.w, s.al.h, W, H) }
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); z3 ? usa(pz, ['Zt', zt], ['Zn', z3.n]) : usa(pz, ['Zt', zt]); com(pz); if (z3) { const b = Z3.alumbra(s.z); g.uniform4f(pz.u.ne, b ? (b.x - s.cx) / s.h : 0, b ? (b.y - s.yh) / s.h : 0, 70, b ? b.w : 0); g.uniform3fv(pz.u.nc, b ? b.c : [0, 0, 0]) } quad(pz, s.z.x, s.z.y, s.z.w, s.z.h, W, H);
    if (!s.calm) { g.blendFunc(g.ONE, g.ONE); punta(T.d, 3); usa(P.p); com(P.p); g.uniform1f(P.p.u.dp, k); g.drawArrays(g.POINTS, 0, n[3]); punta(T.q, 2) } g.disable(g.BLEND);
    a(b1.f, bw, bh); usa(P.b, ['I', E.t]); g.uniform2f(P.b.u.px, 1 / w, 1 / h); quad(P.b, 0, 0, 1, 1, 1, 1);
    if (n[2]) { a(ra.f, bw, bh); usa(P.r, ['I', b1.t]); g.uniform2f(P.r.u.c, (s.cx + E0.ray[0] * s.h) / W, 1 - (s.yh + E0.ray[1] * s.h) / H); quad(P.r, 0, 0, 1, 1, 1, 1) }
    a(b2.f, bw, bh); usa(P.d, ['I', b1.t]); g.uniform2f(P.d.u.px, 1.3 / bw, 0); quad(P.d, 0, 0, 1, 1, 1, 1); a(b3.f, bw, bh); usa(P.d, ['I', b2.t]); g.uniform2f(P.d.u.px, 0, 1.3 / bh); quad(P.d, 0, 0, 1, 1, 1, 1);
    a(g1.f, gw, gh); usa(P.d, ['I', b3.t]); g.uniform2f(P.d.u.px, 1.4 / gw, 0); quad(P.d, 0, 0, 1, 1, 1, 1); a(g2.f, gw, gh); usa(P.d, ['I', g1.t]); g.uniform2f(P.d.u.px, 0, 1.4 / gh); quad(P.d, 0, 0, 1, 1, 1, 1);
    a(null, w, h); usa(P.c, ['I', E.t], ['Bl', b3.t], ['Ra', ra.t], ['Bg', g2.t]); g.uniform2f(P.c.u.ce, s.cx / W, 1 - s.yh / H); g.uniform1f(P.c.u.zo, s.calm ? 0 : s.m.golpe * .014); g.uniform1f(P.c.u.cro, n[2] > 1 && !s.calm ? .0007 + s.m.golpe * .0018 : 0); g.uniform1f(P.c.u.fuerza, .4); g.uniform1f(P.c.u.ray, n[2] ? (.34 + s.m.bajo * .16 + s.hot * .1) * (pq ? .2 + .8 * noche * noche : E0.id === 2 ? 1.5 : 1) : 0); g.uniform1f(P.c.u.des, s.des || 0); quad(P.c, 0, 0, W, H, W, H); return true;
  }
  return api;
})();
