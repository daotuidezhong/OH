/* ───────── 雪：颗粒法线、雪下透光、冰晶闪光 ───────── */
// 可无缝平铺的雪面细节：RG 坡度，B 凹凸（凹处偏蓝偏暗）
const snowT=(()=>{const sd=seed,N=512,H=new Float32Array(N*N),pn=(x,y,p)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),m=(a,b)=>h2((a%p+p)%p+p*3.1,(b%p+p)%p+p*1.7);return mix(mix(m(i,j),m(i+1,j),u),mix(m(i,j+1),m(i+1,j+1),u),v)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0;for(const[p,a]of[[5,1],[11,.62],[23,.42],[47,.26]])h+=a*pn(x/N*p,y/N*p,p);H[y*N+x]=h*1.6}
  for(let k=0;k<11000;k++){const cx=rnd(N),cy=rnd(N),r=rnd(1.4,k%14?3.6:7.5),a=(k%5?.10:-.085)*r*rnd(.4,1)*(r>4?.55:1),R0=ceil(r);for(let j=-R0;j<=R0;j++)for(let i=-R0;i<=R0;i++){const d=(i*i+j*j)/(r*r);if(d<1)H[((floor(cy)+j+N)%N)*N+(floor(cx)+i+N)%N]+=a*(1-d)*(1-d)}}
  const D=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=(a,b)=>H[((y+b+N)%N)*N+(x+a+N)%N],sx=(q(1,0)-q(-1,0))*2.1,sy=(q(0,1)-q(0,-1))*2.1,cv=q(0,0)-(q(5,0)+q(-5,0)+q(0,5)+q(0,-5))/4,o=(y*N+x)*4;D[o]=clamp(.5+.5*sx)*255;D[o+1]=clamp(.5+.5*sy)*255;D[o+2]=clamp(.5+cv*1.3)*255;D[o+3]=255}
  const t=new T.DataTexture(D,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;seed=sd;return t})();
