/* ───────── 清晰度：自己选，记在这台电脑上。“自动”按帧数调；选了别的就一直用那一档，不再自己变 ───────── */
const clrM=$('clrm'),clrB=$('clear'),clrK='ac-globe-clear',CLRN={auto:'自动',ultra:'最清晰',high:'高清',mid:'均衡',low:'流畅'};
const clrShow=()=>{for(const b of clrM.querySelectorAll('button')){const on=b.dataset.q===qual.pick;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1}$('cname').textContent=qual.pick==='auto'?'清晰度':CLRN[qual.pick]};
const clrSet=(p,save=true)=>{if(!(p in PICKS))return;const a=qual.pick;if(a==='auto')qual.auto={...qual.by};qual.pick=p;const q=PICKS[p];
  if(q)qual.by.out=qual.by.yard=qual.by.room=q.i;else if(a!=='auto')Object.assign(qual.by,qual.auto);
  gvn.from=-1;gvn.ok=gvn.up=gvn.cap=0;gvn.wait=3;setTier(qual.by[qual.zone]);clrShow();if(save)try{localStorage.setItem(clrK,p)}catch(e){}};
const clrLoad=()=>{let p='auto';try{p=localStorage.getItem(clrK)||'auto'}catch(e){}clrSet(Object.hasOwn(PICKS,p)?p:'auto',false)};
const clrOpen=on=>{if(clrM.hidden!==on)return;clrM.hidden=!on;clrB.setAttribute('aria-expanded',String(on));if(on){const r=clrB.getBoundingClientRect(),w=clrM.offsetWidth;clrM.style.left=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8)+'px';clrM.style.bottom=innerHeight-r.top+14+'px';held.clear();clrM.querySelector('[aria-checked=true]')?.focus()}else if(clrM.contains(document.activeElement))canvas.focus({preventScroll:true})};
clrB.onclick=()=>clrOpen(clrM.hidden);
clrM.onclick=e=>{const b=e.target.closest('button');if(b){clrSet(b.dataset.q);clrOpen(false);canvas.focus({preventScroll:true})}};
addEventListener('pointerdown',e=>{if(!clrM.hidden&&!clrM.contains(e.target)&&!clrB.contains(e.target))clrOpen(false)},true);
addEventListener('resize',()=>clrOpen(false));
clrM.addEventListener('keydown',e=>{const L=[...clrM.querySelectorAll('button')],i=L.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.code];e.stopPropagation();if(d){e.preventDefault();L[(i+d+L.length)%L.length].focus()}else if(e.key==='Escape'){e.preventDefault();clrOpen(false);clrB.focus()}else if(e.key==='Tab')clrOpen(false)});
