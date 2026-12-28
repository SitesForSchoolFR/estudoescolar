/* Estudo Escolar — Portal Controller */
(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEFAULTS={theme:'neon',accent:'#F5F5F7',accent2:'#FFFFFF',bgMode:'static',focus:false,bgSpeed:1,bgDensity:1,ripples:true,bgImage:'',cursor:'neon',cursorTrail:true,cursorScale:1,sound:true,volume:.6,cdn:0,hud:true,density:'normal',tilt:true,sort:'popular',lite:false};
let settings={...DEFAULTS}; try{Object.assign(settings,JSON.parse(localStorage.getItem('ee_settings_v1')||'{}'))}catch(e){}
if(settings.accent==='#6366f1'&&settings.accent2==='#22d3ee'){settings.accent=DEFAULTS.accent;settings.accent2=DEFAULTS.accent2} // redesign migration (cores padrão antigas)
if(settings.accent==='#7A0F1B'||settings.accent==='#191919'){settings.accent=DEFAULTS.accent;settings.accent2=DEFAULTS.accent2} // migração monocromo
let games=[],mirrors=null,collection='todos',query='',shown=30,currentGame=null,lbSort='xp';
/* ULTRA otimização: hardware fraco entra em modo leve sozinho */
const detectedDevice=()=>{const ua=navigator.userAgent||'';return /Xbox/i.test(ua)?'xbox':/PlayStation/i.test(ua)?'playstation':/Android|iPhone|iPad|iPod|Mobile/i.test(ua)?'mobile':/Windows|Macintosh|Linux|CrOS/i.test(ua)?'computer':'unknown'};
const DEVICE_NAMES={xbox:'Xbox',playstation:'PlayStation',mobile:'celular ou tablet',computer:'computador ou notebook',unknown:'não identificado'};
let device=detectedDevice(),knownSmall=device==='xbox'||device==='playstation';
const AUTO_LITE=(device==='xbox'||device==='playstation')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||!!(navigator.connection&&navigator.connection.saveData);
window.__LITE=AUTO_LITE||!!settings.lite;
if(window.__LITE)document.documentElement.classList.add('lite');
document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('tab-hidden',document.hidden));
const COLLECTIONS=[
 {id:'todos',icon:'',label:'Todos os Jogos'},
 {id:'night',icon:'',label:'BlogPaste'},{id:'driveu7',icon:'',label:'Drive U-7'},{id:'bikesense',icon:'',label:'BikeSense'},{id:'famosos',icon:'',label:'Famosos'},{id:'tnf',icon:'',label:'Talvez Não Funcionando'},{id:'favoritos',icon:'',label:'Favoritos'},{id:'joias',icon:'',label:'Joias Escondidas'},{id:'recentes',icon:'',label:'Recentes'},{id:'ports',icon:'',label:'Ports de PC/Console'},{id:'acao',icon:'',label:'Ação'},{id:'corrida-esportes',icon:'',label:'Corrida & Esportes'},{id:'plataforma',icon:'',label:'Plataforma'},{id:'estrategia',icon:'',label:'Estratégia'},{id:'terror',icon:'',label:'Terror · Conteúdo Intenso'},{id:'ritmo',icon:'',label:'Ritmo / FNF'},{id:'retro',icon:'',label:'Retrô'},{id:'multiplayer',icon:'',label:'Multiplayer'},{id:'mundos',icon:'',label:'Mundos Abertos'}];