const blank=new T.DataTexture(new Uint8Array([255,0,0,255]),1,1,T.RGBAFormat);blank.needsUpdate=true;
const groundU={gA:{value:blank},gH:{value:blank}};         // gA：物件脚下的遮蔽；gH：脚印与雪辙的深浅
const snowMat=({sc=1,ground=false,...o}={})=>{const m=new T.MeshStandardMaterial({color:0xd3dfee,roughness:.86,envMapIntensity:.62,...o});if(ground)m.defines.GROUND='';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{sT:{value:snowT},sc:{value:sc}},groundU);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vL,vG;').replace('#include <project_vertex>',`#include <project_vertex>
{vec4 w_=vec4(transformed,1.);vec3 n_=objectNormal;
#ifdef USE_INSTANCING
w_=instanceMatrix*w_;n_=mat3(instanceMatrix)*n_;
#endif
vL=w_.xyz;vG=n_;vW=(modelMatrix*w_).xyz;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW,vL,vG;uniform sampler2D sT,gA,gH;uniform float sc;float sCav,sAO;${NOISE}
vec4 tri(vec3 p,vec3 w){vec3 a=texture2D(sT,p.zy).rgb-.5,b=texture2D(sT,p.xz).rgb-.5,c=texture2D(sT,p.xy).rgb-.5;return vec4(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.xy,0.)*w.z,a.z*w.x+b.z*w.y+c.z*w.z);}
float glint(vec3 p,float cell,vec3 h1,vec3 h2){vec3 q=p/cell,c=floor(q);float r=hh(c+1.7);if(r<.5)return 0.;vec3 j=vec3(hh(c+4.1),hh(c+9.2),hh(c+6.6)),rn=normalize(vec3(hh(c),hh(c+7.3),hh(c+3.1))-.5);
  float g=pow(max(dot(rn,h1),0.),220.)+pow(max(dot(rn,h2),0.),220.);return g*smoothstep(.30,.06,length(fract(q)-.5-(j-.5)*.4));}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 n=normalize(vG),w=abs(n);w*=w;w*=w;w/=w.x+w.y+w.z;vec3 p=vL*sc;
 vec4 big=mix(tri(p*.83+.17,w),tri(p*.61+.53,w),smoothstep(.35,.65,nn(vL*2.7+5.))),mid=tri(p.zxy*vec3(2.7)+.4,w.zxy),fine=tri(p*7.3,w);mid.xyz=mid.yzx;
 vec3 g=big.xyz*.62+mid.xyz*.58+fine.xyz*.62;sCav=big.w*.5+mid.w*.9+fine.w*1.1;sAO=1.;
 #ifdef GROUND
 {vec2 u=(vL.xz+2.)/4.;float e=1./1024.;float hx=texture2D(gH,u+vec2(e,0.)).r-texture2D(gH,u-vec2(e,0.)).r,hz=texture2D(gH,u+vec2(0.,e)).r-texture2D(gH,u-vec2(0.,e)).r,h=texture2D(gH,u).r;
  float fl=smoothstep(.45,.75,n.y),sd=1.-smoothstep(.30,.62,n.y);h*=fl;g+=vec3(hx,0.,hz)/(8.*e)*1.5*fl;sAO=mix(1.,texture2D(gA,u).r,fl);sCav+=clamp(h*95.,-.75,.25);
  // 侧面断层：一场场雪压出来的层次
  if(sd>0.){float ly=vL.y*46.+nn(vL*2.1)*3.5+nn(vL*7.)*.8,st=nn(vec3(vL.xz*1.3,ly));g+=vec3(0.,(st-nn(vec3(vL.xz*1.3,ly-.45)))*.95,0.)*sd;sCav+=(st-.62)*.75*sd;}
  // 风吹出的细纹：只在开阔处
  float op=smoothstep(.72,1.,sAO)*smoothstep(-.0004,.0004,h+.0004);if(op*fl>0.){vec2 r=vL.xz+vec2(nn(vL*3.1),nn(vL*3.1+7.))*.16;float a=dot(r,vec2(.82,.57))*118.;g+=vec3(.82,0.,.57)*cos(a+nn(vL*9.)*4.)*.16*op*fl*smoothstep(.35,.7,nn(vL*2.3+3.));}}
 #endif
 float gm=length(g);g*=min(1.,1.15/max(gm,1e-4));g-=n*min(dot(g,n),0.);normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz);vec3 vv=normalize(vViewPosition);normal=normalize(normal+vv*max(0.,.06-dot(normal,vv)));}`)
    // 光会渗进雪里：明暗交界处柔一点、偏蓝一点
    .replace('#include <lights_physical_pars_fragment>','#define LIT0 -.25\n'+T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 wr=vec3(.08,.14,.24);vec3 irradiance=clamp((dot(geometryNormal,directLight.direction)+wr)/(1.+wr),0.,1.)*directLight.color;'))
    .replace('#include <opaque_fragment>',`{vec3 vd=normalize(cameraPosition-vW);float cv=clamp(sCav,-1.,.6);
 outgoingLight*=mix(vec3(1.),vec3(.60,.70,.86),clamp(-cv*1.15,0.,1.))*(1.+max(cv,0.)*.22);
 outgoingLight*=mix(vec3(.30,.37,.52),vec3(1.),sAO);
 outgoingLight+=diffuseColor.rgb*(vec3(.010,.022,.052)*sAO+vec3(.05,.075,.13)*smoothstep(-.72,-.95,vL.y));
 float nv=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=vec3(.05,.075,.13)*nv*nv*nv*sAO;
 float lm=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight*=1./(1.+max(lm-.42,0.)*.62);
 float fp=max(length(dFdx(vL)),length(dFdy(vL)))*5.5,lv=max(log2(fp/.0036),0.),fl=floor(lv);vec3 h1=normalize(vd+normalize(vec3(-.5,.68,.2))),h2=normalize(vd+vec3(.25,.35,.9));
 float gs=mix(glint(vL,.0036*exp2(fl),h1,h2),glint(vL,.0036*exp2(fl+1.),h1,h2),fract(lv));
 outgoingLight+=min(gs,1.5)*(outgoingLight*5.+vec3(.10,.15,.24))*sAO*smoothstep(26.,6.,distance(cameraPosition,vW)*sc);}
#include <opaque_fragment>`)};return m};
