// run the packed city through the geometry step in plain Node, with a time limit per building
import fs from 'node:fs';import zlib from 'node:zlib';
const a=zlib.inflateSync(Buffer.from(fs.readFileSync('src/city.b64','utf8'),'base64'));let i=0,m=0,mm=0,c={},bad=0,n0=0;
const vi=()=>{let r=0,s=0,b;do{b=a[i++];r+=(b&127)*2**s;s+=7}while(b&128);return r},zz=()=>{const v=vi();return v&1?-(v+1)/2:v/2};
while(i<a.length){const k=a[i++],p=a[i++],n=zz();c[k]=(c[k]||0)+1;if(n>mm)mm=n;let x=0,z=0;for(let j=0;j<n;j++){x+=zz();z+=zz();if(!isFinite(x+z)||Math.abs(x)>33000)bad++}n0+=k>=16?n:0}
console.log(c,'longest',mm,'bad',bad,'building points',n0);