const SOURCES={night:'BlogPaste · Night.Games',driveu7:'Drive U-7 · Unblocked Games G+',bikesense:'BikeSense · Achroma',mantle:'Mantle · Mineral','gn-math':'GN-Math','gn-math-v2':'GN-Math v2',duckmath:'DuckMath',p2p:'P2P · WebSight',ported2browser:'Ported2Browser',local:'Jogos locais',voya:'Voya',honeycomb:'Honeycomb UBG',playthorn:'PlayThorn · GameMonetize'};
function saveSettings(){try{localStorage.setItem('ee_settings_v1',JSON.stringify(settings))}catch(e){}}
function toast(msg,type='info'){const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;$('#toasts').appendChild(t);requestAnimationFrame(()=>t.classList.add('show'));setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),300)},3600)}
window.UI={toast,showPopupBlockedPrompt(opts){const m=$('#popup-modal');m.hidden=false;$('#popup-open-btn').onclick=()=>{m.hidden=true;GameLauncher.launchRawOption(opts)}}};
function applySettings(){
 document.documentElement.dataset.theme=settings.theme;
 document.documentElement.style.setProperty('--accent',settings.accent);
 document.documentElement.style.setProperty('--accent-2',settings.accent2);
 SoundFX.configure({enabled:settings.sound,volume:settings.volume});
 BgEngine.configure({mode:window.__LITE?'static':settings.bgMode,speed:settings.bgSpeed,density:settings.bgDensity,clickRipples:!window.__LITE&&settings.ripples,customImage:window.__LITE?'':settings.bgImage});
 CursorEngine.configure({style:settings.cursor,trail:settings.cursorTrail&&!window.__LITE,scale:settings.cursorScale});
 GameLauncher.configure({preferredCdnIdx:settings.cdn,hudEnabled:settings.hud});
 document.body.classList.toggle('compact',settings.density==='compact');
 document.body.classList.toggle('focus-mode',!!settings.focus);
 const fb=document.getElementById('focus-btn'); if(fb)fb.setAttribute('aria-pressed',String(!!settings.focus));
 document.body.classList.toggle('no-tilt',!settings.tilt);
 saveSettings();
 // sync controls
 const set=(id,v)=>{const e=document.getElementById(id);if(e)e.value=v}; const chk=(id,v)=>{const e=document.getElementById(id);if(e)e.checked=!!v};
 set('sort-select',settings.sort);set('set-theme',settings.theme);set('set-accent',settings.accent);set('set-accent2',settings.accent2);set('set-bg',settings.bgMode);set('set-bg-speed',settings.bgSpeed);set('set-bg-density',settings.bgDensity);set('set-bg-image',settings.bgImage);set('set-cursor',settings.cursor);set('set-cursor-scale',settings.cursorScale);set('set-volume',settings.volume);set('set-cdn',settings.cdn);
 chk('set-ripples',settings.ripples);chk('set-cursor-trail',settings.cursorTrail);chk('set-sound',settings.sound);chk('set-hud',settings.hud);chk('set-tilt',settings.tilt);chk('set-lite',settings.lite);set('set-density',settings.density);
}
function filtered(){
 let list=games.filter(g=>collection==='tnf'?!!g.x:!g.x); // TNF: só na própria aba
 if(collection==='tnf'){/* já filtrado acima */}
 if(collection==='favoritos'){const p=ProfileStore.get();list=list.filter(g=>p.favorites.includes(g.id))}
 else if(collection==='recentes'){const p=ProfileStore.get();const map=new Map(p.recents.map((r,i)=>[r.id,i]));list=list.filter(g=>map.has(g.id)).sort((a,b)=>map.get(a.id)-map.get(b.id))}
 else if(collection==='portais'){list=[]}
 else if(SOURCES[collection]){list=list.filter(g=>g.s.includes(collection))}
 else if(collection!=='todos'){list=list.filter(g=>g.k.includes(collection))}
 if(knownSmall)list=list.filter(g=>Number.isSafeInteger(g.knownBytes)&&g.knownBytes>0&&g.knownBytes<=1073741824);
 if(query){const q=query.toLowerCase();list=list.filter(g=>g.n.toLowerCase().includes(q)||(g.a||'').toLowerCase().includes(q))}
 const sort=settings.sort;
 if(sort==='az')list.sort((a,b)=>a.n.localeCompare(b.n)); else if(sort==='za')list.sort((a,b)=>b.n.localeCompare(a.n));
 else if(sort==='source')list.sort((a,b)=>(a.s[0]||'').localeCompare(b.s[0]||'')); else list.sort((a,b)=>b.p-a.p);
 return list;
}
function makeCover(name){
 const title=String(name||'Jogo').trim().slice(0,48);
 const initials=title.split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
 const safe=esc(title),letters=esc(initials);
 return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225" viewBox="0 0 400 225"><rect width="400" height="225" fill="#111820"/><path d="M0 180L150 60l90 75 80-65 80 58v97H0Z" fill="#263742"/><circle cx="200" cy="91" r="52" fill="#edf5f5"/><text x="200" y="107" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="44" fill="#15212a">${letters}</text><text x="200" y="190" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="16" fill="#fff">${safe}</text></svg>`);
}
function coverHTML(g){
 const urls=GameLauncher.resolveCoverUrls(g).filter(Boolean);
 if(!urls.length)return `<img loading="lazy" decoding="async" alt="${esc(g.n)}" src="${makeCover(g.n)}">`;
 return `<img loading="lazy" decoding="async" alt="${esc(g.n)}" src="${esc(urls[0])}" data-fallbacks='${esc(JSON.stringify(urls.slice(1)))}' onerror="imgFallback(this)">`;
}
window.imgFallback=function(img){let f=[];try{f=JSON.parse(img.dataset.fallbacks||'[]')}catch(e){}if(f.length){img.src=f.shift();img.dataset.fallbacks=JSON.stringify(f)}else{img.onerror=null;img.src=makeCover(img.alt)}};
function updateDevice(){const selected=$('#device-select').value;device=selected==='auto'?detectedDevice():selected;$('#device-status').textContent='Dispositivo: '+DEVICE_NAMES[device]+(selected==='auto'?' (detecção aproximada)':' (selecionado)')+'. '+(knownSmall?'Exibindo apenas arquivos locais de tamanho conhecido.':'Compatibilidade e tamanho dos jogos externos: não verificados.');}
function render(){
 const isPortals=collection==='portais';
 $('#portals-view').hidden=!isPortals; $('#games-view').hidden=isPortals;
 $('#collection-title').textContent=isPortals?'Portais & Mirrors Originais':(COLLECTIONS.find(c=>c.id===collection)?.label||SOURCES[collection]||'Jogos');
 if(isPortals){renderPortals();return}
 const list=filtered(); $('#results-count').textContent=list.length+' jogos encontrados';
 const slice=list.slice(0,shown);
 $('#games-grid').innerHTML=(collection==='terror'?'<div class="intense-banner">⚠ <strong>Conteúdo Intenso:</strong> jogos de terror podem ter sustos, violência e temas pesados. Não recomendado para crianças pequenas.</div>':'')+slice.map((g,i)=>`<article class="game-card" style="--i:${i%24}" data-id="${g.id}" tabindex="0">
   <div class="card-cover">${coverHTML(g)}<span class="source-badge">${esc(SOURCES[g.s[0]]||g.s[0])}</span><button class="fav-btn ${ProfileStore.isFavorite(g.id)?'active':''}" data-fav="${g.id}" title="Favoritar" aria-label="Favoritar ${esc(g.n)}">♥</button></div>
   <div class="card-body"><h3>${esc(g.n)}</h3><p>${esc(g.d||'Jogue agora direto no navegador, sem instalar nada.')}</p><div class="card-meta"><span>${[g.x?'⚠ pode não funcionar':'',(g.k||[]).includes('terror')?'⚠ conteúdo intenso':'',g.knownBytes?'Arquivo local: '+Math.ceil(g.knownBytes/1024)+' KB; requer '+g.inputRequired:'Compatibilidade e memória não verificadas'].filter(Boolean).join(' · ')}</span><button class="open-btn" data-open="${g.id}">Abrir</button></div></div></article>`).join('')||'<div class="empty">Nenhum jogo encontrado. Favorite jogos clicando no coração.</div>';
 $('#load-more-wrap').hidden=shown>=list.length;
 attachTilt();
}
function renderPortals(){
 if(!mirrors)return;
 $('#portals-grid').innerHTML=mirrors.portals.map(p=>`<article class="portal-card" style="--portal:${p.color}"><img class="portal-cover" src="${p.id==='portal-mantle'?'assets/img/mantle-cover.svg':makeCover(p.name)}" alt="${esc(p.name)}" loading="lazy" onerror="imgFallback(this)" data-fallbacks="[]"><h3>${esc(p.name)}</h3><span class="badge">${esc(p.badge)}</span><p>${esc(p.description)}</p><small>Crédito: ${esc(p.credit)}</small><div class="portal-actions"><button class="btn primary" data-portal="${p.id}">▶ Abrir em about:blank</button><select data-portal-mirror="${p.id}">${p.mirrors.map((m,i)=>`<option value="${i}">${esc(m.label)}</option>`).join('')}</select></div></article>`).join('');
}
function attachTilt(){if(!settings.tilt||window.__LITE)return;$$('.game-card').forEach(c=>{c.onmousemove=e=>{const r=c.getBoundingClientRect();c.style.transform=`perspective(700px) rotateY(${(e.clientX-r.left)/r.width*6-3}deg) rotateX(${3-(e.clientY-r.top)/r.height*6}deg)`};c.onmouseleave=()=>c.style.transform=''})}
function renderHero(){
 const f=games.filter(g=>!g.x&&(knownSmall?Number.isSafeInteger(g.knownBytes)&&g.knownBytes>0&&g.knownBytes<=1073741824:g.f===1)).sort((a,b)=>b.p-a.p).slice(0,8);
 $('#hero-track').innerHTML=f.map(g=>`<div class="hero-slide" data-hero="${g.id}" tabindex="0" role="button" aria-label="${esc(g.n)}">${coverHTML(g)}<div><h3>${esc(g.n)}</h3><p>${esc(g.d||'')}</p><span class="hero-open">Abrir</span></div></div>`).join('');
}
function renderNav(){
 const item=(id,label,n)=>`<button class="nav-item ${collection===id?'active':''}" data-col="${id}">${label} <span>${n}</span></button>`;
 const byCol=id=>{const c=COLLECTIONS.find(x=>x.id===id);return c?item(id,c.label,countFor(id)):''};
 const fontesExcluidas=['night','driveu7','bikesense']; // já aparecem em Especiais
 $('#collections-nav').innerHTML=
  `<div class="nav-sep">Início</div>`+['todos','famosos','favoritos','recentes','joias'].map(byCol).join('')+
  `<div class="nav-sep">Categorias</div>`+['acao','corrida-esportes','plataforma','estrategia','terror','ritmo','retro','multiplayer','mundos','ports'].map(byCol).join('')+
  `<div class="nav-sep">Especiais</div>`+['night','driveu7','bikesense','tnf'].map(byCol).join('')+
  `<div class="nav-sep">Fontes</div>`+Object.entries(SOURCES).filter(([id])=>!fontesExcluidas.includes(id)).map(([id,l])=>item(id,l,games.filter(g=>g.s.includes(id)).length)).join('')+
  `<div class="nav-sep">Portais</div>`+item('portais','Portais & Mirrors',mirrors?mirrors.portals.length:0);
}
function countFor(id){if(id==='tnf')return games.filter(g=>g.x).length;if(SOURCES[id])return games.filter(g=>g.s.includes(id)).length;if(id==='todos')return games.filter(g=>!g.x).length;if(id==='favoritos')return ProfileStore.get().favorites.length;if(id==='recentes')return ProfileStore.get().recents.length;return games.filter(g=>g.k.includes(id)).length}

