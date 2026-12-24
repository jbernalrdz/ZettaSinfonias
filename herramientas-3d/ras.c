#include <math.h>
#include <stdlib.h>
#include <string.h>
// P: posiciones en pantalla (x,y,z) z mayor = mas cerca; N normales; UV por esquina; salida: color lineal, normal, profundidad
void ras(int nt,const int*F,const float*P,const float*N,const float*UV,const unsigned char*T,int ts,int W,int H,unsigned char*C,float*No,float*Z){
 for(int t=0;t<nt;t++){const int*f=F+3*t;const float*a=P+3*f[0],*b=P+3*f[1],*c=P+3*f[2];
  float A=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(A)<1e-9f)continue;
  int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
   float w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/A,w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/A,w0=1-w1-w2;if(w0<-1e-5f||w1<-1e-5f||w2<-1e-5f)continue;
   float z=w0*a[2]+w1*b[2]+w2*c[2];int i=y*W+x;if(z<=Z[i])continue;Z[i]=z;
   for(int k=0;k<3;k++)No[3*i+k]=w0*N[3*f[0]+k]+w1*N[3*f[1]+k]+w2*N[3*f[2]+k];
   const float*u=UV+6*t;float U=(w0*u[0]+w1*u[2]+w2*u[4])*ts-.5f,V=(1-(w0*u[1]+w1*u[3]+w2*u[5]))*ts-.5f;
   int iu=floorf(U),iv=floorf(V);float fu=U-iu,fv=V-iv;
   #define TX(m,n) (T+3*((((n)<0?0:(n)>=ts?ts-1:(n)))*ts+((m)<0?0:(m)>=ts?ts-1:(m))))
   const unsigned char*p=TX(iu,iv),*q=TX(iu+1,iv),*r=TX(iu,iv+1),*s=TX(iu+1,iv+1);
   for(int k=0;k<3;k++)C[3*i+k]=(1-fv)*((1-fu)*p[k]+fu*q[k])+fv*((1-fu)*r[k]+fu*s[k])+.5f;}}}
