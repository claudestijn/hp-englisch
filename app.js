// Neue Folge: folgeN.js anlegen, in index.html laden und hier eintragen.
const EPISODES={1:FOLGE1,2:FOLGE2};
const W=Object.entries(EPISODES).flatMap(([ep,ws])=>ws.map(([en,de,ex,exd])=>({en,de,ex,exd,ep:+ep})));
const EPS=Object.keys(EPISODES).map(Number);
const $=i=>document.getElementById(i),card=$('card'),KEY='hp-englisch';
const bare=s=>s.replace(/ \(.*\)/,'');

// Fortschritt liegt nur im Browser dieses Geräts.
// known: Stufe b und Tag der nächsten Wiederholung. stats: wie oft richtig (r) und falsch (w).
let st={known:{},stats:null,mode:'cards',eps:[1],rev:false,house:'rot'};
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
if(!st.stats){st.stats={};for(const k in st.known)st.stats[k]={r:st.known[k].b+1,w:0}} // alter Stand: Stufe b heißt mindestens b+1-mal richtig
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
try{navigator.storage?.persist?.().catch(()=>{})}catch(e){}

const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const canSay='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
const say=t=>{try{const u=new SpeechSynthesisUtterance(bare(t));u.lang='en-GB';u.rate=.9;const v=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')==='en-GB');if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
const sayBtn=(t,l='Anhören')=>canSay?`<button data-say="${t}">${l}</button>`:'';
const pool=()=>W.filter(w=>st.eps.includes(w.ep));

// Wiederholung: gewusste Wörter kommen nach 1, 3, 7 und dann alle 21 Tage zurück; ein Fehler setzt zurück.
const GAPS=[1,3,7,21],ROUND=10;
const today=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const learn=en=>{const k=st.known[en],t=today();if(!k)st.known[en]={b:0,due:t+GAPS[0]};else if(k.due<=t){const b=Math.min(k.b+1,GAPS.length-1);st.known[en]={b,due:t+GAPS[b]}}};
const todo=()=>{const p=pool(),t=today();return[...shuf(p.filter(w=>st.known[w.en]&&st.known[w.en].due<=t)),...shuf(p.filter(w=>!st.known[w.en]&&st.stats[w.en])),...shuf(p.filter(w=>!st.known[w.en]&&!st.stats[w.en]))]};
let queue=[],cur=null;
function start(all){queue=(all?shuf(pool()):todo()).slice(0,ROUND);next()}
function next(){cur=queue[0]||null;draw()}
function result(ok){const w=queue.shift(),s=st.stats[w.en]??={r:0,w:0};s[ok?'r':'w']++;if(ok)learn(w.en);else{delete st.known[w.en];queue.splice(Math.min(3,queue.length),0,w)}save()}

const ex=w=>`<p class="ex">${w.ex}<span>${w.exd}</span></p>`;
function draw(){
 if(!cur){const more=todo().length>0;card.innerHTML=`<div class="word">${more?'Runde geschafft!':'Für heute geschafft!'}</div><p class="ex">${more?'Weiter mit den nächsten Wörtern?':'Die Wörter kommen in den nächsten Tagen zur Wiederholung zurück.'}</p><div class="row"><button class="main" id="again">${more?'Nächste Runde':'Trotzdem üben'}</button></div>`;$('again').onclick=()=>start(!more);return}
 ({cards,quiz,write}[st.mode]||cards)()}
function cards(){
 const f=st.rev?cur.de:cur.en;
 card.innerHTML=`<div class="word">${f}</div><p class="ex">${st.rev?cur.exd:cur.ex}</p><div class="row">${st.rev?'':sayBtn(cur.en)}<button class="main" id="show">Umdrehen</button></div>`;
 $('show').onclick=()=>{card.innerHTML=`<div class="word">${f}</div><div class="ans">${st.rev?cur.en:cur.de}</div>${ex(cur)}<div class="row">${sayBtn(cur.en)}${sayBtn(cur.ex,'Satz anhören')}</div><div class="row" style="margin-top:0"><button id="no">Nochmal</button><button class="main" id="yes">Kann ich</button></div>`;
 $('no').onclick=()=>{result(false);next()};$('yes').onclick=()=>{result(true);next()}}}
function quiz(){
 const a=st.rev?'en':'de',f=st.rev?'de':'en',verb=w=>w.en.startsWith('to '),me=cur;
 const o=shuf([me,...shuf(pool().filter(w=>w!==me&&verb(w)===verb(me))).slice(0,3)]);
 card.innerHTML=`<div class="word">${me[f]}</div><div class="opts">${o.map((w,i)=>`<button data-i="${i}">${w[a]}</button>`).join('')}</div><div id="after"></div>`;
 card.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{
  const ok=o[b.dataset.i]===me;card.querySelectorAll('.opts button').forEach(x=>{x.disabled=true;if(o[x.dataset.i]===me)x.className='good'});if(!ok)b.className='bad';
  result(ok);after(ok,ok?'Richtig!':'Leider nicht. Das Wort kommt gleich noch mal.',me)})}
function after(ok,m,w){$('after').innerHTML=`<p class="msg ${ok?'good':'bad'}">${m}</p>${ex(w)}<div class="row" style="margin-top:12px">${sayBtn(w.en)}<button class="main" id="nx">Weiter</button></div>`;$('nx').onclick=next;$('nx').focus({preventScroll:true})}
const norm=s=>bare(s).toLowerCase().trim().replace(/[.!?]/g,'').replace(/\s+/g,' ').replace(/^(to|the|a|an) /,'').replace('neighbor','neighbour').replace('rumor','rumour');
function write(){const me=cur;
 card.innerHTML=`<div class="word">${me.de}</div><form id="f"><input id="typed" style="width:100%" placeholder="Auf Englisch" aria-label="Englisches Wort" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"><div class="row" style="margin-top:10px"><button type="button" id="hint">Tipp</button><button class="main">Prüfen</button></div></form><p class="ex" id="tip"></p><div id="after"></div>`;
 $('hint').onclick=()=>{$('tip').textContent=bare(me.en).split(' ').map(x=>x==='to'?x:x[0]+' _'.repeat(x.length-1)).join('   ')};
 $('f').onsubmit=e=>{e.preventDefault();if($('typed').disabled)return;const v=$('typed').value;if(!v.trim())return;const ok=norm(v)===norm(me.en);$('typed').disabled=true;$('f').querySelector('.row').hidden=true;$('tip').textContent='';result(ok);after(ok,ok?'Richtig!':'Richtig wäre: '+me.en,me)}}

// Lernstand
const GROUPS=[['hard','Schwierig','Schon mindestens zweimal falsch und noch ganz am Anfang.'],['start','Am Anfang','Einmal gekonnt oder gerade erst falsch. Wiederholung nach 1 Tag.'],['way','Auf dem Weg','Mehrmals gekonnt. Wiederholung nach 3 oder 7 Tagen.'],['safe','Sicher','Alle Stufen geschafft. Wiederholung nur noch alle 21 Tage.'],['new','Neu','Noch nicht geübt.']];
let filter='all';
const group=w=>{const k=st.known[w.en],s=st.stats[w.en];if(!k&&!s)return'new';if(k&&k.b>=3)return'safe';if(k&&k.b>0)return'way';return s&&s.w>1?'hard':'start'};
const when=w=>{const k=st.known[w.en];if(!k)return'kommt bald wieder dran';const d=k.due-today();return d<=0?'heute dran':d===1?'morgen wieder':`in ${d} Tagen wieder`};
function stand(w){const k=st.known[w.en],s=st.stats[w.en]||{r:0,w:0};if(!k&&!st.stats[w.en])return'<span>noch nicht geübt</span>';
 return`<span class="steps" role="img" aria-label="Stufe ${k?k.b+1:0} von 4">${GAPS.map((_,i)=>`<i${k&&i<=k.b?' class="on"':''}></i>`).join('')}</span><span>${s.r}× richtig</span><span${s.w>1?' class="bad"':''}>${s.w}× falsch</span><span>${when(w)}</span>`}
function progress(){const p=pool(),n={};p.forEach(w=>{const g=group(w);n[g]=(n[g]||0)+1});
 $('bar').innerHTML=['safe','way','start','hard','new'].map(g=>`<i class="g-${g}" style="width:${100*(n[g]||0)/p.length}%"></i>`).join('');
 $('groups').innerHTML=`<button data-g="all" aria-pressed="${filter==='all'}">Alle ${p.length}</button>`+GROUPS.map(([g,l])=>`<button data-g="${g}" class="g-${g}" aria-pressed="${filter===g}"><i></i>${l} ${n[g]||0}</button>`).join('');
 $('hint2').textContent=(GROUPS.find(g=>g[0]===filter)||[,,'Die vier Striche zeigen die Stufen: 1, 3, 7 und 21 Tage bis zur Wiederholung.'])[2]}
const sortKey=w=>w.en.replace(/^(to|the) /,'');
function list(){progress();const q=$('q').value.toLowerCase().trim(),p=pool().filter(w=>(filter==='all'||group(w)===filter)&&(w.en+' '+w.de).toLowerCase().includes(q));
 $('items').innerHTML=p.sort((a,b)=>(filter==='hard'?st.stats[b.en].w-st.stats[a.en].w:0)||sortKey(a).localeCompare(sortKey(b))).map(w=>`<div class="item"><div><b>${w.en}</b><br>${w.de}</div><div class="acts"><button data-k="${w.en}" aria-pressed="${!!st.known[w.en]}">${st.known[w.en]?'✓ ':''}Kann ich</button>${sayBtn(w.en)}</div><div class="stand">${stand(w)}</div>${ex(w)}</div>`).join('')||'<p>Hier ist gerade kein Wort.</p>'}
function mode(){const l=st.mode==='list';
 document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===st.mode));
 $('eplabel').textContent=st.eps.length>1&&st.eps.length===EPS.length?'Alle Folgen':'Folge '+[...st.eps].sort((a,b)=>a-b).join(', ');
 card.hidden=l;$('foot').hidden=!l;$('list').hidden=!l;$('dir').hidden=l||st.mode==='write';$('dir').textContent=st.rev?'DE → EN':'EN → DE';
 l?list():start()}