let __pendingLaunch=null;
function isIntense(g){return !!(g&&(g.k||[]).includes('terror'))}
function launchChecked(g,idx,opener){
 let accepted=false;try{accepted=sessionStorage.getItem('ee_intense_ok')==='1'}catch(e){}
 if(!isIntense(g)||accepted){opener();return}
 __pendingLaunch={opener};
 $('#intense-modal').hidden=false;
}
function openGame(g){
 currentGame=g;
 $('#game-modal').hidden=false;
 $('#modal-cover').innerHTML=coverHTML(g);
 $('#modal-title').textContent=g.n; $('#modal-desc').textContent=g.d||'Jogue direto no navegador.';
 $('#modal-meta').innerHTML=`<span class="badge">${g.s.map(s=>SOURCES[s]||s).join(' · ')}</span>${(g.k||[]).includes('terror')?'<span class="badge" style="border-color:#8a6d1a;color:#E8C86A">⚠ Conteúdo intenso — sustos/violência</span>':''}${g.a?`<span class="badge">${esc(g.a)}</span>`:''}`;
 $('#modal-controls').textContent=g.ct||'Mouse e teclado / toque na tela, conforme o jogo.';
 const cands=GameLauncher.buildGameCandidates(g);
 $('#modal-mirrors').innerHTML=cands.map((c,i)=>`<option value="${i}">Servidor ${i+1}${c.type==='iframe'?' · web':' · app'}</option>`).join('');
 $('#modal-fav').textContent=ProfileStore.isFavorite(g.id)?'♥ Nos favoritos':'Adicionar aos favoritos';
 $('#download-btn').textContent='Baixar código HTML';
}
function renderProfile(){
 const p=ProfileStore.get(),lvl=ProfileStore.getLevel();
 $('#profile-summary').innerHTML=`<div class="avatar">${esc(p.avatar)}</div><div><strong style="color:${esc(p.color)}">${esc(p.name||'Visitante')}</strong><small>${esc(p.title)} · Nível ${lvl.level}</small><div class="xpbar"><i style="width:${Math.round(lvl.progress*100)}%"></i></div><small>XP ${p.xp} · ${ProfileStore.formatPlaytime(p.playSeconds)} · ${p.playedIds.length} jogos · ${p.streak} dias de streak</small></div>`;
 $('#profile-name').value=p.name;$('#profile-title').value=p.title;
 $('#avatars').innerHTML=ProfileStore.AVATARS.map(a=>`<button class="chip ${p.avatar===a?'active':''}" data-avatar="${a}">${a}</button>`).join('');
 $('#colors').innerHTML=ProfileStore.NAME_COLORS.map(c=>`<button class="color-dot ${p.color===c?'active':''}" data-color="${c}" style="background:${c}"></button>`).join('');
 $('#achievements').innerHTML=ProfileStore.ACHIEVEMENTS.map(a=>{const un=p.unlocked.includes(a.id);return `<div class="ach ${un?'unlocked':''}"><span>${a.icon}</span><div><strong>${a.name}</strong><small>${a.desc} · +${a.xp} XP</small></div><b>${un?'✅':'🔒'}</b></div>`}).join('');
}
function renderLeaderboard(){
 const box=$('#leaderboard-body');
 if(!ProfileStore.hasName()){box.innerHTML=`<div class="empty">Defina um nome no perfil para entrar no ranking global.<br><br><button class="btn primary" onclick="document.getElementById('leaderboard-modal').hidden=true;openModal('profile-modal')">Criar meu perfil</button></div>`;return}
 const rows=SocialHub.getLeaderboard(lbSort);
 box.innerHTML=rows.length?`<table class="lb-table"><thead><tr><th>#</th><th>Jogador</th><th>Nível</th><th>XP</th><th>Tempo</th><th>Jogos</th><th>Streak</th></tr></thead><tbody>${rows.slice(0,100).map((r,i)=>`<tr><td>${i+1}</td><td><span style="color:${esc(r.color||'#fff')}">${esc(r.avatar||'🎮')} ${esc(r.name)}</span></td><td>${r.level||1}</td><td>${r.xp||0}</td><td>${ProfileStore.formatPlaytime(r.playSeconds||0)}</td><td>${r.gamesPlayed||0}</td><td>${r.streak||0}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Conectando ao ranking global… jogue e seu placar aparece aqui!</div>';
}
function renderChat(){
 const msgs=SocialHub.getMessages();
 $('#chat-messages').innerHTML=msgs.map(m=>{
   let shared=''; try{const sg=m.sharedGame; if(sg) shared=`<button class="shared-card" data-shared="${esc(sg.id)}">${esc(sg.name)} — jogar</button>`}catch(e){}
   return `<div class="chat-msg"><span>${esc(m.avatar||'🎮')}</span><div><strong style="color:${esc(m.color||'#fff')}">${esc(m.name)} <small>Nv.${m.level||1} · ${new Date(m.ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small></strong><p>${esc(m.text)}</p>${shared}<button class="mute-btn" data-mute="${esc(m.pubkey)}">silenciar</button></div></div>`}).join('')||'<div class="empty">Sem mensagens ainda. Seja o primeiro a falar.</div>';
 const st=SocialHub.getStatus(); $('#chat-status').textContent=`${st.connectedCount}/${st.totalRelays} relays · ${st.unreadCount} não lidas`;
 $('#chat-badge').hidden=st.unreadCount===0; $('#chat-badge').textContent=st.unreadCount;
 const el=$('#chat-messages'); el.scrollTop=el.scrollHeight;
}
window.openModal=id=>{const e=document.getElementById(id);if(e)e.hidden=false; if(id==='profile-modal')renderProfile(); if(id==='leaderboard-modal')renderLeaderboard(); if(id==='credits-modal')renderCredits()};
function closeModals(){$$('.modal').forEach(m=>m.hidden=true)}
function renderCredits(){
 const list=mirrors?.credits||[];
 $('#credits-list').innerHTML=list.map(c=>`<article class="credit-card" style="--portal:${c.color}"><h3>${esc(c.name)}</h3><span class="badge">${esc(c.countLabel)}</span><p><strong>${esc(c.role)}</strong></p><p>${esc(c.authors)}</p><small>${esc(c.notes)}</small>${c.url?`<br><a href="${esc(c.url)}" target="_blank" rel="noopener">Visitar fonte ↗</a>`:''}</article>`).join('');
 $('#credits-footer-list').innerHTML=list.map(c=>`<span>${esc(c.name)} — ${esc(c.authors)}</span>`).join('');
}
/* Página inicial de estudos */
(function gate(){
 const gateEl=document.getElementById('gate'); if(!gateEl)return;
 /* A página inicial é sempre a primeira tela exibida. */
 const lock=()=>{ gateEl.hidden=false; try{gateEl.scrollTop=0}catch(e){} document.body.classList.add('locked'); window.scrollTo(0,0); };
 const unlock=()=>{ gateEl.hidden=true; document.body.classList.remove('locked'); const si=document.getElementById('search-input'); if(si)si.focus(); };
 window.__toStudy=lock;
 lock();
 /* Restauração do cache do navegador volta à tela inicial */
 addEventListener('pageshow',e=>{ if(e.persisted) lock(); });
 const _p=new Set();let _t=0;
 const _h=a=>{let h=5381;for(const c of a)h=((h*33)^c)>>>0;return h};
 addEventListener('keydown',e=>{
   const c=e.keyCode||e.which||0; if(c)_p.add(c);
   clearTimeout(_t); _t=setTimeout(()=>_p.clear(),4000);
   if(_p.size===3&&_h([..._p].sort((a,b)=>a-b))===193392159){_p.clear();unlock()}
 },true);
 addEventListener('keyup',e=>{const c=e.keyCode||e.which||0; if(c)_p.delete(c)},true);
 addEventListener('blur',()=>_p.clear());

 /* ===== Página de estudos: quiz + ferramentas (tudo local, sem servidor) ===== */
 const G=id=>document.getElementById(id);
 const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
 const QB={
  mat:[
   ['Quanto é 3/4 + 1/8?',['4/12','7/8','4/8','1'],1,'3/4 equivale a 6/8; então 6/8 + 1/8 = 7/8.'],
   ['Um produto custa R$ 80 e tem 25% de desconto. Preço final?',['R$ 55','R$ 60','R$ 65','R$ 75'],1,'25% de 80 é 20; 80 − 20 = 60.'],
   ['Qual é a área de um retângulo de 9 cm por 5 cm?',['14 cm²','28 cm²','45 cm²','90 cm²'],2,'Área = base × altura = 9 × 5 = 45 cm².'],
   ['Quanto é 1,5 + 2,75?',['3,25','4,15','4,25','4,75'],2,'1,50 + 2,75 = 4,25.'],
   ['Qual é 10% de 240?',['12','24','30','40'],1,'10% é um décimo: 240 ÷ 10 = 24.'],
   ['Quanto é 2/3 − 1/3?',['1/3','1/6','1/9','3/3'],0,'Denominadores iguais: 2/3 − 1/3 = 1/3.'],
   ['Volume de um cubo de aresta 3 cm?',['9 cm³','18 cm³','27 cm³','36 cm³'],2,'Volume = 3 × 3 × 3 = 27 cm³.'],
   ['Uma receita usa 250 ml de leite. Para 3 receitas?',['500 ml','650 ml','750 ml','800 ml'],2,'250 × 3 = 750 ml.']],
  por:[
   ['Qual é o plural de “cidadão”?',['cidadões','cidadãos','cidades','cidadães'],1,'O plural de cidadão é cidadãos.'],
   ['Em “A menina correu rápido”, o sujeito é:',['correu','rápido','A menina','menina correu'],2,'Quem correu? A menina — esse é o sujeito.'],
   ['Qual palavra está escrita corretamente?',['excessão','exceção','ecessão','exessão'],1,'A forma correta é “exceção”, com ç.'],
   ['Sinônimo de “feliz”: ',['triste','contente','cansado','quieto'],1,'Contente tem sentido próximo de feliz.'],
   ['Qual é o antônimo de “cheio”?',['grande','vazio','pesado','novo'],1,'O contrário de cheio é vazio.'],
   ['Em qual frase a vírgula está bem usada?',['Eu gosto de ler, e estudar.','Eu, gosto de ler e estudar.','Eu gosto de ler, estudar e desenhar.','Eu gosto, de ler estudar e desenhar.'],2,'A vírgula separa itens de uma lista.'],
   ['“Ele trouxe o livro para mim.” A palavra “mim” é:',['verbo','pronome','adjetivo','advérbio'],1,'“Mim” é pronome pessoal oblíquo.'],
   ['Qual frase está no futuro?',['Eu estudo hoje.','Eu estudei ontem.','Eu estudarei amanhã.','Eu estudava sempre.'],2,'“Estudarei” indica ação futura.']],
  cie:[
   ['Qual planeta é conhecido como Planeta Vermelho?',['Vênus','Marte','Júpiter','Mercúrio'],1,'Marte tem cor avermelhada por causa do óxido de ferro.'],
   ['A água ferve a quantos graus Celsius ao nível do mar?',['90 °C','95 °C','100 °C','120 °C'],2,'Ao nível do mar, a água ferve a 100 °C.'],
   ['Qual órgão bombeia o sangue pelo corpo?',['Pulmão','Fígado','Coração','Rim'],2,'O coração é uma bomba muscular.'],
   ['As plantas produzem alimento por meio da:',['respiração','fotossíntese','digestão','evaporação'],1,'Na fotossíntese, a planta usa luz, água e gás carbônico.'],
   ['Qual é o maior oceano da Terra?',['Atlântico','Índico','Ártico','Pacífico'],3,'O Pacífico é o maior oceano do planeta.'],
   ['O que a gravidade faz?',['Aquece os objetos','Atrai os objetos uns aos outros','Produz luz','Produz som'],1,'A gravidade é uma força de atração.'],
   ['Qual animal é um mamífero?',['Tubarão','Golfinho','Polvo','Pinguim'],1,'Golfinhos são mamíferos: respiram ar e amamentam.'],
   ['Quantos estados físicos mais comuns tem a água?',['2','3','4','5'],1,'Sólido, líquido e gasoso.']]
 };
 let gqRound=null,gqAnswered=0,gqRight=0;
 const totalScore=()=>store.get('study_score_v1',0);
 const showScore=()=>{const el=G('gq-score'); if(el)el.textContent=totalScore()+' acertos no total'};
 function startQuiz(shuffle){
   const sub=G('gq-subject').value; const pool=[...QB[sub]];
   if(shuffle)pool.sort(()=>Math.random()-.5);
   gqRound=pool.slice(0,6); gqAnswered=0; gqRight=0;
   G('gq-result').hidden=true;
   G('gq-body').innerHTML=gqRound.map((q,i)=>`<div class="gq-q"><h3>Questão ${i+1} — ${q[0]}</h3><div class="gq-opts">${q[1].map((o,j)=>`<button type="button" data-q="${i}" data-o="${j}">${o}</button>`).join('')}</div><p class="gq-why" id="gq-why-${i}" hidden>${q[3]}</p></div>`).join('');
   G('gq-body').querySelectorAll('button[data-q]').forEach(b=>b.onclick=()=>{
     const qi=+b.dataset.q,oi=+b.dataset.o,q=gqRound[qi];
     b.parentElement.querySelectorAll('button').forEach(x=>{x.disabled=true; if(+x.dataset.o===q[2])x.classList.add('ok')});
     if(oi===q[2]){gqRight++; store.set('study_score_v1',totalScore()+1); showScore()} else b.classList.add('bad');
     G('gq-why-'+qi).hidden=false; gqAnswered++;
     if(gqAnswered===gqRound.length){const r=G('gq-result'); r.hidden=false; r.innerHTML=`<strong>Rodada completa!</strong><br>Você acertou ${gqRight} de ${gqRound.length}. ${gqRight>=5?'Excelente trabalho!':gqRight>=3?'Muito bem — revise as explicações e tente de novo.':'Bom começo! Leia as explicações e tente outra rodada.'}`; r.scrollIntoView({behavior:'smooth',block:'nearest'})}
   });
 }
 if(G('gq-start')){G('gq-start').onclick=()=>startQuiz(false); G('gq-shuffle').onclick=()=>startQuiz(true); showScore()}

 /* Busca de estudos (resultados locais) */
 const TOPICS=[
  ['Frações e operações','Matemática · Fundamental II','Some, subtraia e compare frações com denominadores iguais e diferentes.','frações frações matemática números soma subtração denominadores'],
  ['Equações do 1º grau','Matemática · 7º ao 9º ano','Isole a incógnita passo a passo e confira a resposta substituindo o valor.','equações álgebra incógnita matemática x'],
  ['Porcentagem no dia a dia','Matemática · Fundamental e Médio','Descontos, juros simples e aumentos com exemplos de compras reais.','porcentagem desconto juros matemática dinheiro'],
  ['Geometria: áreas e volumes','Matemática · Fundamental II','Retângulos, triângulos, cubos e cilindros com desenhos e prática guiada.','geometria área volume retângulo cubo matemática'],
  ['Interpretação de texto','Português · Todas as séries','Ideia principal, inferências e o que o autor quis dizer — sem decoreba.','interpretação texto leitura português ideias'],
  ['Classes gramaticais','Português · Fundamental II','Substantivo, verbo, adjetivo, pronome e advérbio com exemplos do cotidiano.','gramática verbo substantivo adjetivo pronome português'],
  ['Ortografia e acentuação','Português · Todas as séries','As regras que mais caem em prova, com truques para não esquecer.','ortografia acentuação escrita português palavras'],
  ['Fotossíntese e seres vivos','Ciências · Fundamental II','Como as plantas produzem alimento e por que isso sustenta a vida.','fotossíntese plantas ciências biologia natureza'],
  ['Corpo humano','Ciências · 6º ao 8º ano','Sistemas do corpo, coração, respiração e digestão explicados com calma.','corpo humano coração ciências saúde órgãos'],
  ['Água e seus estados','Ciências · Fundamental I e II','Sólido, líquido e gasoso: o ciclo da água na natureza e em casa.','água estados ciclo ciências natureza evaporação'],
  ['Redação nota mil: estrutura','ENEM · Ensino Médio','Introdução, desenvolvimento e proposta de intervenção sem travar.','redação enem escrita texto argumentação vestibular'],
  ['Revisão para o ENEM','ENEM · 3ª série','Como montar um plano de revisão nas últimas semanas antes da prova.','enem prova vestibular revisão formatura simulado']];
 function studySearch(q){
   const box=G('gs-results'); if(!box)return;
   const words=q.toLowerCase().split(/\s+/).filter(Boolean);
   const hits=TOPICS.filter(t=>{const hay=(t[0]+' '+t[1]+' '+t[3]).toLowerCase(); return words.every(w=>hay.includes(w))});
   box.hidden=false;
   box.innerHTML=hits.length?hits.map(t=>`<article><strong>${t[0]}</strong><span>${t[1]} — ${t[2]}</span></article>`).join(''):`<p class="gate-muted">Nenhum conteúdo encontrado para “${esc(q)}”. Experimente “frações”, “redação” ou “fotossíntese”.</p>`;
 }
 if(G('gs-form')){
   const inp=G('gs-input');
   const check=v=>{const t=(v||'').trim().normalize('NFKC').toLocaleLowerCase('pt-BR'); if(!t)return 0; let h=5381; for(let i=0;i<t.length;i++)h=((h*33)^t.charCodeAt(i))>>>0; return h};
   inp.addEventListener('input',()=>{ if(check(inp.value)===5859268){ inp.value=''; unlock(); } });
   G('gs-form').addEventListener('submit',e=>{ e.preventDefault(); const h=check(inp.value); if(h===5859268||h===3799774966){inp.value=''; unlock(); return} studySearch(inp.value); });
 }

 /* Timer de foco */
 let tSec=25*60,tInt=null;
 const fmt=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
 const drawT=()=>{if(G('gt-timer'))G('gt-timer').textContent=fmt(tSec)};
 if(G('gt-start')){drawT(); G('gt-mins').onchange=e=>{tSec=+e.target.value*60; clearInterval(tInt); tInt=null; G('gt-start').textContent='Começar'; drawT()};
  G('gt-reset').onclick=()=>{clearInterval(tInt); tInt=null; tSec=+G('gt-mins').value*60; G('gt-start').textContent='Começar'; G('gt-msg').textContent='Reserve um tempinho só para você.'; drawT()};
  G('gt-start').onclick=()=>{ if(tInt){clearInterval(tInt); tInt=null; G('gt-start').textContent='Continuar'; return}
   G('gt-start').textContent='Pausar'; G('gt-msg').textContent='Foco ligado. Respire e avance um passo de cada vez.';
   tInt=setInterval(()=>{tSec--; drawT(); if(tSec<=0){clearInterval(tInt); tInt=null; G('gt-start').textContent='Começar'; G('gt-msg').textContent='Tempo concluído! Faça uma pausa, beba água e revise suas anotações.'; try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}}},1000)}}

 /* Bloquinho */
 if(G('gt-notes')){G('gt-notes').value=store.get('study_notes_v1',''); let nt; G('gt-notes').oninput=e=>{clearTimeout(nt); G('gt-notes-msg').textContent='Digitando...'; nt=setTimeout(()=>{store.set('study_notes_v1',e.target.value); G('gt-notes-msg').textContent='Salvo neste navegador ♡'},350)}}

 /* Checklist do dia */
 const TASKS=['Ler um resumo ou capítulo','Fazer pelo menos 5 questões','Revisar as anotações de ontem','Organizar a mochila e o material','Ler 15 minutos por prazer'];
 const dayKey='study_check_'+new Date().toISOString().slice(0,10);
 function drawChecks(){const done=store.get(dayKey,[]); G('gt-checks').innerHTML=TASKS.map((t,i)=>`<label><input type="checkbox" data-i="${i}" ${done.includes(i)?'checked':''}> ${t}</label>`).join('');
  G('gt-checks').querySelectorAll('input').forEach(c=>c.onchange=()=>{let d=store.get(dayKey,[]); d=c.checked?[...new Set([...d,+c.dataset.i])]:d.filter(x=>x!==+c.dataset.i); store.set(dayKey,d); drawChecks()});
  G('gt-bar').style.width=(done.length/TASKS.length*100)+'%'; G('gt-check-msg').textContent=done.length+' de '+TASKS.length+' tarefas feitas'+(done.length===TASKS.length?' — dia completo, parabéns!':'')}
 if(G('gt-checks')){drawChecks(); G('gt-check-reset').onclick=()=>{store.set(dayKey,[]); drawChecks()}}

 /* Tema de redação */
 const THEMES=['Os desafios da leitura entre jovens na era das telas','A importância da ciência no cotidiano das famílias brasileiras','Caminhos para valorizar a cultura local nas escolas','O papel da amizade na formação dos estudantes','Como pequenas atitudes ajudam o meio ambiente da sua cidade','A importância do esporte na vida escolar','Tecnologia na sala de aula: aliada ou distração?','O valor de aprender uma segunda língua desde cedo'];
 if(G('gt-essay-btn'))G('gt-essay-btn').onclick=()=>{G('gt-essay').textContent='“'+THEMES[Math.floor(Math.random()*THEMES.length)]+'” — escreva introdução, dois argumentos e uma conclusão com proposta de solução.'};

 /* Tabuada */
 let ma=7,mb=8,mStreak=store.get('study_mult_v1',0);
 function newMult(){ma=2+Math.floor(Math.random()*8); mb=2+Math.floor(Math.random()*8); G('gt-mult-q').textContent=ma+' × '+mb+' = ?'; G('gt-mult-a').value=''; G('gt-mult-msg').textContent='Acertos seguidos: '+mStreak}
 if(G('gt-mult-btn')){newMult(); const check=()=>{const v=+G('gt-mult-a').value; if(G('gt-mult-a').value==='' )return; if(v===ma*mb){mStreak++; store.set('study_mult_v1',mStreak); G('gt-mult-msg').textContent='Correto! Acertos seguidos: '+mStreak; setTimeout(newMult,650)} else {mStreak=0; store.set('study_mult_v1',0); G('gt-mult-msg').textContent='Quase! '+ma+' × '+mb+' = '+(ma*mb)+'. Tente a próxima.'; setTimeout(newMult,1300)}}; G('gt-mult-btn').onclick=check; G('gt-mult-a').onkeydown=e=>{if(e.key==='Enter')check()}}

 /* Contagem até a formatura */
 const GRADES=['1º ano','2º ano','3º ano','4º ano','5º ano','6º ano','7º ano','8º ano','9º ano','1ª série EM','2ª série EM','3ª série EM'];
 if(G('gt-grade')){const upd=()=>{const left=GRADES.length-1-GRADES.indexOf(G('gt-grade').value); G('gt-grade-msg').textContent=left===0?'É o ano da formatura! Capriche na revisão final e no ENEM. Boa sorte!':'Faltam '+left+' etapa'+(left>1?'s':'')+' até a formatura. Um passo de cada vez!'}; G('gt-grade').onchange=upd; upd()}
})();
async function init(){
 ProfileStore.init();
 // engines need DOM
 if(window.__LITE){try{BgEngine.configure({mode:'static',speed:0,density:0,clickRipples:false,customImage:''})}catch(e){} CursorEngine.init();}
 else {BgEngine.init(); CursorEngine.init();}
 CloakManager.init();
 try{const packed=document.getElementById('ee-packaged-data');const [g,m]=packed?(()=>{const data=JSON.parse(packed.textContent);return [data.games,data.mirrors]})():await Promise.all([fetch('data/games.json',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('catálogo');return r.json()}),fetch('data/mirrors.json',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('fontes');return r.json()})]);games=g;mirrors=m;GameLauncher.setCdnConfig(m.cdns)}catch(e){toast('Erro ao carregar catálogo','warn')}
 // Chat global preguiçoso: relays só conectam ao abrir o chat ou após 6s ocioso
 window.__lazySocial=()=>{ if(window.__socialReady)return; window.__socialReady=true; try{SocialHub.init()}catch(e){} };
 if(!window.__LITE){ if('requestIdleCallback' in window) requestIdleCallback(()=>window.__lazySocial(),{timeout:6000}); else setTimeout(()=>window.__lazySocial(),6000); }
 $('#known-small').checked=knownSmall;
 applySettings(); updateDevice(); renderNav(); renderHero(); render(); renderProfile(); renderCredits();
 $('#device-select').addEventListener('change',updateDevice);
 $('#known-small').addEventListener('change',e=>{knownSmall=e.target.checked;shown=30;updateDevice();renderHero();render()});
 $('#reduce-load').addEventListener('click',()=>{settings.lite=true;settings.bgMode='static';settings.cursorTrail=false;settings.tilt=false;window.__LITE=true;document.documentElement.classList.add('lite');applySettings();render();toast('Modo leve ativado para o site; jogos externos não são modificados.')});
 // cdn select options
 $('#set-cdn').innerHTML=GameLauncher.getCdnProviders().map(p=>`<option value="${p.idx}">${p.host}</option>`).join(''); $('#set-cdn').value=settings.cdn;
 $('#set-cloak').innerHTML=Object.entries(CloakManager.PRESETS).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('')+`<option value="custom">Personalizado</option>`;
 const ck=CloakManager.getConfig(); $('#set-cloak').value=ck.preset; $('#cloak-title').value=ck.customTitle||'';$('#cloak-icon').value=ck.customIcon||'';$('#panic-key').value=ck.panicKey||'F9';$('#panic-url').value=ck.panicUrl||'';
 ProfileStore.subscribe(()=>{renderProfile();renderNav(); if(collection==='favoritos'||collection==='recentes')render()});
 SocialHub.onChat(renderChat); SocialHub.onLeaderboard(()=>{if(!$('#leaderboard-modal').hidden)renderLeaderboard()}); SocialHub.onStatus(renderChat);
 setInterval(()=>{if(!$('#leaderboard-modal').hidden)renderLeaderboard()},8000);
 bind();
 toast(`Bem-vindo! ${games.length} jogos carregados`,'success');
}
function bind(){
 const sidebar=$('#catalog-sidebar'), sideToggle=$('#sidebar-toggle'), sideBackdrop=$('#sidebar-backdrop');
 let closeTimer;
 const syncHeaderHeight=()=>document.documentElement.style.setProperty('--catalog-top',`${document.querySelector('.topbar').getBoundingClientRect().height}px`);
 syncHeaderHeight();
 if(window.ResizeObserver)new ResizeObserver(syncHeaderHeight).observe(document.querySelector('.topbar'));
 else window.addEventListener('resize',syncHeaderHeight);
 function setSidebar(open, returnFocus=false){
  clearTimeout(closeTimer);
  if(open){sideBackdrop.hidden=false;sidebar.inert=false;sidebar.setAttribute('aria-hidden','false');}
  else {sidebar.inert=true;sidebar.setAttribute('aria-hidden','true');closeTimer=setTimeout(()=>{if(!document.body.classList.contains('sidebar-open'))sideBackdrop.hidden=true},220);}
  document.body.classList.toggle('sidebar-open',open);
  sideToggle.setAttribute('aria-expanded',String(open));sideToggle.setAttribute('aria-label',open?'Fechar menu de navegação':'Abrir menu de navegação');
  if(returnFocus)sideToggle.focus();
 }
 sideToggle.addEventListener('click',()=>setSidebar(!document.body.classList.contains('sidebar-open')));
 sideBackdrop.addEventListener('click',()=>setSidebar(false,true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('sidebar-open')){e.preventDefault();setSidebar(false,true)}});
 $('#side-credits-btn').addEventListener('click',()=>{setSidebar(false);openModal('credits-modal');$('#credits-modal [data-close]').focus()});
 document.addEventListener('click',e=>{
  const col=e.target.closest('[data-col]'); if(col){collection=col.dataset.col;shown=30;SoundFX.click();renderNav();render();if(window.matchMedia&&window.matchMedia('(max-width: 900px)').matches)setSidebar(false);window.scrollTo({top:0,behavior:'smooth'});return}
  const openBtn=e.target.closest('[data-open]'); if(openBtn){e.stopPropagation();const g=games.find(x=>x.id===openBtn.dataset.open);if(g)launchChecked(g,0,()=>GameLauncher.launchGame(g));return}
  const fav=e.target.closest('[data-fav]'); if(fav){e.stopPropagation();const added=ProfileStore.toggleFavorite(fav.dataset.fav);fav.classList.toggle('active',added);toast(added?'Adicionado aos favoritos':'Removido dos Favoritos');return}
  const card=e.target.closest('.game-card'); if(card){const g=games.find(x=>x.id===card.dataset.id);if(g)openGame(g);return}
  const hero=e.target.closest('[data-hero]'); if(hero){const g=games.find(x=>x.id===hero.dataset.hero);if(g)openGame(g);return}
  const portal=e.target.closest('[data-portal]'); if(portal){const p=mirrors.portals.find(x=>x.id===portal.dataset.portal);const sel=document.querySelector(`[data-portal-mirror="${p.id}"]`);const idx=Number(sel?.value||0);
  if(p.via==='proxy'){const target=p.mirrors[idx]?.url||p.mirrors[0].url;const proxyUrl=new URL('proxy/',document.baseURI).href+'?url='+encodeURIComponent(target)+'&engine=scramjet&embed=1';GameLauncher.launchPortal({...p,mirrors:[{label:'Proxy EE · Scramjet',url:proxyUrl}]},0);toast('Abrindo via Proxy EE (Scramjet)…')}
  else GameLauncher.launchPortal(p,idx);return}
  const av=e.target.closest('[data-avatar]'); if(av){ProfileStore.setProfile({avatar:av.dataset.avatar});renderProfile();return}
  const co=e.target.closest('[data-color]'); if(co){ProfileStore.setProfile({color:co.dataset.color});renderProfile();return}
  const mute=e.target.closest('[data-mute]'); if(mute){SocialHub.muteUser(mute.dataset.mute);renderChat();return}
  const shared=e.target.closest('[data-shared]'); if(shared){const g=games.find(x=>x.id===shared.dataset.shared);if(g)openGame(g);return}
  if(e.target.classList.contains('modal'))e.target.hidden=true;
 });
 $('#games-grid').addEventListener('keydown',e=>{const c=e.target.closest('.game-card');if(c&&e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const g=games.find(x=>x.id===c.dataset.id);if(g)openGame(g)}});
 $('#hero-track').addEventListener('keydown',e=>{const h=e.target.closest('[data-hero]');if(h&&e.target===h&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const g=games.find(x=>x.id===h.dataset.hero);if(g)openGame(g)}});
 let __searchT;$('#search-input').addEventListener('input',e=>{clearTimeout(__searchT);const v=e.target.value;__searchT=setTimeout(()=>{query=v;shown=30;render()},160)});
 $('#sort-select').addEventListener('change',e=>{settings.sort=e.target.value;saveSettings();render()});
 $('#load-more').onclick=()=>{shown+=30;render()};
 $('#study-btn').onclick=()=>{setSidebar(false);const d=$('#menu-dropdown'); if(d)d.hidden=true; if(window.__toStudy)window.__toStudy();};
 $('#roulette-btn').onclick=()=>{const pool=filtered();if(!pool.length){toast('Nenhum jogo disponível nesta seleção.','warn');return}let i=0;const iv=setInterval(()=>{SoundFX.rouletteTick();const g=pool[Math.floor(Math.random()*pool.length)];$('#collection-title').textContent=''+g.n;if(++i>14){clearInterval(iv);openGame(g)}},70)};
 $('#random-hero').onclick=()=>$('#roulette-btn').click();
 $('#search-input').addEventListener('keydown',e=>{if(e.key==='Escape'){e.target.value='';query='';render()}});
 document.addEventListener('keydown',e=>{if((e.ctrlKey&&e.key.toLowerCase()==='k')||e.key==='/'){if(document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();$('#search-input').focus()}}});
 $$('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal').hidden=true);
 $('#play-btn').onclick=()=>{if(currentGame)launchChecked(currentGame,0,()=>GameLauncher.launchGame(currentGame,Number($('#modal-mirrors').value||0)))};
 $('#intense-yes').onclick=()=>{try{sessionStorage.setItem('ee_intense_ok','1')}catch(e){}$('#intense-modal').hidden=true;const p=__pendingLaunch;__pendingLaunch=null;if(p)p.opener()};
 $('#intense-no').onclick=()=>{$('#intense-modal').hidden=true;__pendingLaunch=null};
 $('#modal-fav').onclick=()=>{if(!currentGame)return;ProfileStore.toggleFavorite(currentGame.id);$('#modal-fav').textContent=ProfileStore.isFavorite(currentGame.id)?'♥ Nos favoritos':'Adicionar aos favoritos';render()};
 $('#download-btn').onclick=()=>{if(currentGame)GameLauncher.downloadGameCode(currentGame)};
 $('#copyhtml-btn').onclick=()=>{if(currentGame)GameLauncher.copyGameCode(currentGame)};
 $('#share-btn').onclick=async()=>{if(!currentGame)return;if(!ProfileStore.hasName()){toast('Defina um nome no perfil para compartilhar no Chat Global','warn');openModal('profile-modal');return}const r=await SocialHub.sendChatMessage(`Recomendo ${currentGame.n}!`,{id:currentGame.id,name:currentGame.n});toast(r.ok?'Compartilhado no Chat Global!':'Erro ao compartilhar',r.ok?'success':'warn')};
 $('#save-profile').onclick=()=>{ProfileStore.setProfile({name:$('#profile-name').value,title:$('#profile-title').value});toast('Perfil salvo! Ranking e chat global liberados','success');renderProfile();renderLeaderboard()};
 $('#export-btn').onclick=()=>{const blob=new Blob([ProfileStore.exportBackup()],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='estudo-escolar-backup.json';a.click()};
 $('#import-file').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{ProfileStore.importBackup(t);applySettings();toast('Backup importado!','success');location.reload()}catch(err){toast('Backup inválido','warn')}})};
 // chat
 $('#chat-toggle').onclick=()=>{if(window.__lazySocial)window.__lazySocial();const d=$('#chat-drawer');d.classList.toggle('open');SocialHub.setChatOpen(d.classList.contains('open'));renderChat()};
 $('#chat-close').onclick=()=>{$('#chat-drawer').classList.remove('open');SocialHub.setChatOpen(false)};
 $$('.chat-tab').forEach(t=>t.onclick=()=>{$$('.chat-tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');SocialHub.setChannel(t.dataset.ch);renderChat()});
 $('#chat-send').onclick=sendChat; $('#chat-input').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});
 async function sendChat(){const v=$('#chat-input').value.trim();if(!v)return;const r=await SocialHub.sendChatMessage(v,null);if(!r.ok){toast(r.reason==='need_name'?'Defina um nome no Perfil para usar o Chat Global':'Aguarde um pouco antes de enviar novamente','warn');if(r.reason==='need_name')openModal('profile-modal')}else{$('#chat-input').value='';renderChat()}}
 $$('.lb-tab').forEach(t=>t.onclick=()=>{$$('.lb-tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');lbSort=t.dataset.sort;renderLeaderboard()});
 // studio bindings
 const bindSet=(id,key,parse=v=>v,after)=>{const el=document.getElementById(id);if(el)el.addEventListener('input',()=>{settings[key]=parse(el.type==='checkbox'?el.checked:el.value);ProfileStore.recordCustomization();applySettings();BgEngine.refreshColors&&BgEngine.refreshColors()})};
 bindSet('set-theme','theme');bindSet('set-accent','accent');bindSet('set-accent2','accent2');bindSet('set-bg','bgMode');bindSet('set-bg-speed','bgSpeed',Number);bindSet('set-bg-density','bgDensity',Number);bindSet('set-bg-image','bgImage');bindSet('set-cursor','cursor');bindSet('set-cursor-scale','cursorScale',Number);bindSet('set-volume','volume',Number);bindSet('set-cdn','cdn',Number);
 bindSet('set-ripples','ripples');bindSet('set-cursor-trail','cursorTrail');bindSet('set-sound','sound');bindSet('set-hud','hud');bindSet('set-tilt','tilt');bindSet('set-lite','lite',v=>{document.documentElement.classList.toggle('lite',!!v||AUTO_LITE);window.__LITE=!!v||AUTO_LITE;setTimeout(()=>toast(v?'Modo leve ligado — recarregue para efeito total':'Modo leve desligado — recarregue para efeito total'),50);return !!v});bindSet('set-density','density');
 $('#set-cloak').onchange=e=>{CloakManager.update({preset:e.target.value});ProfileStore.recordCustomization();toast('Camuflagem da aba aplicada 🎭','success')};
 $('#apply-cloak-custom').onclick=()=>{CloakManager.update({preset:'custom',customTitle:$('#cloak-title').value,customIcon:$('#cloak-icon').value});toast('Cloak personalizado aplicado!','success')};
 $('#apply-panic').onclick=()=>{CloakManager.update({panicKey:$('#panic-key').value||'F9',panicUrl:$('#panic-url').value});toast('Botão de pânico configurado!','success')};
 $('#panic-test').onclick=()=>CloakManager.togglePanic(true);
 $('#open-blank-site').onclick=()=>CloakManager.openSiteInAboutBlank();
 // header buttons
 const menuBtn=$('#menu-btn'),menuDrop=$('#menu-dropdown');
 if(menuBtn&&menuDrop){menuBtn.onclick=e=>{e.stopPropagation();const open=menuDrop.hidden;menuDrop.hidden=!open;menuBtn.setAttribute('aria-expanded',String(open))};
 document.addEventListener('click',e=>{if(!menuDrop.hidden&&!e.target.closest('.top-actions')){menuDrop.hidden=true;menuBtn.setAttribute('aria-expanded','false')}});
 menuDrop.addEventListener('click',()=>{menuDrop.hidden=true;menuBtn.setAttribute('aria-expanded','false')});}
 const focusBtn=$('#focus-btn'); if(focusBtn)focusBtn.onclick=()=>{settings.focus=!settings.focus;applySettings();toast(settings.focus?'Modo foco ativado: só busca e jogos':'Modo foco desativado')};
 $('#mobile-btn').onclick=()=>{ if(!currentGame)return; const idx=Number($('#modal-mirrors').value||0); launchChecked(currentGame,idx,()=>GameLauncher.launchGame(currentGame,idx,true)); };
 $('#profile-btn').onclick=()=>openModal('profile-modal'); $('#leaderboard-btn').onclick=()=>openModal('leaderboard-modal'); $('#studio-btn').onclick=()=>openModal('studio-modal'); $('#credits-btn').onclick=()=>openModal('credits-modal');
}
document.addEventListener('DOMContentLoaded',init);
})();
