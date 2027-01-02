{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nf=n=>n.toLocaleString('en-US');
const EL=['Fire','Water','Earth','Electric','Dark','Light','Ice','Plant','Wind','Metal'],
 EC=['#c8401a','#2f74c8','#835c37','#f0c018','#503878','#f0d070','#88c0e8','#2f7d38','#68b8b0','#686878'],ET=['#c8401a','#2f74c8','#835c37','#946c00','#503878','#8a7038','#3b78a4','#2f7d38','#2b7d76','#686878'], /* ET: behind white words, dark enough to read even when a phone forces dark mode */
 RA=['Common','Uncommon','Rare','Very rare','Mythical'],still=matchMedia('(prefers-reduced-motion:reduce)').matches,
 sheet=matchMedia('(max-width:699px),(max-height:599px)');  // small screens: the creature card opens over the page (same query as index.html)
let D,S,cur=0,flt='all',el=-1,gp=0,ap=0,got=1,tab='ranger';

// ---- the snapshot from the QR code (layout: atlas-page/export.py)
function read(t){
 const b=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));let p=0;
 const u=n=>{let v=0;for(let i=0;i<n;i++)v+=b[p++]*2**(8*i);return v};
 if(b.length<80||u(1)!==1)throw Error('snapshot');
 const o={day:u(2)};const nl=b[p];if(nl<1||nl>16)throw Error('name');o.name=String.fromCharCode(...b.slice(p+1,p+1+nl)).replace(/[^\x20-\x7e]/g,'').trim()||'RANGER';p+=1+nl;
 Object.assign(o,{steps:u(3),total:u(4),goal:Math.max(1,u(1))*1000,streak:u(2),days:u(2),egg:u(1),left:u(2)});
 const d=b.slice(p,p+38),k=b.slice(p+38,p+57),a=b.slice(p+57,p+63);p+=63;
 o.dex=Array.from({length:151},(_,i)=>d[i>>2]>>(i%4*2)&3);o.sp=o.dex.map((_,i)=>k[i>>3]>>(i%8)&1);o.aw=Array.from({length:48},(_,i)=>a[i>>3]>>(i%8)&1);
 const n=u(1);o.pal=u(1);if(n>6||b.length!==p+8*n)throw Error('length');o.team=Array.from({length:n},()=>({s:u(1),lv:u(1),sp:u(1)&1,fit:u(1),mv:[u(1),u(1),u(1),u(1)].filter(m=>m<64)})).filter(m=>m.s<151);
 return o}

// ---- art: run-length frames -> small canvases (mode: 0 colour, 1 silhouette, 2 shaded side)
const cache={};
function art(s,f,mode=0){
 const key=s+'.'+f+'.'+mode;if(cache[key])return cache[key];
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),im=g.createImageData(64,64),r=atob(D.species[s].a[f]),P=D.species[s].p.map(h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)));
 for(let k=0,i=0;i<4096&&k<r.length;){const b=r.charCodeAt(k++);let n=(b>>4)+1;const v=b&15;if(!v&&n===16)n+=r.charCodeAt(k++);
  for(;n--&&i<4096;i++)if(v){const q=mode===1?[8,34,38]:mode===2?P[v].map(x=>x*.62|0):P[v];im.data.set([...q,255],i*4)}}
 g.putImageData(im,0,0);return cache[key]=c}
const known=s=>S.dex[s]>1,own=s=>S.dex[s]===2,  // (3: caught, then given to a friend: shown, but not counted)
 pic=(c,s,mode)=>{c.width=c.height=64;c.getContext('2d').drawImage(art(s,0,mode),0,0)};