$('dir').onclick=()=>{st.rev=!st.rev;save();mode()};
$('tabs').onclick=e=>{const m=e.target.dataset.m;if(m){st.mode=m;save();mode()}};
$('q').oninput=list;
$('groups').onclick=e=>{const b=e.target.closest('[data-g]');if(b){filter=b.dataset.g;list()}};
$('items').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;if(st.known[k])delete st.known[k];else learn(k);save();progress();b.setAttribute('aria-pressed',!!st.known[k]);b.textContent=(st.known[k]?'✓ ':'')+'Kann ich';b.closest('.item').querySelector('.stand').innerHTML=stand(W.find(w=>w.en===k))};
$('eps').innerHTML=EPS.map(n=>`<label><input type="checkbox" id="ep${n}"${st.eps.includes(n)?' checked':''}>Folge ${n}</label>`).join('');
$('eps').onchange=e=>{const on=EPS.filter(n=>$('ep'+n).checked);if(!on.length){e.target.checked=true;return}st.eps=on;save();mode()};
document.addEventListener('click',e=>{if(!$('epick').contains(e.target))$('epick').open=false;const b=e.target.closest('[data-say]');if(b)say(b.dataset.say)});

const H=[['rot','Rot und Gold','#a31621','#f2bd4b'],['gruen','Grün und Silber','#17614a','#cfd8dc'],['blau','Blau und Bronze','#1f478f','#c98a52'],['gelb','Gelb und Schwarz','#f5c52f','#1b1709']];
$('houses').innerHTML=H.map(([k,l,a,b])=>`<button data-h="${k}" aria-label="${l}" title="${l}"><i style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></i></button>`).join('');
const house=()=>{document.documentElement.dataset.house=st.house;$('hero').src='hero-'+st.house+'.svg';document.querySelectorAll('[data-h]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===st.house))};
$('houses').onclick=e=>{const b=e.target.closest('[data-h]');if(b){st.house=b.dataset.h;save();house()}};
// iPhone/iPad: Anleitung zeigen, solange die Seite nicht als App läuft (iOS erlaubt keinen Installationsknopf).
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
$('ios').hidden=!iOS||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let sure=0;
$('reset').onclick=()=>{const b=$('reset');if(!sure){sure=1;b.textContent='Wirklich alles löschen?';setTimeout(()=>{sure=0;b.textContent='Fortschritt löschen'},4000);return}sure=0;b.textContent='Fortschritt löschen';st.known={};st.stats={};save();mode()};
house();mode();
