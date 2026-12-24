#include <math.h>
// por texel: triangulo y coordenadas baricentricas. ex = pixeles extra alrededor
void uvras(int nt,const float*U,int W,float ex,int*id,float*bc,float*dist){for(int t=0;t<nt;t++){const float*u=U+6*t;float a[2]={u[0]*W-.5f,(1-u[1])*W-.5f},b[2]={u[2]*W-.5f,(1-u[3])*W-.5f},c[2]={u[4]*W-.5f,(1-u[5])*W-.5f};float A=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(A)<1e-7f)continue;
 int x0=floorf(fminf(a[0],fminf(b[0],c[0]))-ex),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))+ex),y0=floorf(fminf(a[1],fminf(b[1],c[1]))-ex),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))+ex);if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=W)y1=W-1;
 float la=hypotf(c[0]-b[0],c[1]-b[1])/fabsf(A),lb=hypotf(c[0]-a[0],c[1]-a[1])/fabsf(A),lc=hypotf(b[0]-a[0],b[1]-a[1])/fabsf(A);
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float w1=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/A,w2=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/A,w0=1-w1-w2;float d=fmaxf(fmaxf(-w0/la,-w1/lb),-w2/lc);if(d>ex)continue;if(d<0)d=0;int i=y*W+x;if(d>=dist[i])continue;dist[i]=d;id[i]=t;bc[3*i]=w0;bc[3*i+1]=w1;bc[3*i+2]=w2;}}}