// ---- a creature you can spin: its front and back pictures are the two faces of a thick pixel cut-out
class Spin{
 constructor(c){Object.assign(this,{c,g:c.getContext('2d'),a:0,to:0,hop:0,bits:[],s:-1});c.width=c.height=400;let x0,y0,a0,mv;
  c.onpointerdown=e=>{x0=e.clientX;y0=e.clientY;a0=this.a;mv=0;this.drag=1;c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(!this.drag)return;const d=e.clientX-x0;mv=Math.max(mv,Math.abs(d),Math.abs(e.clientY-y0));this.a=a0+d/c.clientWidth*Math.PI*1.5;this.go()};
  const up=()=>{if(!this.drag)return;this.drag=0;this.to=Math.round(this.a/Math.PI)*Math.PI;if(mv<8)this.hi();this.go()};c.onpointerup=up;c.onpointercancel=up;
  new IntersectionObserver(v=>{this.vis=v[0].isIntersecting;this.go()}).observe(c)}
 set(s,sil,spk){this.s=s;this.sil=sil;this.spk=spk;this.a=still?0:-1.1;this.to=0;this.bits=[];this.go()}
 turn(){this.to+=Math.PI;if(still)this.a=this.to;this.go()}
 hi(){if(this.s<0)return;this.hop=performance.now();const col=EC[D.species[this.s].e];if(!still)for(let i=0;i<14;i++)this.bits.push({x:200,y:250,vx:(Math.random()-.5)*9,vy:-4-Math.random()*6,l:1,c:i%2?col:'#fff'});this.go()}
 go(){if(!this.on&&this.s>=0){this.on=1;requestAnimationFrame(t=>this.draw(t))}}
 draw(t){this.on=0;const{g}=this,T=performance.now();if(!this.drag)this.a+=(this.to-this.a)*(still?1:.14);
  g.clearRect(0,0,400,400);g.imageSmoothingEnabled=false;const h=(T-this.hop)/520,up=this.hop&&h<1&&!still?Math.sin(h*Math.PI)*46:0,bob=still||this.sil?0:Math.floor(T/520)%2;
  const co=Math.cos(this.a),si=Math.sin(this.a),Z=5.4,W=64*Z,y=36-up,N=14,th=2.6;
  g.fillStyle='rgba(24,24,40,.35)';g.beginPath();g.ellipse(200,372,96-up*.6,13,0,0,7);g.fill();
  const back=co<0,face=this.sil?1:0,fr=back?3+bob:h<1&&this.hop&&!this.sil?2:bob;
  const put=(im,sx,x)=>{g.save();g.translate(200+x,0);g.scale(sx,1);g.drawImage(im,-W/2,y,W,W);g.restore()};
  if(Math.abs(si)>.02)for(let i=0;i<N;i++){const z=(co>=0?i:N-1-i)-(N-1)/2,f=z>=0?bob:3+bob,k=Math.max(Math.abs(co),.03)*(co<0?-1:1);put(art(this.s,f,this.sil?1:2),z>=0?k:-k,z*th*si)}
  put(art(this.s,fr,face),Math.max(Math.abs(co),.03),(back?-1:1)*(N-1)/2*th*si);
  if(this.spk&&!this.sil)for(let i=0;i<6;i++){const q=still?.5:(T/1400+i*.37)%1,r=Math.sin(q*Math.PI)*13,x=70+(i*137)%270,yy=60+(i*89)%240;g.fillStyle=i%2?'#fff':'#f8e860';g.fillRect(x-r,yy-2.5,r*2,5);g.fillRect(x-2.5,yy-r,5,r*2)}
  this.bits=this.bits.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.vy+=.32;b.l-=.018;g.globalAlpha=Math.max(b.l,0);g.fillStyle=b.c;g.fillRect(b.x,b.y,11,11);g.globalAlpha=1;return b.l>0});
  if(this.vis!==false&&(!still||this.drag))this.go()}}
const hero=new Spin($('hpet')),big=new Spin($('vpet'));

