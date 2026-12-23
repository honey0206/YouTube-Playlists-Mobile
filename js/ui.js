import*as D from'./db.js';import*as Y from'./api.js';
const $=s=>document.querySelector(s),V=$('#view'),L=$('#layer'),NAV=$('#nav'),PW=$('#pw');
const NAV_PILL=document.createElement('span');NAV_PILL.className='nav-pill';NAV_PILL.setAttribute('aria-hidden','true');NAV.append(NAV_PILL);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let P=[],I=[],M={},pref={apiKey:'',auto:true},player,cur=null,loaded=null,ready,loading=true,bk;
const SL={todo:'Not started',progress:'In progress',done:'Completed'};
const NAV_SPRING={mass:1,stiffness:300,damping:27.7},NAV_STEP=1/120;
const navPill={x:0,y:0,w:0,vX:0,vW:0,targetX:0,targetW:0,baseW:0,direction:1,ready:false};
let navFrame=null,navLastTime=0,navAccumulator=0;
function renderNavPill(){const stretch=Math.min(Math.abs(navPill.vX)*.00012,.08),scale=navPill.w/navPill.baseW*(1+stretch),origin=navPill.direction<0?navPill.baseW:0;NAV_PILL.style.transform=`translate3d(${navPill.x+origin*(scale-1)}px,${navPill.y}px,0) scaleX(${scale})`;NAV_PILL.style.transformOrigin=navPill.direction<0?'100% 50%':'0% 50%'}
function animateNavPill(time){if(navFrame===null)return;navAccumulator+=Math.min((time-navLastTime)/1000,.05);navLastTime=time;
while(navAccumulator>=NAV_STEP){const xError=navPill.targetX-navPill.x,wError=navPill.targetW-navPill.w;navPill.vX+=(NAV_SPRING.stiffness*xError-NAV_SPRING.damping*navPill.vX)/NAV_SPRING.mass*NAV_STEP;navPill.vW+=(NAV_SPRING.stiffness*wError-NAV_SPRING.damping*navPill.vW)/NAV_SPRING.mass*NAV_STEP;navPill.x+=navPill.vX*NAV_STEP;navPill.w+=navPill.vW*NAV_STEP;navAccumulator-=NAV_STEP}
if(Math.abs(navPill.vX)>.5)navPill.direction=Math.sign(navPill.vX);
if(Math.abs(navPill.targetX-navPill.x)<.15&&Math.abs(navPill.vX)<.9&&Math.abs(navPill.targetW-navPill.w)<.15&&Math.abs(navPill.vW)<.9){navPill.x=navPill.targetX;navPill.w=navPill.targetW;navPill.vX=navPill.vW=0;renderNavPill();navFrame=null;navLastTime=navAccumulator=0;return}
renderNavPill();navFrame=requestAnimationFrame(animateNavPill)}
function positionNavPill(){const b=NAV.querySelector('button.on');if(!b||NAV.classList.contains('off'))return;if(navResizeObserver)navResizeObserver.observe(b);const r=b.getBoundingClientRect(),n=NAV.getBoundingClientRect(),x=r.left-n.left,w=r.width;
if(!navPill.ready){navPill.x=navPill.targetX=x;navPill.y=r.top-n.top;navPill.w=navPill.targetW=navPill.baseW=w;navPill.ready=true;NAV_PILL.style.width=`${w}px`;NAV_PILL.style.height=`${r.height}px`;renderNavPill();return}
navPill.targetX=x;navPill.y=r.top-n.top;navPill.targetW=w;if(navPill.baseW!==w){navPill.baseW=w;NAV_PILL.style.width=`${w}px`}NAV_PILL.style.height=`${r.height}px`;
if(matchMedia('(prefers-reduced-motion: reduce)').matches){if(navFrame!==null)cancelAnimationFrame(navFrame);navFrame=null;navLastTime=navAccumulator=0;navPill.x=navPill.targetX;navPill.w=navPill.targetW;navPill.vX=navPill.vW=0;renderNavPill();return}
if(navFrame===null&&Math.abs(navPill.targetX-navPill.x)<.15&&Math.abs(navPill.vX)<.9&&Math.abs(navPill.targetW-navPill.w)<.15&&Math.abs(navPill.vW)<.9){navPill.x=navPill.targetX;navPill.w=navPill.targetW;navPill.vX=navPill.vW=0;renderNavPill();return}
if(navFrame===null){navLastTime=performance.now();navAccumulator=0;navFrame=requestAnimationFrame(animateNavPill)}renderNavPill()}
const navResizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(positionNavPill):null;if(navResizeObserver)navResizeObserver.observe(NAV);else addEventListener('resize',positionNavPill);
const load=async()=>{[P,I]=await Promise.all([D.all('playlists'),D.all('items')]);const m=await D.all('meta');M={};m.forEach(x=>M[x.key]=x);pref={...pref,...(M.prefs||{})}};
const items=id=>I.filter(i=>i.pid===id).sort((a,b)=>a.pos-b.pos);
const st=id=>{const a=id?I.filter(i=>i.pid===id):I,d=a.filter(i=>i.status==='done').length,p=a.filter(i=>i.status==='progress').length;return{n:a.length,d,p,r:a.length-d-p,pc:a.length?Math.round(d/a.length*100):0}};
const bar=pc=>`<div class="bar"><i style="width:${pc}%"></i></div>`;
const ago=t=>{if(!t)return'never';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const toast=m=>{document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3000)};
const close=()=>{L.innerHTML=''};
const sheet=h=>{L.innerHTML=`<div class="scrim" data-act="close"></div><div class="sheet">${h}</div>`};
const ask=(msg,act,p)=>{L.innerHTML=`<div class="scrim" data-act="close"></div><div class="dlg"><b>${esc(msg)}</b><div><button class="btn" data-act="close">Cancel</button><button class="btn p" data-act="${act}" data-p="${p||''}">Confirm</button></div></div>`};
const vrow=v=>`<div class="row" data-act="play" data-p="${v.pid}" data-v="${v.vid}"><img class="thumb" loading="lazy" src="${esc(v.thumb)}" alt=""><div class="grow"><b class="t2">${esc(v.title)}</b><span class="mute">${v.status==='done'?'✓ ':''}${SL[v.status]}</span></div><button class="ico" data-act="vmenu" data-p="${v.pid}" data-v="${v.vid}" aria-label="More options">⋮</button></div>`;
const pcard=p=>{const s=st(p.id),f=items(p.id)[0];return`<div class="card pl" data-act="open" data-p="${p.id}"><img class="thumb" loading="lazy" src="${esc(f?.thumb||'')}" alt=""><div class="grow"><b class="t2">${esc(p.title)}</b><span class="mute">${s.d}/${s.n} watched · ${p.type==='imported'?'YouTube':'Custom'}</span>${bar(s.pc)}</div></div>`};
const empty=(t,s,b)=>`<div class="empty"><b>${t}</b>${s}${b?`<button class="btn p w" data-act="add">${b}</button>`:''}</div>`;
const sk=()=>'<div class="sk"></div>'.repeat(4);
const listPL=q=>{q=q.toLowerCase();const a=P.filter(p=>p.title.toLowerCase().includes(q)),v=q?I.filter(i=>i.title.toLowerCase().includes(q)).slice(0,20):[];
return a.map(pcard).join('')+(v.length?`<h2>Videos</h2>${v.map(vrow).join('')}`:'')||(P.length?empty('No matches','Try a different search.'):empty('No playlists','Import from YouTube or start a custom one.','Add a playlist'))};
const listV=(id,q)=>{q=q.toLowerCase();return items(id).filter(i=>i.title.toLowerCase().includes(q)).map(vrow).join('')||empty('No videos','Nothing here yet.')};
const scr={
home(){const s=st(),l=M.last&&I.find(i=>i.k===M.last.pid+'|'+M.last.vid),rec=I.filter(i=>i.status!=='todo').sort((a,b)=>b.updated-a.updated).slice(0,4),add=[...I].sort((a,b)=>b.added-a.added).slice(0,4);
if(!P.length)return`<header><h1>YouTube Playlists</h1></header>`+empty('Nothing to watch yet','Import a YouTube playlist or create your own.','Add a playlist');
return`<header><h1>YouTube Playlists</h1></header><div class="card stats"><div class="grow"><b>${P.length}</b><span>Playlists</span></div><div class="grow"><b>${s.n}</b><span>Videos</span></div><div class="grow"><b>${s.d}</b><span>Completed</span></div></div>${bar(s.pc)}<span class="mute" style="margin-top:6px">${s.pc}% complete overall</span>`
+(l?`<h2>Continue watching</h2>${vrow(l)}`:'')+(rec.length?`<h2>Recently watched</h2>${rec.map(vrow).join('')}`:'')+(add.length?`<h2>Recently added</h2>${add.map(vrow).join('')}`:'')+`<h2>Your playlists</h2>${P.slice(0,4).map(pcard).join('')}`},
playlists(){return`<header><h1>Playlists</h1></header><input class="in" id="q" type="search" placeholder="Search playlists and videos"><div id="pl">${listPL('')}</div><button class="fab" data-act="add" aria-label="Add playlist">+</button>`},
detail(id){const p=P.find(x=>x.id===id);if(!p)return empty('Playlist not found','');const s=st(id),l=M['last:'+id];
return`<header><button class="ico" data-act="back" aria-label="Back">←</button><h1 class="t2" style="font-size:22px">${esc(p.title)}</h1><button class="ico" data-act="plmenu" data-p="${id}" aria-label="Playlist options">⋮</button></header><div class="card" style="display:block"><b>${s.d} of ${s.n} completed</b>${bar(s.pc)}<span class="mute" style="margin-top:6px">${s.p} in progress · ${s.r} remaining</span>${p.type==='imported'?`<span class="mute ${p.err?'err':''}">${p.err?esc(p.err):'Synced '+ago(p.synced)}</span>`:'<span class="mute">Custom playlist</span>'}</div>${s.n?`<button class="btn p w" style="margin:0 0 12px" data-act="play" data-p="${id}" data-v="${l?.vid||items(id)[0].vid}">${l?'Resume':'Start watching'}</button>`:''}<input class="in" id="q" type="search" placeholder="Search this playlist"><div id="vl">${listV(id,'')}</div>`},
watch(id,v){const x=I.find(i=>i.k===id+'|'+v);if(!x)return empty('Video not found','');const a=items(id),n=a.findIndex(i=>i.vid===v);
return`<div class="player-slot"></div><div class="player-info"><div class="watch-heading"><button class="ico" data-act="back" aria-label="Back to playlist">←</button><div class="grow"><b class="t2">${esc(x.title)}</b><span class="mute">${esc(P.find(p=>p.id===id)?.title)} · ${n+1}/${a.length}</span></div></div><div class="seg">${['todo','progress','done'].map(s=>`<button class="${x.status===s?'on':''}" data-act="mark" data-s="${s}" data-p="${id}" data-v="${v}">${SL[s]}</button>`).join('')}</div><div class="watch-nav"><button class="btn grow" data-act="nav" data-d="-1" ${n<1?'disabled':''}>Previous</button><button class="btn p grow" data-act="nav" data-d="1" ${n>=a.length-1?'disabled':''}>Next</button></div><div id="wn"></div></div>`},
progress(){const ip=I.filter(i=>i.status==='progress').sort((a,b)=>b.updated-a.updated),dn=I.filter(i=>i.status==='done').sort((a,b)=>b.updated-a.updated).slice(0,8),s=st();
return`<header><h1>Progress</h1></header><div class="card stats"><div class="grow"><b>${s.d}</b><span>Completed</span></div><div class="grow"><b>${s.p}</b><span>In progress</span></div><div class="grow"><b>${s.r}</b><span>Remaining</span></div></div>`+(ip.length?`<h2>In progress</h2>${ip.map(vrow).join('')}`:'')+(dn.length?`<h2>Recently completed</h2>${dn.map(vrow).join('')}`:'')+(P.length?`<h2>By playlist</h2>${P.map(pcard).join('')}`:empty('No progress yet','Watch a video and it will show up here.'))},
settings(){const t=localStorage.theme||'system';return`<header><h1>Settings</h1></header><h2>Theme</h2><div class="seg">${['system','light','dark'].map(x=>`<button class="${t===x?'on':''}" data-act="theme" data-t="${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div><h2>YouTube API key</h2><input class="in" id="key" type="password" placeholder="Paste your Data API v3 key" value="${esc(pref.apiKey)}"><button class="btn p w" style="margin:0" data-act="savekey">Save key</button><span class="mute" style="margin-top:8px">Stored only on this device. Works for public and unlisted playlists.</span><h2>Sync</h2><div class="seg"><button class="${pref.auto?'on':''}" data-act="auto" data-t="1">Auto sync on</button><button class="${pref.auto?'':'on'}" data-act="auto" data-t="0">Off</button></div><button class="btn w" style="margin:0" data-act="syncall">Sync all now</button><h2>Data</h2><button class="btn w" style="margin:0 0 8px" data-act="export">Export backup</button><button class="btn w" style="margin:0 0 8px" data-act="pick">Restore from backup</button><input id="file" type="file" accept="application/json" hidden><button class="btn d w" style="margin:0" data-act="wipeask">Delete all data</button>`}};
function render(){const[,a,b,c]=location.hash.split('/'),r=a||'home',w=r==='watch';if(PW.parentElement!==document.body)document.body.append(PW);NAV.classList.toggle('off',r==='pl'||w);V.classList.toggle('watch',w);
NAV.querySelectorAll('button').forEach(b=>{if(navResizeObserver)navResizeObserver.unobserve(b);b.remove()});
NAV.insertAdjacentHTML('beforeend',[['home','⌂','Home'],['playlists','☰','Playlists'],['progress','✓','Progress'],['settings','⚙','Settings']].map(([k,i,t])=>`<button class="${k===r||(r==='pl'&&k==='playlists')?'on':''}" data-act="go" data-to="#/${k}"><b>${i}</b>${t}</button>`).join(''));
positionNavPill();
if(!w&&player?.pauseVideo)try{player.pauseVideo()}catch(e){}
V.innerHTML=loading?sk():r==='pl'?scr.detail(b):w?scr.watch(b,c):(scr[r]||scr.home)();
const slot=V.querySelector('.player-slot');if(slot)slot.append(PW);
if(w&&!loading)startPlayer(b,c);if(!document.activeElement?.matches('input'))scrollTo(0,0)}
async function startPlayer(p,v){cur={pid:p,vid:v};M.last={key:'last',pid:p,vid:v};M['last:'+p]={key:'last:'+p,vid:v};D.put('meta',M.last);D.put('meta',M['last:'+p]);
const x=I.find(i=>i.k===p+'|'+v);if(x){x.updated=Date.now();D.put('items',x)}
if(loaded===v)return;loaded=v;
try{await(ready||(ready=new Promise((ok,no)=>{window.onYouTubeIframeAPIReady=ok;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=no;document.head.append(s)})))}catch(e){ready=null;loaded=null;$('#wn').innerHTML='<p class="empty err">Playback needs an internet connection.</p>';return}
if(player?.loadVideoById)return player.loadVideoById(v);
player=new YT.Player('yt',{videoId:v,playerVars:{playsinline:1,rel:0},events:{onStateChange:e=>{if(!cur)return;const x=I.find(i=>i.k===cur.pid+'|'+cur.vid);if(e.data===1&&x?.status==='todo')mark(cur.pid,cur.vid,'progress');if(e.data===0){mark(cur.pid,cur.vid,'done');step(1)}}}})}
async function mark(p,v,s){const x=I.find(i=>i.k===p+'|'+v);if(!x)return;x.status=s;x.updated=Date.now();await D.put('items',x);render()}
const step=d=>{const a=items(cur.pid),n=a.findIndex(i=>i.vid===cur.vid)+d;if(a[n])location.hash=`#/watch/${cur.pid}/${a[n].vid}`};
async function syncAll(){if(!pref.apiKey||!navigator.onLine)return;for(const p of P.filter(p=>p.type==='imported'))await Y.sync(p,pref.apiKey);await load();if(!L.firstChild&&!/watch/.test(location.hash)&&!document.activeElement?.matches('input'))render()}
const sv=()=>D.put('meta',{key:'prefs',apiKey:pref.apiKey,auto:pref.auto});
const A={go:(p,v,b)=>location.hash=b.dataset.to,back:()=>history.back(),close,
open:p=>location.hash='#/pl/'+p,play:(p,v)=>location.hash=`#/watch/${p}/${v}`,nav:(p,v,b)=>step(+b.dataset.d),
mark:(p,v,b)=>mark(p,v,b.dataset.s),
add:()=>sheet(`<h3>Add a playlist</h3><input class="in" id="iu" placeholder="YouTube playlist URL"><button class="btn p w" style="margin:0 0 16px" data-act="doimp">Import from YouTube</button><input class="in" id="cn" placeholder="Custom playlist name"><button class="btn w" style="margin:0" data-act="docreate">Create custom playlist</button>`),
async doimp(){const id=Y.pid($('#iu').value),k=pref.apiKey;if(!id)return toast('That is not a playlist link');if(!k)return toast('Add your API key in Settings first');if(P.some(p=>p.src===id))return toast('Playlist already imported');toast('Importing…');
try{const r=await Y.fetchPlaylist(id,k),p={id:'y_'+id,src:id,type:'imported',title:r.title,created:Date.now(),synced:Date.now()};await D.put('playlists',p);await D.putMany('items',r.vids.map((v,n)=>Y.mk(p.id,v,n)));await load();close();location.hash='#/pl/'+p.id}catch(e){toast(e.message)}},
async docreate(){const n=$('#cn').value.trim();if(!n)return toast('Enter a name');const p={id:'c_'+Date.now(),type:'custom',title:n,created:Date.now()};await D.put('playlists',p);await load();close();location.hash='#/pl/'+p.id},
vmenu:(p,v)=>{const c=P.find(x=>x.id===p)?.type==='custom';sheet(`<h3>Video</h3>${['progress','done','todo'].map(s=>`<button class="btn" data-act="mk2" data-s="${s}" data-p="${p}" data-v="${v}">${{progress:'Mark in progress',done:'Mark completed',todo:'Reset status'}[s]}</button>`).join('')}${c?`<button class="btn d" data-act="rmvid" data-p="${p}" data-v="${v}">Remove from playlist</button>`:''}`)},
mk2:async(p,v,b)=>{close();await mark(p,v,b.dataset.s)},
async rmvid(p,v){await D.del('items',p+'|'+v);await load();close();render()},
plmenu:p=>{const x=P.find(i=>i.id===p);sheet(`<h3>${esc(x.title)}</h3>${x.type==='imported'?`<button class="btn" data-act="sync1" data-p="${p}">Sync now</button>`:`<button class="btn" data-act="addvid" data-p="${p}">Add video by link</button>`}<button class="btn" data-act="rename" data-p="${p}">Rename</button><button class="btn d" data-act="delask" data-p="${p}">Delete playlist</button>`)},
async sync1(p){close();if(!pref.apiKey)return toast('Add your API key in Settings');toast('Syncing…');await Y.sync(P.find(x=>x.id===p),pref.apiKey);await load();render();toast(P.find(x=>x.id===p).err||'Sync complete')},
addvid:p=>sheet(`<h3>Add video</h3><input class="in" id="vu" placeholder="YouTube video link"><button class="btn p w" style="margin:0" data-act="doaddvid" data-p="${p}">Add video</button>`),
async doaddvid(p){const id=Y.vid($('#vu').value);if(!id)return toast('That is not a video link');if(I.some(i=>i.k===p+'|'+id))return toast('Video already in playlist');try{const v=await Y.fetchVideo(id,pref.apiKey);await D.put('items',Y.mk(p,v,items(p).length));await load();close();render()}catch(e){toast(e.message)}},
rename:p=>sheet(`<h3>Rename</h3><input class="in" id="rn" value="${esc(P.find(x=>x.id===p).title)}"><button class="btn p w" style="margin:0" data-act="dorename" data-p="${p}">Save</button>`),
async dorename(p){const n=$('#rn').value.trim(),x=P.find(i=>i.id===p);if(!n)return;x.title=n;await D.put('playlists',x);close();render()},
delask:p=>ask('Delete this playlist and its progress?','dodel',p),
async dodel(p){await D.delPlaylist(p);await load();close();location.hash='#/playlists'},
theme:(p,v,b)=>{localStorage.theme=b.dataset.t;document.documentElement.dataset.theme=b.dataset.t;render()},
async savekey(){pref.apiKey=$('#key').value.trim();await sv();toast('API key saved')},
async auto(p,v,b){pref.auto=b.dataset.t==='1';await sv();render()},
async syncall(){toast('Syncing…');await syncAll();toast('Sync finished')},
async export(){const d={v:1,playlists:P,items:I,archive:await D.all('archive'),meta:(await D.all('meta')).filter(m=>m.key!=='prefs')},a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='youtube-playlists-backup.json';a.click()},
pick:()=>$('#file').click(),
wipeask:()=>ask('Delete all playlists and progress?','dowipe'),
async dowipe(){await D.replaceAll({meta:M.prefs?[M.prefs]:[]});await load();close();location.hash='#/home';render()},
async dorestore(){await D.replaceAll({...bk,meta:[...(bk.meta||[]),...(M.prefs?[M.prefs]:[])]});await load();close();location.hash='#/home';render();toast('Backup restored')}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled&&A[b.dataset.act])A[b.dataset.act](b.dataset.p,b.dataset.v,b)});
document.addEventListener('input',e=>{if(e.target.id!=='q')return;const[,a,b]=location.hash.split('/');if(a==='pl')$('#vl').innerHTML=listV(b,e.target.value);else $('#pl').innerHTML=listPL(e.target.value)});
document.addEventListener('change',async e=>{if(e.target.id!=='file')return;try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.playlists)||!Array.isArray(d.items)||d.items.some(i=>!i.k||!i.pid||!i.vid)||d.playlists.some(p=>!p.id||!p.title))throw 0;bk=d;ask(`Replace current data with ${d.playlists.length} playlists from this backup?`,'dorestore')}catch(x){toast('Invalid backup file')}e.target.value=''});
addEventListener('hashchange',()=>{close();render()});
addEventListener('visibilitychange',()=>{if(!document.hidden&&pref.auto)syncAll()});
(async()=>{render();await D.open();await load();loading=false;render();if(pref.auto){syncAll();setInterval(()=>pref.auto&&!document.hidden&&syncAll(),9e5)}
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{})})();
