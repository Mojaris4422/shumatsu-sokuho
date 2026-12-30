// メモリ帯域：T本のスレッドで4GBを読む。引数: スレッド数 一度に続けて読むKB（ランダムな順）
#include <immintrin.h>
#include <omp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(int c,char**v){int T=atoi(v[1]);size_t N=4ull<<30,B=(size_t)atoi(v[2])*1024,n=N/B;
char*a=aligned_alloc(4096,N);
#pragma omp parallel for num_threads(T)
for(size_t i=0;i<N;i+=4096)memset(a+i,i>>12,4096);
size_t*p=malloc(n*8);for(size_t i=0;i<n;i++)p[i]=i;srand(1);
if(B<N/64)for(size_t i=n-1;i;i--){size_t j=(((size_t)rand()<<16)^rand())%(i+1),t=p[i];p[i]=p[j];p[j]=t;}
double best=0;long s=0;for(int r=0;r<4;r++){double t=omp_get_wtime();
#pragma omp parallel for num_threads(T) schedule(static) reduction(+:s)
for(size_t k=0;k<n;k++){__m512i x=_mm512_setzero_si512();char*q=a+p[k]*B;for(size_t i=0;i<B;i+=64)x=_mm512_add_epi64(x,_mm512_load_si512(q+i));s+=_mm512_reduce_add_epi64(x);}
t=N/(omp_get_wtime()-t)/1e9;if(t>best)best=t;}
printf("threads %d block %sKB  %.1f GB/s (%ld)\n",T,v[2],best,s&1);}