// ---- the landscape behind the partner
function land(){const c=$('land'),w=c.width=Math.max(90,Math.round(c.clientWidth/5)),h=c.height=Math.max(60,Math.round(c.clientHeight/5)),g=c.getContext('2d'),R=(x,y,a,b,f)=>{g.fillStyle=f;g.fillRect(x|0,y|0,a,b)};
 ['#7fd0ee','#9adcf0','#b8e8f3','#d8f3f4'].forEach((f,i)=>R(0,h*i*.15,w,h,f));
 for(let y=-11;y<12;y++){const q=Math.sqrt(121-y*y)|0;R(w*.86-q,h*.17+y,q*2,1,'#fff3b8')}
 [[.5,.27,18],[.55,.1,26],[.72,.38,16]].forEach(([x,y,n])=>{R(w*x,h*y,n,4,'#fff');R(w*x+4,h*y-3,n*.5,3,'#fff')});
 [[.55,9,.045,'#8ccab8',0],[.66,7,.07,'#5fb083',2],[.78,4,.05,'#3f9560',4]].forEach(([b,a,k,f,o],i)=>{for(let x=0;x<w;x++){const y=h*b+Math.round(Math.sin(x*k+o)*a+Math.sin(x*k*2.3+o)*a*.35);R(x,y,1,h,f);if(i===2)R(x,y,1,2,'#74c06a')}
  if(i<2)for(let x=5+i*7;x<w;x+=23+i*8){const y=h*b+Math.round(Math.sin(x*k+o)*a+Math.sin(x*k*2.3+o)*a*.35);for(let j=0;j<9;j++)R(x-(j>>1),y-11+j,1+(j>>1)*2,1,i?'#2c7a55':'#63a899');R(x,y-2,1,3,'#604028')}});
 for(let i=0;i<w*.7;i++){const x=i*37%w,y=h*.88+i*13%(h*.12);R(x,y,1,2,'#74c06a');if(i%5===0)R(x,y-1,2,2,i%2?'#fff':'#f890c0')}}

// ---- the collection
const list=()=>D.order.filter(s=>(el<0||D.species[s].e===el)&&(flt==='all'||(flt==='got'?own(s):flt==='spk'?S.sp[s]:!own(s))));
const pager=(id,p,n)=>{$(id).hidden=n<2;$(id).innerHTML=`<button data-d="-1" ${p?'':'disabled'}>Back</button><span>Page ${p+1} of ${n}</span><button data-d="1" ${p<n-1?'':'disabled'}>More</button>`};
function grid(){let l=list();const N=Math.max(1,Math.ceil(l.length/16));gp=Math.min(gp,N-1);pager('gpg',gp,N);l=l.slice(gp*16,gp*16+16);$('none').hidden=l.length>0;
 $('grid').innerHTML=l.map(s=>`<button data-s="${s}" class="${known(s)?'':'no'}${S.sp[s]?' sp':''}" ${s===cur?'aria-current="true"':''}><canvas></canvas>${S.dex[s]?D.species[s].n:'???'}</button>`).join('');
 for(const b of $('grid').children)pic(b.firstChild,+b.dataset.s,known(+b.dataset.s)?0:1);
 for(const b of $('flt').children)b.setAttribute('aria-pressed',b.dataset.f===flt);for(const b of $('els').children)b.setAttribute('aria-pressed',+b.dataset.e===el)}
const pre=s=>D.species.findIndex(x=>x.evo===s);
function hint(s){const x=D.species[s],p=pre(s),h=[];
 if(x.r===4)return'A legend. Complete the rest of the Atlas and it may come looking for you.';
 if(p>=0)h.push(D.species[p].link?`Trade ${S.dex[p]?'a '+D.species[p].n:'the one before it'} with a friend.`:`${S.dex[p]?D.species[p].n:'A smaller one'} grows into it around level ${D.species[p].lv[0]}.`);
 if(!(x.f&4))h.push(`It lives in ${['Fernwhistle Woods','Puddlebrook','Kitetail Hills','Crumblestone Canyon','Buzzbolt Flats','Snowdrop Peaks','Emberglow Ridge','Copperclank Works','Moonshade Grove','Lantern Summit'][x.h]}${x.f&8?' and comes out in the morning':x.f&1?' and comes out in the daytime':x.f&16?' and comes out in the evening':x.f&2?' and comes out after dark':''}.`);
 return h.join(' ')}
