// Reduce una malla por colapso de aristas u->v (sin crear vertices nuevos): conserva UV, costuras y bordes
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float c;int u,v,ver;}It;static It*H;static int hn,hc;
static void push(It x){if(hn==hc){hc*=2;H=realloc(H,hc*sizeof(It));}int i=hn++;while(i&&H[(i-1)/2].c>x.c){H[i]=H[(i-1)/2];i=(i-1)/2;}H[i]=x;}
static It pop(){It r=H[0],x=H[--hn];int i=0;for(;;){int k=2*i+1;if(k>=hn)break;if(k+1<hn&&H[k+1].c<H[k].c)k++;if(H[k].c>=x.c)break;H[i]=H[k];i=k;}H[i]=x;return r;}
static const double*P;static int*fv,*fw;static char*dead;static int*ver;static int**L;static int*ln,*lc;static double(*Q)[10];static const float*imp;
static double qe(const double*q,const double*p){double x=p[0],y=p[1],z=p[2];return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9];}
static void plano(double*q,double a,double b,double c,double d,double w){q[0]+=w*a*a;q[1]+=w*a*b;q[2]+=w*a*c;q[3]+=w*a*d;q[4]+=w*b*b;q[5]+=w*b*c;q[6]+=w*b*d;q[7]+=w*c*c;q[8]+=w*c*d;q[9]+=w*d*d;}
static void nor(const double*a,const double*b,const double*c,double*n){double u[3]={b[0]-a[0],b[1]-a[1],b[2]-a[2]},v[3]={c[0]-a[0],c[1]-a[1],c[2]-a[2]};n[0]=u[1]*v[2]-u[2]*v[1];n[1]=u[2]*v[0]-u[0]*v[2];n[2]=u[0]*v[1]-u[1]*v[0];}
static void add(int v,int f){if(ln[v]==lc[v]){lc[v]=lc[v]?lc[v]*2:8;L[v]=realloc(L[v],lc[v]*sizeof(int));}L[v][ln[v]++]=f;}
static void limpia(int v){int k=0;for(int i=0;i<ln[v];i++)if(!dead[L[v][i]])L[v][k++]=L[v][i];ln[v]=k;}
static int esq(int f,int v){for(int k=0;k<3;k++)if(fv[3*f+k]==v)return k;return -1;}
// mapa de esquinas de u a esquinas de v; regresa numero, 0 si no se puede
static int mapa(int u,int v,int*a,int*b){int n=0,e=0;for(int i=0;i<ln[u];i++){int f=L[u][i],kv=esq(f,v);if(kv<0)continue;e++;int wu=fw[3*f+esq(f,u)],wv=fw[3*f+kv],j;for(j=0;j<n;j++)if(a[j]==wu){if(b[j]!=wv)return 0;break;}if(j==n){if(n==8)return 0;a[n]=wu;b[n++]=wv;}}
 if(!e)return 0;for(int i=0;i<ln[u];i++){int f=L[u][i],wu=fw[3*f+esq(f,u)],j;for(j=0;j<n;j++)if(a[j]==wu)break;if(j==n)return 0;}return n;}
static int vale(int u,int v){ // borde y enlace
 int ef=0,bu=0,com=0;static __thread int nb[512],nc[512];int n=0;
 for(int i=0;i<ln[u];i++){int f=L[u][i];if(esq(f,v)>=0)ef++;for(int k=0;k<3;k++){int x=fv[3*f+k];if(x==u)continue;int j;for(j=0;j<n;j++)if(nb[j]==x){nc[j]++;break;}if(j==n){if(n==512)return 0;nb[n]=x;nc[n++]=1;}}}
 for(int j=0;j<n;j++){if(nc[j]==1)bu++;if(nc[j]>2)return 0;}if(ef>2)return 0;if(bu&&ef!=1)return 0;if(bu>2)return 0;
 for(int j=0;j<n;j++){int x=nb[j];if(x==v)continue;for(int i=0;i<ln[v];i++)if(esq(L[v][i],x)>=0){com++;break;}}if(com!=ef)return 0;
 for(int i=0;i<ln[u];i++){int f=L[u][i];if(esq(f,v)>=0)continue;const double*p[3];double a[3],b[3];for(int k=0;k<3;k++)p[k]=P+3*fv[3*f+k];nor(p[0],p[1],p[2],a);p[esq(f,u)]=P+3*v;nor(p[0],p[1],p[2],b);double la=sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),lb=sqrt(b[0]*b[0]+b[1]*b[1]+b[2]*b[2]);if(lb<1e-14)return 0;if(la>1e-14&&(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])<.25*la*lb)return 0;
  double m=0;for(int k=0;k<3;k++){const double*x=p[k],*y=p[(k+1)%3];double d=(x[0]-y[0])*(x[0]-y[0])+(x[1]-y[1])*(x[1]-y[1])+(x[2]-y[2])*(x[2]-y[2]);if(d>m)m=d;}if(lb<.03*m)return 0;}
 return 1;}
