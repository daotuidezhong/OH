// 噪声查表：格点上的随机数开场时在显卡里算好，存进 128³ 的表，一格放横竖相邻的四个；取一次噪声从八次散列变成两次取样，数值和现算的一样
const NZ={value:null},MND={value:null};
{const N=128,rt=new T.WebGL3DRenderTarget(N,N,N,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,generateMipmaps:false}),q=new T.FullScreenQuad(new T.ShaderMaterial({uniforms:{z:{value:0}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform float z;float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 p=vec3(floor(gl_FragCoord.xy),z);p-=128.*step(64.,p);vec2 e=vec2(1.,0.);gl_FragColor=vec4(hh(p),hh(p+e.xyy),hh(p+e.yxy),hh(p+e.xxy));}`,depthTest:false,depthWrite:false}));
 for(let i=0;i<N;i++){q.material.uniforms.z.value=i;renderer.setRenderTarget(rt,i);q.render(renderer)}renderer.setRenderTarget(null);q.material.dispose();q.dispose();NZ.value=rt.texture;rt.texture.isRenderTargetTexture=false;
 // 用到噪声的材质有几十种，统一在编译前把表接上；toString 仍给原来那段，着色器照旧按内容归并
 const wrap=f=>{const w=function(s,r){f.call(this,s,r);if(s.fragmentShader.includes('nzT')||s.vertexShader.includes('nzT'))s.uniforms.nzT=NZ;if(s.fragmentShader.includes('shadowmap_pars_fragment'))s.uniforms.mnD=MND};w.toString=()=>f.toString();return w},K=Symbol('obc'),none=wrap(()=>{});
 Object.defineProperty(T.Material.prototype,'onBeforeCompile',{configurable:true,get(){return this[K]||none},set(f){this[K]=wrap(f)}})}
/* ───────── 影子取样省着算 ─────────
   点光影子原来每像素取九次样，次次重新把方向摊到六面展开图上。九个点几乎总在同一面里，这里只摊一次；背光的面本来就照不到，不再取样。取的格子和原来一样 */
{const C=T.ShaderChunk,rep=(k,a,b)=>{const s=C[k].replace(a,b);if(s===C[k])console.warn('着色器没对上 '+k);C[k]=s};
 rep('shadowmap_pars_fragment','unpackRGBAToDepth( texture2D( depths, uv ) )','unpackRGBAToDepth( textureLod( depths, uv, 0. ) )');
 rep('shadowmap_pars_fragment',/shadow = \(\s*texture2DCompare\( shadowMap, cubeToUV\( bd3D \+ offset\.xyy[\s\S]*?\* \( 1\.0 \/ 9\.0 \);/,`float o_=shadowRadius*texelSize.y,q_=1.-2.*texelSize.y;vec3 A_=abs(bd3D);float M_=max(A_.x,max(A_.y,A_.z)),m_=A_.x+A_.y+A_.z-M_-min(A_.x,min(A_.y,A_.z));
	if((m_+o_)<(M_-o_)*(1.-1.6*texelSize.y)){vec2 p_,S_,K_;if(A_.z==M_){float s=bd3D.z>0.?1.:0.;p_=bd3D.xy;S_=vec2(1.-2.*s,1.);K_=vec2(4.*s,0.);}else if(A_.x==M_){float s=sign(bd3D.x);p_=bd3D.zy;S_=vec2(s,1.);K_=vec2(2.*s,0.);}else{float s=sign(bd3D.y);p_=bd3D.xz;S_=vec2(1.,s);K_=vec2(2.*s+2.,-2.);}
	 vec2 c_=vec2(.125,.25)*K_+vec2(.375,.75),d_=vec2(.125,.25)*S_*p_*q_,h_=vec2(.125,.25)*o_*q_;float k_=1./(M_+o_);vec2 e_=c_+d_*k_,w_=h_*k_,x_=vec2(w_.x,-w_.y);
	 shadow=texture2DCompare(shadowMap,c_+d_/M_,dp)+texture2DCompare(shadowMap,e_+w_,dp)+texture2DCompare(shadowMap,e_-w_,dp)+texture2DCompare(shadowMap,e_+x_,dp)+texture2DCompare(shadowMap,e_-x_,dp);
	 k_=1./(M_-o_);e_=c_+d_*k_;w_=h_*k_;x_=vec2(w_.x,-w_.y);shadow=(shadow+texture2DCompare(shadowMap,e_+w_,dp)+texture2DCompare(shadowMap,e_-w_,dp)+texture2DCompare(shadowMap,e_+x_,dp)+texture2DCompare(shadowMap,e_-x_,dp))*(1./9.);}
	else{shadow=0.;for(int i=0;i<9;i++)shadow+=texture2DCompare(shadowMap,cubeToUV(bd3D+(i==8?vec3(0.):vec3((i&1)==0?-o_:o_,(i&2)==0?-o_:o_,(i&4)==0?-o_:o_)),texelSize.y),dp);shadow*=1./9.;}`);
 // 月光影子：原来是 4×4 格手工比较再按位置混合，和四次带线性混合的硬件比较取样是同一个加权和
 C.shadowmap_pars_fragment+=`
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
uniform sampler2DShadow mnD;float moonSh(vec2 sz,float I,float bias,vec4 c){c.xyz/=c.w;c.z+=bias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;vec2 u=c.xy*sz+.5,f=fract(u),b=floor(u)-.5,w0=2.-f,w1=1.+f,p0=(b-1.+1./w0)/sz,p1=(b+1.+f/w1)/sz;
 return mix(1.,(textureLod(mnD,vec3(p0,c.z),0.)*w0.x*w0.y+textureLod(mnD,vec3(p1.x,p0.y,c.z),0.)*w1.x*w0.y+textureLod(mnD,vec3(p0.x,p1.y,c.z),0.)*w0.x*w1.y+textureLod(mnD,vec3(p1,c.z),0.)*w1.x*w1.y)/9.,I);}
#endif
`;
 rep('lights_fragment_begin',/getShadow\( directionalShadowMap\[ i \], directionalLightShadow\.shadowMapSize, directionalLightShadow\.shadowIntensity, directionalLightShadow\.shadowBias, directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \)/,'moonSh(directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,vDirectionalShadowCoord[ i ])');
 rep('lights_fragment_begin',/(getPointLightInfo\([\s\S]*?)\t\tRE_Direct\( directLight/,'$1if(directLight.visible&&max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))>LIT0)RE_Direct( directLight');   // 照不到的灯不算
 C.lights_fragment_begin='#ifndef LIT0\n#define LIT0 0.\n#endif\n'+C.lights_fragment_begin;   // 雪地的光会绕过明暗交界，自己另定一条线
 for(const f of['getPointShadow','moonSh'])C.lights_fragment_begin=C.lights_fragment_begin.replace(new RegExp('directLight\\.color \\*= \\( directLight\\.visible && receiveShadow \\) \\? ('+f+'\\([^;]*\\)) : 1\\.0;'),'if(directLight.visible&&receiveShadow&&max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))>LIT0)directLight.color*=$1;');
}
/* ───────── 抗锯齿合并只做一次 ─────────
   一帧里屋里、厨房、屋外接着往同一张多重采样的画布上画，每画完一间 three 都会整屏合并一次，深度也跟着抄。这里只在最后一间画完才合并；深度只有玻璃那一步要看窗外远近时才抄。rsv：1 颜色，2 深度 */
let rsv=3;{const g=renderer.getContext(),f=g.blitFramebuffer.bind(g);g.blitFramebuffer=(a,b,c,d,e,h,i,j,m,q)=>{m&=(rsv&1?g.COLOR_BUFFER_BIT:0)|(rsv&2?g.DEPTH_BUFFER_BIT:0);if(m)f(a,b,c,d,e,h,i,j,m,q)}}
