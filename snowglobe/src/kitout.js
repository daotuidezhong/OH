  /* 厨房的外壳：接在后墙外，和前面飘窗一样的小尖顶。随机数用自己的，不影响别处 */
  {const keep=seed;seed=5150;const{cx,w,z}=KT,kh=.34;
   // 正屋后檐的积雪有一截伸进了厨房里，切掉
   {const p=V(),q=[];for(const g of b.g.snow){const a=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;let hit=0;const P=[],N=[],U=[];for(let i=0;i<a.count;i+=3){let c=0;for(let k=0;k<3;k++){p.fromBufferAttribute(a,i+k).applyMatrix4(HI);if(abs(p.x-cx)<w-.012&&p.z<-.384&&p.y>.33&&p.y<.50)c++}if(c===3){hit++;continue}for(let k=0;k<3;k++){P.push(a.getX(i+k),a.getY(i+k),a.getZ(i+k));N.push(n.getX(i+k),n.getY(i+k),n.getZ(i+k));U.push(u.getX(i+k),u.getY(i+k))}}if(!hit){q.push(g);continue}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));q.push(G)}b.g.snow=q}
   b.box('mort',w*2+.045,.085,.44,cx,0,-.60);
   logs(b,cx-w-.05,cx+w+.05,z,.03,n-3,LR,OK);[.027,-.012,-.035].forEach((e,i)=>logs(b,cx-w-e,cx+w+e,z,.03+(n-3+i)*LR*1.940,1,LR,OK));
   for(const s of[-1,1])b.in(mat4(cx+s*w,LR*.97,-.615,0,PI/2,0),()=>{logs(b,-.225,.235,0,.03,n-2);b.box('dark',.44,.05,.012,0,.436,0)});
   b.in(mat4(cx,0,z),()=>{gableLogs(b,w,H-.01,kh,0,LR,OKG);const g=new T.Shape();g.moveTo(-w,0);g.lineTo(w,0);g.lineTo(0,kh-.02);g.closePath();const q=new T.Path();q.moveTo(-.054,.074);q.lineTo(-.054,.186);q.lineTo(.054,.186);q.lineTo(.054,.074);q.closePath();g.holes.push(q);b.add('dark',new T.ExtrudeGeometry(g,{depth:.012,bevelEnabled:false}),mat4(0,H,.012))});
   b.in(mat4(cx,H+kh,-.482,0,PI/2,0),()=>roof(b,{len:.836,half:w,rise:kh,over:.075,s:17,c:'_k'}));
   windowAt(b,.20,.186,.06,.31,z-LR,PI,{seed:11,kind:'kit'});windowAt(b,.1,.11,cx,.592,z-LR,PI,{sh:false,seed:12,box:false,kind:'kitG'});
   ici(b,V(cx-w-.06,.405,z-.105),V(cx,.80,z-.105),13,.05);ici(b,V(cx+w+.06,.405,z-.105),V(cx,.80,z-.105),13,.05);
   ici(b,V(cx-w-.052,.392,-.86),V(cx-w-.052,.392,-.47),10,.05);ici(b,V(cx+w+.052,.392,-.86),V(cx+w+.052,.392,-.47),10,.05);
   str(b,[V(cx-w-.05,.398,z-.118),V(cx,.808,z-.118),V(cx+w+.05,.398,z-.118)],10,.012);
   // 油烟机的铜烟筒：从右坡屋面穿出来，带伞帽，帽上积着雪
   b.in(mat4(.330,.640,-.560,0,0,0,1.15),()=>{b.add('stone',lathe([[.030,-.03],[.030,.006],[.0245,.014],[.0205,.016]],28));b.add('copperO',lathe([[.0165,-.02],[.0165,.058],[.0176,.0585],[.0176,.0625],[.0165,.063],[.0165,.122],[.0182,.123],[.0182,.127],[.0165,.1275]],32));
    for(let i=0;i<4;i++){const a=i*PI/2+.4;b.rod('copperO',V(cos(a)*.0155,.122,sin(a)*.0155),V(cos(a)*.0155,.146,sin(a)*.0155),.0012,.0012,6)}b.add('copperO',lathe([[.0285,.1435],[.029,.145],[.0205,.1545],[.0095,.1625],[.0025,.1655],[0,.166]],36));b.add('snow',lathe([[.0275,.1455],[.0262,.1525],[.0185,.1615],[.0082,.1695],[0,.1715]],26,true))});
   seed=keep}