static void mejor(int u){limpia(u);if(!ln[u])return;It b={1e30f,u,-1,ver[u]};int a_[8],b_[8];for(int i=0;i<ln[u];i++){int f=L[u][i];for(int k=0;k<3;k++){int v=fv[3*f+k];if(v==u)continue;double c=qe(Q[u],P+3*v)+qe(Q[v],P+3*v);double d2=0;for(int j=0;j<3;j++){double q=P[3*u+j]-P[3*v+j];d2+=q*q;}c=fmax(c,0)+1e-9*d2*imp[u];if(c<b.c){limpia(v);if(mapa(u,v,a_,b_)&&vale(u,v)){b.c=c;b.v=v;}}}}if(b.v>=0)push(b);}
int reduce(int nv,int nf,const double*pos,int*FV,int*FW,const float*im,int meta,double wb,double lim){
 P=pos;fv=FV;fw=FW;imp=im;dead=calloc(nf,1);ver=calloc(nv,4);L=calloc(nv,sizeof(int*));ln=calloc(nv,4);lc=calloc(nv,4);Q=calloc(nv,80);hc=1<<21;H=malloc(hc*sizeof(It));hn=0;
 for(int f=0;f<nf;f++)for(int k=0;k<3;k++)add(fv[3*f+k],f);
 for(int f=0;f<nf;f++){int*v=fv+3*f;double n[3];nor(P+3*v[0],P+3*v[1],P+3*v[2],n);double l=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l<1e-16)continue;for(int k=0;k<3;k++)n[k]/=l;double d=-(n[0]*P[3*v[0]]+n[1]*P[3*v[0]+1]+n[2]*P[3*v[0]+2]);for(int k=0;k<3;k++)plano(Q[v[k]],n[0],n[1],n[2],d,l*.5*imp[v[k]]);
  for(int k=0;k<3;k++){int a=v[k],b=v[(k+1)%3],os=0,cos_=1;for(int i=0;i<ln[a];i++){int g=L[a][i];if(g==f)continue;int kb=esq(g,b);if(kb<0)continue;os++;if(fw[3*g+esq(g,a)]!=fw[3*f+k]||fw[3*g+kb]!=fw[3*f+(k+1)%3])cos_=0;}
   if(os==1&&cos_)continue;double e[3],m[3];for(int j=0;j<3;j++)e[j]=P[3*b+j]-P[3*a+j];double le=e[0]*e[0]+e[1]*e[1]+e[2]*e[2];m[0]=e[1]*n[2]-e[2]*n[1];m[1]=e[2]*n[0]-e[0]*n[2];m[2]=e[0]*n[1]-e[1]*n[0];double lm=sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);if(lm<1e-16)continue;for(int j=0;j<3;j++)m[j]/=lm;double dm=-(m[0]*P[3*a]+m[1]*P[3*a+1]+m[2]*P[3*a+2]);double w=wb*le*(os==1?.35:1.);plano(Q[a],m[0],m[1],m[2],dm,w*imp[a]);plano(Q[b],m[0],m[1],m[2],dm,w*imp[b]);}}
 for(int u=0;u<nv;u++)mejor(u);int viv=nf;double ult=0;int*vec=malloc(4096*sizeof(int));
 while(viv>meta&&hn){It x=pop();int u=x.u,v=x.v;if(x.ver!=ver[u]||!ln[u])continue;if(x.c>lim)break;limpia(u);limpia(v);int a[8],b[8],n=mapa(u,v,a,b);if(!n||!vale(u,v)){ver[u]++;continue;}
  ult=x.c;int nn=0;for(int i=0;i<ln[u];i++){int f=L[u][i];for(int k=0;k<3;k++){int y=fv[3*f+k];if(y!=u&&nn<4096){int j;for(j=0;j<nn;j++)if(vec[j]==y)break;if(j==nn)vec[nn++]=y;}}}
  for(int i=0;i<ln[u];i++){int f=L[u][i];if(esq(f,v)>=0){dead[f]=1;viv--;}else{int k=esq(f,u);fv[3*f+k]=v;for(int j=0;j<n;j++)if(a[j]==fw[3*f+k]){fw[3*f+k]=b[j];break;}add(v,f);}}
  ln[u]=0;for(int k=0;k<10;k++)Q[v][k]+=Q[u][k];
  for(int i=0;i<nn;i++){ver[vec[i]]++;mejor(vec[i]);}}
 int k=0;for(int f=0;f<nf;f++)if(!dead[f]){for(int j=0;j<3;j++){FV[3*k+j]=fv[3*f+j];FW[3*k+j]=fw[3*f+j];}k++;}printf("quedan %d  error %g  cola %d\n",k,ult,hn);fflush(stdout);return k;}