function show(s,open){cur=s;const x=D.species[s],k=known(s),m=S.dex[s]>0,v=$('view');v.style.setProperty('--el',EC[x.e]);v.style.setProperty('--et',ET[x.e]);big.set(s,!k,S.sp[s]);$('vpet').setAttribute('aria-label',m?x.n:'Mystery creature');
 let f=s;while(pre(f)>=0)f=pre(f);const line=[];for(;f>=0;f=D.species[f].evo)line.push(f);
 $('info').innerHTML=`<div><p>No. ${D.order.indexOf(s)+1}</p><h3>${m?x.n:'???'}</h3></div><div class="tags"><span class="e">${EL[x.e]}</span><span>${RA[x.r]}</span><span>${S.dex[s]===3?'Given to a friend':S.sp[s]?'Caught, sparkling':k?'Caught':m?'Seen, not caught yet':'Not met yet'}</span></div>`
 +(k?`<p>${esc(x.t)}</p><div class="st">${['Health','Attack','Defense','Speed'].map((n,i)=>`<span>${n}</span><i style="--w:${x.st[i]}%"></i><span>${x.st[i]}</span>`).join('')}</div>`:`<p><b>Hint:</b> ${hint(s)}</p>`)
 +(line.length>1?`<div class="evo">${line.map((q,i)=>`${i?'<span aria-hidden="true">&#9654;</span>':''}<button data-s="${q}" ${q===s?'aria-current="true"':''}><canvas></canvas>${S.dex[q]?D.species[q].n:'???'}</button>`).join('')}</div>`:'');
 for(const b of $('info').querySelectorAll('button'))pic(b.firstChild,+b.dataset.s,known(+b.dataset.s)?0:1);
 for(const b of $('grid').children)+b.dataset.s===s?b.setAttribute('aria-current',true):b.removeAttribute('aria-current');
 v.scrollTop=0;if(open&&sheet.matches){v.classList.add('open');document.body.classList.add('lock');$('close').focus({preventScroll:true})}}
function shut(){if(!$('view').classList.contains('open'))return;$('view').classList.remove('open');document.body.classList.remove('lock');$('grid').querySelector('[aria-current]')?.focus()}
function step(d){const l=list();if(!l.length)return;const i=l.indexOf(cur),j=(i<0?0:i+d+l.length)%l.length;if((j>>4)!==gp){gp=j>>4;grid()}show(l[j])}
const pick=e=>{const b=e.target.closest('button[data-s]');if(b)show(+b.dataset.s,1)};
$('grid').onclick=$('info').onclick=pick;$('mates').onclick=e=>{const b=e.target.closest('button');if(!b)return;find(+b.dataset.s);go('col');show(+b.dataset.s,1)};
const find=s=>{flt='all';el=D.species[s].e;gp=list().indexOf(s)>>4;grid()};
function go(t,f){tab=document.body.dataset.tab=t;for(const b of $('tabs').querySelectorAll('[role=tab]')){const o=b.id==='t-'+t;b.setAttribute('aria-selected',o);b.tabIndex=o?0:-1;$(b.id.slice(2)).hidden=!o;if(o&&f)b.focus()}scrollTo(0,0);$(t).scrollTop=0;if(t==='ranger'&&D)land()}
$('tabs').onclick=e=>{const b=e.target.closest('[role=tab]');if(b)go(b.id.slice(2))};
$('tabs').onkeydown=e=>{if(!e.target.closest('[role=tab]'))return;const T=['ranger','col','team','aw'],d={ArrowLeft:3,ArrowRight:1}[e.key];if(d){e.stopPropagation();go(T[(T.indexOf(tab)+d)%4],1)}};
$('gpg').onclick=e=>{const b=e.target.closest('button');if(b){gp+=+b.dataset.d;grid()}};$('apg').onclick=e=>{const b=e.target.closest('button');if(b){ap+=+b.dataset.d;shelf()}};
$('aflt').onclick=e=>{const b=e.target.closest('button');if(b){got=+b.dataset.g;ap=0;shelf()}};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('close').onclick=shut;
addEventListener('keydown',e=>{if($('about').open)return;if(e.key==='Escape')shut();if(tab!=='col')return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
$('flt').onclick=e=>{const b=e.target.closest('button');if(b){flt=b.dataset.f;gp=0;grid()}};$('els').onclick=e=>{const b=e.target.closest('button');if(b){el=el===+b.dataset.e?-1:+b.dataset.e;gp=0;grid()}};

// ---- the award shelf, 12 at a time (6 on a phone)
const med=o=>`<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M7 0h6l5 14h-6zM23 0h-6l-5 14h6z" fill="${o?'#c93577':'#a58a3c'}"/><circle cx="15" cy="22" r="11" fill="${o?'#f0c018':'#d9bb58'}"/><circle cx="15" cy="22" r="7" fill="${o?'#fff3b8':'#cbae4e'}"/></svg>`;
function shelf(){const l=D.awards.filter((a,i)=>S.aw[i]===got),P=sheet.matches?6:12,N=Math.max(1,Math.ceil(l.length/P));ap=Math.min(ap,N-1);pager('apg',ap,N);for(const b of $('aflt').children)b.setAttribute('aria-pressed',+b.dataset.g===got);
 $('shelf').innerHTML=l.slice(ap*P,ap*P+P).map(a=>`<div class="${got?'on':''}">${med(got)}<b>${a[0]}</b>${a[1]}</div>`).join('')}

// ---- everything else on the page
function fill(sample){
 const main=D.species.map((x,i)=>i).filter(i=>D.species[i].r<4),n=main.filter(own).length,sp=S.sp.filter(Boolean).length,seen=S.dex.filter(v=>v===1).length,date=new Date(S.day*864e5).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'});
 $('name').textContent=S.name;$('when').textContent=S.day?'As of '+date:'';$('cnt').textContent=n+'/150';$('cntx').textContent=`caught, ${sp} sparkling, ${seen} more seen`;
 const p=S.team[S.pal]||S.team[0];if(p){hero.set(p.s,0,p.sp);$('hname').textContent=`${D.species[p.s].n}, level ${p.lv}`;$('hpet').setAttribute('aria-label','Partner: '+D.species[p.s].n)}
 $('steps').textContent=nf(S.steps);$('stepbar').style.width=Math.min(100,S.steps/S.goal*100)+'%';$('steptx').textContent=S.steps>=S.goal?`Goal of ${nf(S.goal)} reached`:`${nf(S.goal-S.steps)} more to reach the goal of ${nf(S.goal)}`;
 const e=S.streak%3,on=S.egg?3:e;$('egg').innerHTML=[0,1,2].map(i=>`<i class="${i<on?'on':''}"></i>`).join('');
 $('eggtx').textContent=S.egg?`An egg is waiting. It hatches in ${nf(S.left)} steps.`:`${e} of 3 goal days in a row. ${3-e} more for an egg.`;
 $('days').textContent=S.days+(S.days===1?' day':' days');$('total').textContent=nf(S.total)+' steps walked in all';
 $('flt').innerHTML=[['all','All'],['got','Caught'],['spk','Sparkling'],['miss','Still to find']].map(([f,t])=>`<button data-f="${f}">${t}</button>`).join('');
 const per=EL.map((_,i)=>{const a=main.filter(s=>D.species[s].e===i);return[a.filter(own).length,a.length]});
 $('els').innerHTML=EL.map((t,i)=>`<button data-e="${i}" style="--c:${ET[i]}">${t}<small>${per[i].join('/')}</small></button>`).join('');
 $('mates').innerHTML=S.team.map((m,i)=>`<button data-s="${m.s}" style="--c:${EC[D.species[m.s].e]}"><span class="pic"><canvas></canvas></span><span class="tx"><b>${D.species[m.s].n}</b>Level ${m.lv}${i===S.pal?', partner':''}${m.sp?', sparkling':''}<br>Fitness ${m.fit}%<br>${m.mv.map(q=>D.moves[q][0]).join(', ')}</span></button>`).join('');
 [...$('mates').children].forEach((b,i)=>pic(b.querySelector('canvas'),S.team[i].s,0));
 const have=S.aw.filter(Boolean).length,A=t=>D.awards.findIndex(a=>a[0]===t),T=[['Collector',n,15],['Quarter Way',n,38],['Halfway There',n,75],['Almost There',n,113],['Completionist',n,150],['Three in a Row',S.streak,3],['Week Walker',S.streak,7],['Month Marcher',S.streak,30],['100K Club',S.total,1e5],['Half Million',S.total,5e5],['Millionaire Walker',S.total,1e6],['Sparkle Hoarder',sp,10],...EL.map((t,i)=>[t+' Master',...per[i]])];
 $('awh').textContent=`${have} of 48 awards`;
 $('near').innerHTML=T.filter(([t,a,b])=>A(t)>=0&&!S.aw[A(t)]&&a<b).sort((x,y)=>y[1]/y[2]-x[1]/x[2]).slice(0,3).map(([t,a,b])=>`<div><h3>${t}</h3><p>${D.awards[A(t)][1]}: ${nf(a)} of ${nf(b)}</p><div class="bar"><i style="width:${a/b*100}%"></i></div></div>`).join('');
 $('aflt').innerHTML=`<button data-g="1">Earned (${have})</button><button data-g="0">Still to earn (${48-have})</button>`;shelf();
 $('foot').textContent=(sample?'Sample page: '+S.name+' is a made-up ranger. ':'')+'This is a snapshot. Scan the pet again to see the latest.';
 grid();show(p?p.s:D.order[0]);land()}
addEventListener('hashchange',()=>location.reload());  // a new snapshot link opened in the same tab
new ResizeObserver(()=>{if(S&&$('land').clientWidth)land()}).observe($('land'));  // turned, folded or full screen: paint the landscape to fit
sheet.onchange=()=>{if(S){shut();shelf()}};

// ---- updates and thanks (the i button): news.json, newest first, 6 at a time
let N=null,up=0;
const news=()=>{const n=Math.ceil(N.length/6);pager('upg',up,n);$('ulist').innerHTML=N.slice(up*6,up*6+6).map(([v,d,t,l],i)=>`<details name="up" ${up+i?'':'open'}><summary><b>${esc(v)}</b><span>${esc(t)}</span><small>${esc(d)}</small></summary><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')};
$('ib').onclick=()=>{shut();$('crew').innerHTML=(S?S.team:[]).map(()=>'<canvas></canvas>').join('');[...$('crew').children].forEach((c,i)=>pic(c,S.team[i].s,0));
 up=0;document.body.classList.add('lock');$('about').showModal();$('ups').scrollTop=$('abb').scrollTop=0;
 if(N)news();else fetch('news.json?v=701fd6e5').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{N=j;news()}).catch(()=>{$('ulist').textContent='The updates didn’t load. Check the internet connection and try again.'})};
const unlock=()=>document.body.classList.remove('lock'),bye=()=>{$('about').close();unlock()};
$('abx').onclick=bye;$('about').onclick=e=>{if(e.target===$('about'))bye()};$('about').onclose=unlock;
$('upg').onclick=e=>{const b=e.target.closest('button');if(b){up+=+b.dataset.d;news();$('ups').scrollTop=0}};

// ---- full screen (hidden where the browser can't do it, such as an iPhone)
const R=document.documentElement,ask=R.requestFullscreen||R.webkitRequestFullscreen,isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
$('fs').hidden=!(ask&&(document.fullscreenEnabled||document.webkitFullscreenEnabled));
$('fs').onclick=async()=>{try{await(isFull()?(document.exitFullscreen||document.webkitExitFullscreen).call(document):ask.call(R,{navigationUI:'hide'}))}catch{}};
document.onfullscreenchange=document.onwebkitfullscreenchange=()=>{const f=!!isFull(),t=f?'Exit full screen':'Full screen';R.classList.toggle('full',f);$('fs').setAttribute('aria-label',t);$('fs').title=t};
fetch('atlas.json?v=0fbb6aba').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{D=d;const h=location.hash.slice(1);if(h)try{S=read(h)}catch{$('name').textContent='That link didn’t work';$('when').textContent='Scan the code on the pet again.';$('tabs').hidden=$('today').hidden=$('hname').hidden=true;return}else S=read(d.sample);fill(!h)}).catch(()=>{$('name').textContent='This page didn’t load';$('when').textContent='Check the internet connection and open it again.'});
}
