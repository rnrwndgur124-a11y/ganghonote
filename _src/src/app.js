/* 강호노트 — 모든 페이지 공용 스크립트. 각 기능은 자기 요소가 있을 때만 돈다. */
(function(){
'use strict';
var D=window.D||{},P=window.P||[];
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var PFX='gh_';
function ls(k,v){try{if(v===undefined){var x=localStorage.getItem(PFX+k);return x?JSON.parse(x):null}localStorage.setItem(PFX+k,JSON.stringify(v))}catch(e){return null}}
var CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function now(){return Date.now()}
function kst(t){var d=new Date((t||now())+9*36e5);return d.toISOString().slice(0,10)}
function kdayN(t){return Math.floor(((t||now())+9*36e5)/864e5)}
function fmtKst(iso){var d=new Date(new Date(iso).getTime()+9*36e5);var w='일월화수목금토'[d.getUTCDay()];var h=d.getUTCHours(),m=d.getUTCMinutes();return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일('+w+') '+(h<12?'오전 ':'오후 ')+((h%12)||12)+'시'+(m?' '+m+'분':'')}
function dday(iso){var a=kdayN(new Date(iso).getTime())-kdayN();return a>0?'D-'+a:a===0?'D-DAY':'마감'}

/* ── 토스트 · 축하 ── */
var tt;function toast(m){var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2600)}
function burst(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;var c=$('#fx');if(!c){c=document.createElement('canvas');c.id='fx';document.body.appendChild(c)}var W=c.width=innerWidth,H=c.height=innerHeight,x=c.getContext('2d'),cols=['#cfae6c','#e9d7b0','#b8332a','#f3e9d2'],ps=[];
 for(var i=0;i<90;i++)ps.push({x:W/2+(Math.random()-.5)*W*.3,y:H*.55,vx:(Math.random()-.5)*12,vy:-Math.random()*15-6,r:Math.random()*5+3,c:cols[i%4],a:Math.random()*6,s:Math.random()*.3-.15});
 var f=0;(function loop(){x.clearRect(0,0,W,H);ps.forEach(function(p){p.vy+=.45;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.a+=p.s;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2.5,p.r*2,p.r/1.25);x.restore()});if(++f<110)requestAnimationFrame(loop);else x.clearRect(0,0,W,H)})()}

/* ── 공용 체크 저장소 (모든 페이지 연동) ── */
var CK=ls('chk')||{};
function isDone(id){return !!CK[id]}
function setDone(id,v){if(v)CK[id]=now();else delete CK[id];ls('chk',CK);ach()}
function allStart(){var a=[];(D.start||[]).forEach(function(g){g.items.forEach(function(i){i.g=g.g;a.push(i)})});return a}
function itemState(i){var t=now();if(i.from&&t<new Date(i.from).getTime())return 'soon';if(i.until&&t>new Date(i.until).getTime())return 'over';return 'open'}
function whenTag(i){var s=itemState(i);if(isDone(i.id))return '';if(s==='soon')return '<span class="when" style="color:var(--mute)">'+esc(fmtKst(i.from))+' 열림</span>';if(s==='over')return '<span class="when" style="color:var(--mute)">기간 끝</span>';if(i.until){var d=dday(i.until);return '<span class="when" style="color:'+(d==='D-DAY'||/^D-[0-3]$/.test(d)?'#ff8a75':'var(--gold)')+'">'+d+'</span>'}return ''}
function chkHTML(id,t,s,extra){return '<button type="button" class="chk'+(isDone(id)?' done':'')+'" data-id="'+esc(id)+'" aria-pressed="'+isDone(id)+'"><span class="bx">'+CHECK+'</span><span class="tx"><b>'+esc(t)+'</b>'+(s?'<small>'+s+'</small>':'')+'</span>'+(extra||'')+'</button>'}

/* 리스트(정적 HTML을 빌드가 미리 그려 둠) → 상태 입히기 */
function hydrateList(box){
 $$('.chk[data-id]',box).forEach(function(b){var id=b.dataset.id;b.classList.toggle('done',isDone(id));b.setAttribute('aria-pressed',isDone(id));var it=allStart().filter(function(x){return x.id===id})[0];if(it){var w=$('.when',b);if(w)w.remove();b.insertAdjacentHTML('beforeend',whenTag(it))}});
}
document.addEventListener('click',function(e){var b=e.target.closest('.chk[data-id]');if(!b||e.target.closest('a'))return;var id=b.dataset.id,v=!isDone(id);setDone(id,v);
 $$('.chk[data-id="'+id+'"]').forEach(function(x){x.classList.toggle('done',v);x.setAttribute('aria-pressed',v);var w=$('.when',x);if(w&&v)w.remove()});
 if(v&&navigator.vibrate)try{navigator.vibrate(12)}catch(_){}
 refresh(b);});
var lastPct={};
function prog(listKey){var ids=listKey==='start'?allStart().map(function(i){return i.id}):(D.rewards||[]).map(function(r){return r.id});var n=ids.filter(isDone).length;return {n:n,t:ids.length}}
function paint(listKey,cntSel,barSel,doneSel,msg){var p=prog(listKey);var c=$(cntSel);if(!c)return p;c.textContent=p.n+' / '+p.t;$(barSel).style.width=(p.t?p.n/p.t*100:0)+'%';var full=p.t&&p.n===p.t;$(doneSel).classList.toggle('on',!!full);if(full&&lastPct[listKey]!==undefined&&lastPct[listKey]<p.t){burst();toast(msg)}lastPct[listKey]=p.n;return p}
function refresh(src){
 paint('start','#stCount','#stBar','#stDone','출시 준비 완료! 🎉');
 paint('rewards','#rwCount','#rwBar','#rwDone','보상 전부 수령 완료! 🎉');
 // 그룹 단위 완료 표시
 $$('[data-grp]').forEach(function(g){var bs=$$('.chk[data-id]',g),n=bs.filter(function(b){return isDone(b.dataset.id)}).length,el=$('.gstat',g);if(el){el.textContent=n===bs.length?'✅ 완료':n+' / '+bs.length;el.className='gstat tag '+(n===bs.length?'j':'')}
  if(src&&g.contains(src)&&n===bs.length&&isDone(src.dataset.id)){toast('「'+g.dataset.grp+'」 완료!');}});
 badge();drawNow();drawProg();
}
function badge(){var n=(D.rewards||[]).filter(function(r){return !isDone(r.id)}).length;$$('[data-badge=rw]').forEach(function(b){b.textContent=n?String(n):'';b.style.display=n?'':'none'});var t=$('#tileRw');if(t)t.textContent=n?'안 받은 보상 '+n:'모두 수령'}

/* ── 헤더 · 메뉴 · 검색 ── */
(function(){var bg=$('#burger'),dr=$('#drawer');if(bg)bg.addEventListener('click',function(){var o=dr.classList.toggle('open');bg.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''});
 var sv=$('#sov'),si=$('#sq'),sr=$('#sres');function open(){sv.classList.add('open');si.value='';draw('');setTimeout(function(){si.focus()},30)}
 function draw(q){q=q.trim().toLowerCase();var hits=P.filter(function(p){return !p.nomenu&&(!q||(p.h+' '+p.sub+' '+(p.kw||'')).toLowerCase().indexOf(q)>=0)});
  sr.innerHTML=hits.map(function(p){return '<a href="'+p.u+'"><span class="ic">'+esc(p.ic||'·')+'</span><span><b>'+esc(p.h)+'</b><small>'+esc(p.sub||'')+'</small></span></a>'}).join('')||'<p class="mute small" style="padding:10px">찾는 페이지가 없어요.</p>'}
 if(sv){$$('[data-search]').forEach(function(b){b.addEventListener('click',open)});si.addEventListener('input',function(){draw(si.value)});sv.addEventListener('click',function(e){if(e.target===sv)sv.classList.remove('open')});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')sv.classList.remove('open');if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();open()}});
  si.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=$('a',sr);if(a)location.href=a.href}})}
})();

/* ── 카운트다운 ── */
(function(){var cd=$('#cd');if(!cd)return;var L=new Date(D.t.launch).getTime(),PC=new Date(D.t.precreate).getTime();var b=$$('b',cd),tag=$('#cdTag'),wh=$('#cdWhen');
 function tick(){var t=now(),to,label;if(t<PC){to=PC;label='캐릭터 사전 생성까지';wh.textContent=fmtKst(D.t.precreate)}else if(t<L){to=L;label='정식 출시까지';wh.textContent=fmtKst(D.t.launch)}else{tag.textContent='정식 서비스 중';wh.textContent='12월 8일 오후 3시 출시';b.forEach(function(x){x.textContent='0'});cd.style.opacity=.5;return}
  tag.textContent=label;var s=Math.max(0,Math.floor((to-t)/1e3));var v=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];b.forEach(function(x,i){var n=i?('0'+v[i]).slice(-2):String(v[i]);if(x.textContent!==n)x.textContent=n})}
 tick();setInterval(tick,1000);var pd=$('#preDday');if(pd&&now()<new Date(D.t.preregEnd).getTime())pd.innerHTML=kst(new Date(D.t.preregEnd).getTime()).slice(5).replace('-','.')+' <span class="tag r" style="vertical-align:3px">'+dday(D.t.preregEnd)+'</span>';
})();

/* ── 꽃잎 ── */
(function(){var c=$('#petals');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;var x=c.getContext('2d'),W,H,ps=[];function rs(){W=c.width=c.offsetWidth;H=c.height=c.offsetHeight}rs();addEventListener('resize',rs);
 for(var i=0;i<(innerWidth<700?14:26);i++)ps.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*3+2,v:Math.random()*.5+.25,w:Math.random()*6,a:Math.random()*.5+.25});
 var run=true;new IntersectionObserver(function(e){run=e[0].isIntersecting}).observe(c);
 (function loop(){if(run&&!document.hidden){x.clearRect(0,0,W,H);ps.forEach(function(p){p.y+=p.v;p.w+=.02;p.x+=Math.sin(p.w)*.5+.15;if(p.y>H+10){p.y=-10;p.x=Math.random()*W}x.globalAlpha=p.a;x.fillStyle='#e8a598';x.beginPath();x.ellipse(p.x,p.y,p.r,p.r*.55,p.w,0,7);x.fill()})}requestAnimationFrame(loop)})()})();

/* ── 직업 카드 (홈) ── */
var WPN={sword:'<path d="M32 4l4 6v30h-8V10z"/><path d="M20 40h24v4H20z"/><path d="M30 44h4v12h-4z"/><circle cx="32" cy="58" r="3"/>',blade:'<path d="M26 6c10 4 14 14 12 34h-10z"/><path d="M20 40h24v4H20z"/><path d="M30 44h4v12h-4z"/><circle cx="32" cy="58" r="3"/>',spear:'<path d="M32 2l6 12-6 6-6-6z"/><path d="M30 20h4v42h-4z"/><path d="M26 20h12v3H26z"/>',claw:'<path d="M18 30c0-8 4-20 6-24 1 8 1 16 2 24z"/><path d="M28 30c0-10 3-22 5-26 1 9 1 18 2 26z"/><path d="M38 30c0-8 3-18 6-22 0 8 0 15 0 22z"/><rect x="16" y="30" width="30" height="14" rx="4"/><path d="M20 44h22l-3 14H23z"/>'};
function wpn(k){return '<svg class="wpn" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">'+(WPN[k]||'')+'</svg>'}
(function(){var t=ls('test');if(!t)return;$$('#clsHome .cl, #clsGrid .cl').forEach(function(c){if(c.dataset.k===t.k){c.classList.add('pick');c.insertAdjacentHTML('beforeend','<span class="tag g" style="position:absolute;top:14px;right:14px">내 테스트 결과</span>')}})})();
$$('.cl .wpn-slot').forEach(function(s){s.outerHTML=wpn(s.dataset.k)});

/* ── 직업 추천 테스트 ── */
(function(){var B=$('#tst');if(!B)return;var Q=D.test||[],i=0,sc={};
 function q(){var x=Q[i];B.innerHTML='<div class="qhead"><span>질문 '+(i+1)+' / '+Q.length+'</span><span class="bar" style="width:120px"><i style="width:'+(i/Q.length*100)+'%"></i></span></div><p class="qq">'+esc(x.q)+'</p>'+x.a.map(function(a,j){return '<button class="qopt" data-j="'+j+'">'+esc(a[0])+'</button>'}).join('')}
 function res(){var C=D.classes,best=C.slice().sort(function(a,b){return (sc[b.k]||0)-(sc[a.k]||0)})[0],tot=Object.keys(sc).reduce(function(a,k){return a+sc[k]},0)||1;ls('test',{k:best.k,at:now()});ach();
  B.innerHTML='<div class="qhead"><span>결과</span></div><div class="row" style="gap:18px;align-items:center;margin-bottom:10px"><img src="'+D.off+best.img+'" alt="" style="width:110px;height:130px;object-fit:cover;object-position:top;border-radius:6px;border:1px solid #2a2822;background:#121216" onerror="this.remove()"><div><small class="mute">당신에게 맞는 무기</small><h2 style="margin:0;font-size:40px">'+esc(best.n)+' <span class="serif mute" style="font-size:26px">'+best.h+'</span></h2><div class="mg" style="color:var(--red);font-weight:800">대표 무공 · '+esc(best.mg)+'</div></div></div><p>'+esc(best.d)+'</p>'+
  C.map(function(c){var p=Math.round((sc[c.k]||0)/tot*100);return '<div style="margin:8px 0"><div class="row small" style="justify-content:space-between"><b>'+esc(c.n)+'</b><span class="num mute">'+p+'%</span></div><div class="bar"><i style="width:'+p+'%"></i></div></div>'}).join('')+
  '<div class="row" style="margin-top:18px"><button class="btn" id="tShare">결과 공유</button><button class="btn ghost" id="tRe">다시 하기</button><a class="btn ghost" href="/classes/#'+best.k+'">'+esc(best.n)+' 자세히</a></div>';
  if(lsDone('s_cls')===false){}
  $('#tRe').onclick=function(){i=0;sc={};q()};$('#tShare').onclick=function(){share('천상비M2 직업 테스트 결과: 나는 「'+best.n+'」 — '+best.one+' ('+best.mg+')\n나도 해 보기 → '+location.origin+'/classes/test/')}}
 B.addEventListener('click',function(e){var o=e.target.closest('.qopt');if(!o)return;var w=Q[i].a[+o.dataset.j][1];for(var k in w)sc[k]=(sc[k]||0)+w[k];i++;i<Q.length?q():res()});
 var prev=ls('test');q();if(prev){B.insertAdjacentHTML('afterbegin','<p class="small mute" style="margin-top:0">지난 결과: <b style="color:var(--gold)">'+esc((D.classes.filter(function(c){return c.k===prev.k})[0]||{}).n)+'</b></p>')}
})();
function lsDone(id){return isDone(id)}
function share(t){if(navigator.share){navigator.share({text:t}).catch(function(){})}else{copy(t);toast('복사했어요. 붙여 넣어 공유하세요')}}
function copy(t){try{navigator.clipboard.writeText(t)}catch(e){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}}

/* ── 숙제 ── */
(function(){var DY=$('#hwDaily');if(!DY)return;
 var S=ls('hw');if(!S||!S.chars){S={chars:[{id:'c'+now(),n:'본캐'}],cur:0,hour:6,wday:1,items:{daily:(D.hw.daily||[]).slice(),weekly:(D.hw.weekly||[]).slice()},done:{}}}
 function save(){ls('hw',S)}
 function dayKey(){var t=now()+9*36e5-S.hour*36e5;return Math.floor(t/864e5)}
 function weekKey(){var d=dayKey();var wd=(d+4)%7;/*0=일*/var back=(wd-S.wday+7)%7;return d-back}
 function cur(){return S.chars[S.cur]||S.chars[0]}
 function dn(c){var k=c.id;var x=S.done[k]||{};if(x.d!==dayKey()){x.d=dayKey();x.dl={}}if(x.w!==weekKey()){x.w=weekKey();x.wl={}}S.done[k]=x;return x}
 function list(kind,box){var c=cur(),x=dn(c),m=kind==='daily'?x.dl:x.wl,it=S.items[kind];box.innerHTML=it.map(function(t,j){var on=!!m[t];return '<div class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="chk hw'+(on?' done':'')+'" data-k="'+kind+'" data-t="'+esc(t)+'"><span class="bx">'+CHECK+'</span><span class="tx"><b>'+esc(t)+'</b></span></button><button type="button" class="hwx" title="빼기" data-del="'+kind+'" data-j="'+j+'" aria-label="'+esc(t)+' 빼기">✕</button></div>'}).join('')||'<p class="mute small">항목이 없어요. 아래에서 추가하세요.</p>';
  var n=it.filter(function(t){return m[t]}).length;return {n:n,t:it.length}}
 function chars(){$('#hwChars').innerHTML=S.chars.map(function(c,j){var x=dn(c),n=S.items.daily.filter(function(t){return x.dl[t]}).length;return '<button class="'+(j===S.cur?'on':'')+'" data-c="'+j+'">'+esc(c.n)+' <small>'+n+'/'+S.items.daily.length+'</small></button>'}).join('')}
 var prevFull=null;
 function draw(fx){var a=list('daily',DY),b=list('weekly',$('#hwWeekly'));$('#hwDC').textContent=a.n+'/'+a.t;$('#hwDB').style.width=(a.t?a.n/a.t*100:0)+'%';$('#hwWC').textContent=b.n+'/'+b.t;$('#hwWB').style.width=(b.t?b.n/b.t*100:0)+'%';
  var full=a.t&&a.n===a.t;$('#hwDDone').classList.toggle('on',!!full);if(fx&&full&&prevFull===false){burst();toast(cur().n+' 오늘 숙제 끝! 🎉');var H=ls('hwlog')||{};H[kst()]=1;ls('hwlog',H);ach()}prevFull=!!full;chars();save();
  var nd=(dayKey()+1)*864e5-9*36e5+S.hour*36e5;$('#hwNext').textContent='다음 일일 초기화: '+fmtKst(new Date(nd).toISOString())}
 document.addEventListener('click',function(e){var b=e.target.closest('.chk.hw');if(b){var x=dn(cur()),m=b.dataset.k==='daily'?x.dl:x.wl,t=b.dataset.t;if(m[t])delete m[t];else m[t]=1;draw(true);return}
  var d=e.target.closest('[data-del]');if(d){var k=d.dataset.del,j=+d.dataset.j;var t=S.items[k][j];S.items[k].splice(j,1);draw();toast('「'+t+'」 뺐어요');return}
  var c=e.target.closest('#hwChars [data-c]');if(c){S.cur=+c.dataset.c;prevFull=null;draw()}});
 $$('.hwAdd').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();var i=$('input',f),v=i.value.trim();if(!v)return;if(S.items[f.dataset.k].indexOf(v)<0)S.items[f.dataset.k].push(v);i.value='';draw()})});
 var hs=$('#hwHour');for(var h=0;h<24;h++)hs.insertAdjacentHTML('beforeend','<option value="'+h+'">'+(h<12?'오전 ':'오후 ')+((h%12)||12)+'시</option>');hs.value=S.hour;hs.onchange=function(){S.hour=+hs.value;draw()};
 var ds=$('#hwDay');'일월화수목금토'.split('').forEach(function(w,j){ds.insertAdjacentHTML('beforeend','<option value="'+j+'">'+w+'요일</option>')});ds.value=S.wday;ds.onchange=function(){S.wday=+ds.value;draw()};
 var nm=$('#hwName');function nameBox(mode){nm.dataset.mode=mode;nm.style.display='flex';var x=$('input',nm);x.value=mode==='ren'?cur().n:'부캐'+S.chars.length;x.focus();x.select()}
 $('#hwAddC').onclick=function(){nameBox('add')};
 nm.addEventListener('submit',function(e){e.preventDefault();var v=$('input',nm).value.trim().slice(0,12);if(!v)return;if(nm.dataset.mode==='ren'){cur().n=v;toast('이름을 바꿨어요')}else{S.chars.push({id:'c'+now(),n:v});S.cur=S.chars.length-1;prevFull=null;toast('「'+v+'」 추가')}nm.style.display='none';draw()});
 $('#hwNameX').onclick=function(){nm.style.display='none'};
 $('#hwRen').onclick=function(){nameBox('ren')};
 var delArm=0;$('#hwDel').onclick=function(){var b=this;if(S.chars.length<2){toast('캐릭터는 하나 이상 있어야 해요');return}if(now()-delArm>3000){delArm=now();b.textContent='한 번 더 누르면 삭제';b.style.color='#ff8a75';setTimeout(function(){b.textContent='삭제';b.style.color=''},3000);return}delArm=0;b.textContent='삭제';b.style.color='';var n=cur().n;delete S.done[cur().id];S.chars.splice(S.cur,1);S.cur=0;prevFull=null;draw();toast('「'+n+'」 삭제했어요')};
 draw();
})();
function hwToday(){var S=ls('hw');if(!S||!S.chars)return null;var d=Math.floor((now()+9*36e5-S.hour*36e5)/864e5);var c=S.chars[S.cur]||S.chars[0],x=(S.done||{})[c.id]||{},m=x.d===d?x.dl||{}:{};return {n:S.items.daily.filter(function(t){return m[t]}).length,t:S.items.daily.length,c:c.n,cn:S.chars.length}}

/* ── 오늘의 퀴즈 · 출석 ── */
function rng(seed){return function(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296}}
function todayQ(){var pool=D.quiz||[],r=rng(kdayN()*7919+17),idx=pool.map(function(_,i){return i});for(var i=idx.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var t=idx[i];idx[i]=idx[j];idx[j]=t}
 return idx.slice(0,5).map(function(k){var q=pool[k],o=q.a.map(function(a,i){return {t:a,ok:i===0}});for(var i=o.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var t=o[i];o[i]=o[j];o[j]=t}return {q:q.q,o:o,e:q.e}})}
function QZ(){return ls('quiz')||{}}
function streak(){var z=QZ(),d=kdayN(),s=0;if(!z[kst()])d--;while(z[kst((d-kdayN())*864e5+now())]){s++;d--}return s}
(function(){var B=$('#quiz');if(!B)return;var Q=todayQ(),z=QZ(),key=kst(),rec=z[key];var i=0,ans=[];
 function stampUI(){var st=$('#stamps');if(!st)return;var h='';for(var k=13;k>=0;k--){var d=kst(now()-k*864e5),on=!!QZ()[d];h+='<div class="'+(on?'on':'')+(k===0?' today':'')+'" title="'+d+'">'+(on?'印':(+d.slice(8)))+'</div>'}st.innerHTML=h;$('#stk').textContent=streak();$('#tot').textContent=Object.keys(QZ()).length}
 function done(r){var s=r.a.filter(Boolean).length;B.innerHTML='<div class="qhead"><span>'+key.slice(5).replace('-','월 ')+'일 퀴즈 결과</span><span>'+streak()+'일 연속</span></div><p class="qq" style="margin-bottom:6px">'+s+' / 5 정답</p><p class="emo">'+r.a.map(function(x){return x?'🟩':'🟥'}).join('')+'</p><p class="mute small">내일 0시에 새 문제가 열립니다. 출석 도장이 찍혔어요.</p><div class="row"><button class="btn" id="qShare">결과 공유</button><a class="btn ghost" href="/homework/">숙제 하러 가기</a></div>'+
  '<details class="fq" style="margin-top:18px"><summary>오늘 문제 다시 보기</summary><div>'+Q.map(function(q,j){var ok=q.o.filter(function(o){return o.ok})[0].t;return '<p><b>'+(j+1)+'. '+esc(q.q)+'</b><br><span style="color:var(--jade)">정답 · '+esc(ok)+'</span><br><span class="small mute">'+esc(q.e)+'</span></p>'}).join('')+'</div></details>';
  $('#qShare').onclick=function(){share('천상비M2 오늘의 퀴즈 '+key.slice(5)+'\n'+r.a.map(function(x){return x?'🟩':'🟥'}).join('')+' '+s+'/5 · '+streak()+'일 연속\n'+location.origin+'/daily/')}}
 function draw(){var q=Q[i];B.innerHTML='<div class="qhead"><span>문제 '+(i+1)+' / 5</span><span class="emo" style="font-size:16px">'+ans.map(function(x){return x?'🟩':'🟥'}).join('')+'</span></div><p class="qq">'+esc(q.q)+'</p>'+q.o.map(function(o,j){return '<button class="qopt" data-j="'+j+'">'+esc(o.t)+'</button>'}).join('')+'<div id="qx"></div>'}
 B.addEventListener('click',function(e){var o=e.target.closest('.qopt');if(!o||o.disabled)return;var q=Q[i],ok=q.o[+o.dataset.j].ok;ans.push(ok);$$('.qopt',B).forEach(function(b,j){b.disabled=true;if(q.o[j].ok)b.classList.add('ok')});if(!ok)o.classList.add('ng');
  $('#qx').innerHTML='<div class="qexp">'+(ok?'<b style="color:var(--jade)">정답!</b> ':'<b style="color:#ff8a75">아쉽네요.</b> ')+esc(q.e)+'</div><button class="btn" id="qn">'+(i<4?'다음 문제':'결과 보기')+'</button>';$('#qn').focus();
  $('#qn').onclick=function(){i++;if(i<5)draw();else{var zz=QZ();zz[key]={a:ans,at:now()};ls('quiz',zz);ach();stampUI();burst();done(zz[key])}}});
 if(rec)done(rec);else draw();stampUI();
})();

/* ── 업적 ── */
var ACH=[['강호 입문','광장에 첫 글을 남겼다','言',function(){return !!ls('tkN')}],['첫 출석','퀴즈를 처음 풀었다','印',function(){return Object.keys(QZ()).length>0}],['삼일 수련','퀴즈 3일 연속','三',function(){return streak()>=3}],['칠일 정진','퀴즈 7일 연속','七',function(){return streak()>=7}],['만점 협객','퀴즈 5문제 모두 정답','滿',function(){var z=QZ();return Object.keys(z).some(function(k){return z[k].a&&z[k].a.every(Boolean)})}],
 ['무기 선택','직업 추천 테스트 완료','武',function(){return !!ls('test')}],['준비 완료','출시 준비 체크리스트 전부','備',function(){return prog('start').n===prog('start').t}],['보상 수집가','받을 수 있는 보상 모두 수령','賞',function(){return prog('rewards').n===prog('rewards').t}],
 ['성실한 대협','하루 숙제를 모두 끝냈다','課',function(){return Object.keys(ls('hwlog')||{}).length>0}],['민심 한 표','이번 주 투표 전부 참여','票',function(){var v=ls('vote')||{};return (D.polls||[]).every(function(p){return v[p.id]!=null&&v.w===vweek()})}],['유비무환','기록을 백업했다','藏',function(){return !!ls('bk')}]];
function ach(){var box=$('#ach'),got=ls('ach')||{},nw=[];ACH.forEach(function(a){if(!got[a[0]]&&a[3]()){got[a[0]]=now();nw.push(a[0])}});if(nw.length){ls('ach',got);setTimeout(function(){toast('🏅 업적 달성 · '+nw.join(', '))},400)}
 if(box)box.innerHTML=ACH.map(function(a){return '<div class="'+(got[a[0]]?'on':'')+'"><span class="md">'+a[2]+'</span><span><b>'+esc(a[0])+'</b><small>'+esc(a[1])+'</small></span></div>'}).join('')}

/* ── 투표 (익명 숫자만) ── */
var FB={p:'tempalnote',k:'AIzaSyCDIjNyGscJBDEGk2r6dCKgC8d2xFibeiA'};
function vweek(){return 'w'+Math.floor((now()+9*36e5+3*864e5)/(7*864e5))}
(function(){var B=$('#polls');if(!B)return;var FS='https://firestore.googleapis.com/v1/projects/'+FB.p+'/databases/(default)/documents',DOC='projects/'+FB.p+'/databases/(default)/documents',WK=vweek(),V=ls('vote')||{};if(V.w!==WK)V={w:WK};var R={};
 var monday=new Date(((Math.floor((now()+9*36e5+3*864e5)/(7*864e5)))*7*864e5-3*864e5));$('#vWeek').textContent=(monday.getUTCMonth()+1)+'월 '+monday.getUTCDate()+'일 시작 주간 투표';
 function key(p,j){return 'gk'+p.id.slice(0,4)+j}
 function get(){return fetch(FS+'/vote/'+WK+'/o?pageSize=300&key='+FB.k).then(function(r){return r.ok?r.json():{}}).then(function(j){(j.documents||[]).forEach(function(d){var k=d.name.split('/').pop();if(k.indexOf('gk')===0)R[k]=+(((d.fields||{}).n||{}).integerValue||0)})}).catch(function(){})}
 function vote(k){return fetch(FS+':commit?key='+FB.k,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[{transform:{document:DOC+'/vote/'+WK+'/o/'+k,fieldTransforms:[{fieldPath:'n',increment:{integerValue:'1'}}]}}]})}).then(function(r){return r.ok}).catch(function(){return false})}
 function draw(){B.innerHTML=(D.polls||[]).map(function(p){var mine=V[p.id],show=mine!=null,tot=p.o.reduce(function(a,_,j){return a+(R[key(p,j)]||0)},0);
  return '<div class="card"><h3>'+esc(p.q)+'</h3>'+p.o.map(function(o,j){var n=R[key(p,j)]||0,pc=tot?Math.round(n/tot*100):0;return '<button class="vopt'+(mine===j?' me':'')+'" data-p="'+p.id+'" data-j="'+j+'"'+(show?' disabled':'')+'><i class="fill" style="width:'+(show?pc:0)+'%"></i><span>'+esc(o)+'</span><em>'+(show?pc+'% · '+n:'')+'</em></button>'}).join('')+'<div class="small mute">'+(show?'총 '+tot.toLocaleString()+'표':'눌러서 투표하면 결과가 보여요')+'</div></div>'}).join('')}
 B.addEventListener('click',function(e){var b=e.target.closest('.vopt');if(!b||b.disabled)return;var p=(D.polls||[]).filter(function(x){return x.id===b.dataset.p})[0],j=+b.dataset.j,k=key(p,j);V[p.id]=j;ls('vote',V);R[k]=(R[k]||0)+1;draw();vote(k).then(function(ok){if(!ok)toast('집계 서버가 잠시 바빠요. 내 선택은 저장됐어요');get().then(draw)});ach()});
 draw();get().then(draw);
})();

/* ── 지금 할 일 (홈 미니 + 전용 페이지) ── */
function phase(){var t=now(),T=D.t;if(t<new Date(T.preregEnd).getTime())return ['사전예약 기간','사전예약 마감',T.preregEnd];if(t<new Date(T.precreate).getTime())return ['사전 생성 대기','캐릭터 사전 생성',T.precreate];if(t<new Date(T.launch).getTime())return ['사전 생성 진행 중','정식 출시',T.launch];if(t<new Date(T.launch).getTime()+7*864e5)return ['출시 첫 주','',''];return ['정식 서비스','','']}
function nowItems(){var a=allStart().filter(function(i){return itemState(i)==='open'||itemState(i)==='soon'&&new Date(i.from).getTime()-now()<3*864e5});
 var rw=now()>=new Date(D.t.precreate).getTime()?(D.rewards||[]).map(function(r){return {id:r.id,t:r.name+' 받기',s:esc(r.items.join(' · ')),g:'보상',link:'/rewards/'}}):[];return a.concat(rw)}
function drawNow(){var L=$('#nowList'),M=$('#nowMini');if(!L&&!M)return;var it=nowItems(),hide=$('#nowHide')?$('#nowHide').checked:true,left=it.filter(function(i){return !isDone(i.id)});
 if(L){var ph=phase();$('#phaseN').textContent=ph[0];$('#phaseNextK').textContent=ph[1]?ph[1]+'까지':'';$('#phaseNext').textContent=ph[2]?dday(ph[2]):'';var p=it.length?(it.length-left.length)/it.length*100:100;$('#nowBar').style.width=p+'%';
  L.innerHTML=(hide?left:it).map(function(i){return chkHTML(i.id,i.t,(i.g?'<span class="tag" style="margin-right:6px">'+esc(i.g)+'</span>':'')+(i.s||'')+(i.link?' <a href="'+i.link+'">바로 가기 →</a>':''),whenTag(i))}).join('');$('#nowDone').classList.toggle('on',!left.length)}
 if(M){var top=left.slice(0,4);M.innerHTML=top.length?top.map(function(i){return chkHTML(i.id,i.t,i.s||'',whenTag(i))}).join('')+(left.length>4?'<a class="small" href="/now/">남은 '+(left.length-4)+'개 더 보기 →</a>':''):'<div class="donebox on">✦ 지금 할 수 있는 건 다 했습니다.</div>'}}
(function(){var h=$('#nowHide');if(h)h.addEventListener('change',drawNow)})();
(function(){var w=$('#wake');if(!w)return;var lock=null;w.onclick=async function(){try{if(lock){await lock.release();lock=null;w.textContent='화면 켜 두기 켜기';return}lock=await navigator.wakeLock.request('screen');w.textContent='화면 켜 두기 끄기';toast('화면이 꺼지지 않아요');lock.addEventListener('release',function(){lock=null;w.textContent='화면 켜 두기 켜기'})}catch(e){toast('이 브라우저는 지원하지 않아요')}}})();

/* ── 내 진행 상황 (홈) ── */
function drawProg(){var B=$('#prog');if(!B)return;var a=prog('start'),r=prog('rewards'),h=hwToday(),z=QZ(),qd=!!z[kst()],st=streak(),t=ls('test');
 var cards=[{k:'start',u:'/start/',n:'출시 준비',v:a.n+'/'+a.t,p:a.n/a.t,s:a.n===a.t?'✅ 완료':'다음: '+((allStart().filter(function(i){return !isDone(i.id)&&itemState(i)!=='over'})[0]||{}).t||'—')},
  {k:'rw',u:'/rewards/',n:'보상 수령',v:r.n+'/'+r.t,p:r.n/r.t,s:r.n===r.t?'✅ 모두 수령':'안 받은 보상 '+(r.t-r.n)+'개'},
  {k:'hw',u:'/homework/',n:'오늘 숙제'+(h&&h.cn>1?' · '+h.c:''),v:h?h.n+'/'+h.t:'—',p:h?h.n/(h.t||1):0,s:h?(h.n===h.t?'✅ 오늘 끝':'남은 숙제 '+(h.t-h.n)+'개'):'캐릭터를 등록해 시작하세요'},
  {k:'qz',u:'/daily/',n:'오늘의 퀴즈',v:st+'일',p:qd?1:0,s:qd?'✅ 오늘 출석 완료':'오늘 5문제 아직'},
  {k:'cl',u:'/classes/test/',n:'내 직업',v:t?(D.classes.filter(function(c){return c.k===t.k})[0]||{}).n:'?',p:t?1:0,s:t?'테스트 결과':'30초 테스트로 찾기'}];
 var next=cards.filter(function(c){return c.p<1})[0];B.innerHTML=cards.map(function(c){return '<a class="pg'+(next&&next.k===c.k?' next':'')+'" href="'+c.u+'"><div class="t"><b>'+esc(c.n)+'</b><span class="num">'+esc(c.v)+'</span></div><div class="bar'+(c.p>=1?' j':'')+'"><i style="width:'+Math.round(c.p*100)+'%"></i></div><small>'+(next&&next.k===c.k?'이어서 하기 → ':'')+esc(c.s)+'</small></a>'}).join('')}

/* ── 홈 타임라인 미니 · 일정 페이지 상태 ── */
(function(){var tl=$('#tlMini'),T=D.timeline||[];var d=kst();if(tl){var idx=T.findIndex(function(x){return x.d>=d});var s=Math.max(0,(idx<0?T.length:idx)-1);tl.innerHTML=T.slice(s,s+4).map(function(x){return '<li class="'+(x.d<d?'past':x.d===d?'now':'')+'"><time>'+x.d.slice(5).replace('-','.')+'</time><b>'+esc(x.t)+'</b></li>'}).join('')}
 $$('#tl li[data-d]').forEach(function(li){var x=li.dataset.d;li.className=x<d?'past':x===d?'now':''});var nx=$$('#tl li[data-d]').filter(function(li){return li.dataset.d>d})[0];if(nx&&!$('#tl li.now'))nx.classList.add('now')})();

/* ── 직업 페이지: 내 결과 강조 ── */


/* ── 백업 ── */
(function(){var O=$('#bkOut');if(!O)return;function dump(){var o={v:1,site:'ganghonote',at:new Date().toISOString(),d:{}};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf(PFX)===0&&k!==PFX+'owner'&&k!==PFX+'ok')o.d[k]=localStorage.getItem(k)}return o}
 function load(o){if(!o||o.site!=='ganghonote'||!o.d)throw 0;Object.keys(o.d).forEach(function(k){if(k.indexOf(PFX)===0)localStorage.setItem(k,o.d[k])});toast('불러왔어요. 새로고침합니다');setTimeout(function(){location.reload()},900)}
 function sum(){var a=prog('start'),r=prog('rewards'),h=ls('hw'),z=QZ();$('#bkSum').innerHTML='<ul class="dots"><li>출시 준비 체크 '+a.n+'/'+a.t+'</li><li>보상 수령 '+r.n+'/'+r.t+'</li><li>숙제 캐릭터 '+(h&&h.chars?h.chars.length:0)+'개</li><li>퀴즈 출석 '+Object.keys(z).length+'일</li></ul>';$('#bkTxt').value=JSON.stringify(dump())}
 O.onclick=function(){var b=new Blob([JSON.stringify(dump(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='강호노트-백업-'+kst()+'.json';a.click();ls('bk',now());ach();toast('백업 파일을 받았어요')};
 $('#bkIn').onchange=function(e){var f=e.target.files[0];if(!f)return;f.text().then(function(t){try{load(JSON.parse(t))}catch(_){toast('강호노트 백업 파일이 아니에요')}})};
 $('#bkCopy').onclick=function(){copy($('#bkTxt').value);ls('bk',now());ach();toast('복사했어요')};
 $('#bkPaste').onclick=function(){try{load(JSON.parse($('#bkTxt').value))}catch(_){toast('내용이 올바르지 않아요')}};
 var clrArm=0;$('#bkClear').onclick=function(){var b=this;if(now()-clrArm>4000){clrArm=now();b.textContent='한 번 더 누르면 모두 지워요 (되돌릴 수 없음)';b.style.color='#ff8a75';setTimeout(function(){b.textContent='모든 기록 지우기';b.style.color=''},4000);return}clrArm=0;Object.keys(dump().d).forEach(function(k){localStorage.removeItem(k)});toast('지웠어요');setTimeout(function(){location.reload()},700)};sum()})();

/* ── 문의 메일 ── */
(function(){var m=$('#mailTo');if(!m)return;var a=['rnrwndgur124','naver.com'].join('@');m.href='mailto:'+a+'?subject='+encodeURIComponent('[강호노트] ');m.textContent=a})();

/* ── 강호 광장 (커뮤니티): Firestore ghb · ghb/{p}/c · ghx ── */
var TK={FS:'https://firestore.googleapis.com/v1/projects/'+FB.p+'/databases/(default)/documents',DOC:'projects/'+FB.p+'/databases/(default)/documents',
 CAT:[['free','자유'],['qa','질문'],['tip','공략'],['guild','방파 모집'],['party','파티'],['info','정보']]};
TK.cn=function(c){for(var i=0;i<TK.CAT.length;i++)if(TK.CAT[i][0]===c)return TK.CAT[i][1];return '자유'};
TK.val=function(v){if(!v)return null;if('stringValue' in v)return v.stringValue;if('integerValue' in v)return +v.integerValue;if('booleanValue' in v)return v.booleanValue;if('timestampValue' in v)return new Date(v.timestampValue).getTime();return null};
TK.dec=function(d){var o={id:d.name.split('/').pop()},f=d.fields||{};for(var k in f)o[k]=TK.val(f[k]);if(!o.ts)o.ts=new Date(d.createTime||Date.now()).getTime();return o};
TK.ago=function(t){var s=Math.max(0,(now()-t)/1e3);if(s<60)return '방금';if(s<3600)return Math.floor(s/60)+'분 전';if(s<86400)return Math.floor(s/3600)+'시간 전';if(s<86400*7)return Math.floor(s/86400)+'일 전';var d=new Date(t+9*36e5);return (d.getUTCMonth()+1)+'/'+d.getUTCDate()};
TK.list=function(n){return fetch(TK.FS+':runQuery?key='+FB.k,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'ghb'}],orderBy:[{field:{fieldPath:'ts'},direction:'DESCENDING'}],limit:n}})}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(a){return (a||[]).filter(function(x){return x.document}).map(function(x){return TK.dec(x.document)})})};
(function(){var B=$('#talkMini');if(!B)return;
 TK.list(12).then(function(a){a=a.filter(function(p){return !p.x&&(p.rp||0)<5}).slice(0,4);if(!a.length){B.innerHTML='<li><a href="/talk/">아직 글이 없어요. 첫 글의 주인공이 되어 보세요 →</a></li>';return}
  B.innerHTML=a.map(function(p){return '<li><a href="/talk/#p='+esc(p.id)+'"><b class="tk-tag">'+esc(TK.cn(p.c))+'</b> '+esc(p.t)+'</a> <small class="mute">'+TK.ago(p.ts)+(p.cm?' · 💬'+p.cm:'')+'</small></li>'}).join('')}).catch(function(){B.innerHTML='<li><a href="/talk/">강호 광장에서 이야기 나누기 →</a></li>'})})();
(function(){var L=$('#tkList');if(!L)return;
 var F=$('#tkForm'),st=$('#tkState'),posts=[],cat='all',sort='new',shown=20,open={},cache={},fcat='free',ready=false;
 var MY=ls('tkMine')||{},UP=ls('tkUp')||{},RP=ls('tkRp')||{};
 function ownKey(){try{return localStorage.getItem(PFX+'owner')==='1'?localStorage.getItem(PFX+'ok'):null}catch(e){return null}}
 function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return [].map.call(a,function(v){return v.toString(16).padStart(2,'0')}).join('')}
 function did(){var c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',a=new Uint8Array(20),s='';crypto.getRandomValues(a);for(var i=0;i<20;i++)s+=c[a[i]%62];return s}
 async function sha(x){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x));return [].map.call(new Uint8Array(b),function(v){return v.toString(16).padStart(2,'0')}).join('')}
 function S(v){return {stringValue:String(v)}}function I(v){return {integerValue:String(v)}}
 function commit(w){return fetch(TK.FS+':commit?key='+FB.k,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:w})}).then(function(r){return r.ok})}
 function inc(path,f){return {transform:{document:TK.DOC+'/'+path,fieldTransforms:[{fieldPath:f,increment:{integerValue:'1'}}]}}}
 var BAD=['시발','씨발','ㅅㅂ','병신','ㅂㅅ','좆','개새','지랄','니애미','느금'];
 function bad(t){if(/(https?:\/\/|www\.|\.(com|net|kr|io|gg|me)\b)/i.test(t.replace(/ganghonote\.com/gi,'')))return '링크는 넣을 수 없어요';if(/01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/.test(t))return '전화번호는 넣을 수 없어요';var z=t.replace(/\s/g,'');for(var i=0;i<BAD.length;i++)if(z.indexOf(BAD[i])>=0)return '고운 말로 다시 써 주세요';return ''}
 function cool(k,ms){var l=ls(k)||0;return now()-l<ms}
 $('#tkCats').innerHTML='<button type="button" data-c="all" class="on">전체</button>'+TK.CAT.map(function(c){return '<button type="button" data-c="'+c[0]+'">'+c[1]+'</button>'}).join('');
 $('#tkFCat').innerHTML=TK.CAT.map(function(c){return '<button type="button" data-c="'+c[0]+'"'+(c[0]===fcat?' class="on"':'')+'>'+c[1]+'</button>'}).join('');
 $('#tkNick').value=ls('tkNick')||'';
 function card(p){var o=open[p.id],mine=!!MY[p.id],ok=ownKey(),fold=(p.rp||0)>=5&&!ok;
  if(fold)return '<article class="tk-card tk-fold" data-id="'+esc(p.id)+'"><small class="mute">신고가 쌓여 접힌 글입니다.</small></article>';
  var h='<article class="tk-card'+(o?' on':'')+'" data-id="'+esc(p.id)+'" id="p-'+esc(p.id)+'"><button type="button" class="tk-head" data-act="open" aria-expanded="'+(o?'true':'false')+'"><span class="tk-tag t-'+esc(p.c)+'">'+esc(TK.cn(p.c))+'</span><b class="tk-t">'+esc(p.t)+'</b>'+(o?'':'<span class="tk-pv">'+esc(p.b.slice(0,90))+'</span>')+'<span class="tk-meta">'+esc(p.n)+(mine?' <em>내 글</em>':'')+' · '+TK.ago(p.ts)+' · 👍 '+(p.up||0)+' · 💬 '+(p.cm||0)+(ok&&p.rp?' · 신고 '+p.rp:'')+'</span></button>';
  if(o){h+='<div class="tk-body">'+esc(p.b).replace(/\n/g,'<br>')+'</div><div class="tk-acts"><button type="button" class="btn sm'+(UP[p.id]?' gold':' ghost')+'" data-act="up">👍 추천 '+(p.up||0)+'</button><button type="button" class="btn sm ghost" data-act="share">공유</button>'+(mine?'<button type="button" class="btn sm ghost" data-act="del">내 글 지우기</button>':'<button type="button" class="btn sm ghost" data-act="rp"'+(RP[p.id]?' disabled':'')+'>'+(RP[p.id]?'신고함':'신고')+'</button>')+(ok&&!mine?'<button type="button" class="btn sm ghost" data-act="hide">운영자 가리기</button>':'')+'</div>';
   var cs=cache[p.id];h+='<div class="tk-cm">'+(cs?(cs.length?cs.map(function(c){return '<div class="tk-c" data-cid="'+esc(c.id)+'"><b>'+esc(c.n)+'</b> <small class="mute">'+TK.ago(c.ts)+'</small>'+(MY['c_'+c.id]?' <button type="button" class="tk-x" data-act="cdel">지우기</button>':(ok?' <button type="button" class="tk-x" data-act="chide">가리기</button>':''))+'<p>'+esc(c.b).replace(/\n/g,'<br>')+'</p></div>'}).join(''):'<p class="small mute">첫 댓글을 남겨 보세요.</p>'):'<p class="small mute">댓글 불러오는 중…</p>')+
    '<div class="tk-cw"><input type="text" class="tk-cn" maxlength="12" placeholder="닉네임" value="'+esc(ls('tkNick')||'')+'"><textarea class="tk-cb" maxlength="500" rows="2" placeholder="댓글 쓰기"></textarea><button type="button" class="btn sm gold" data-act="csend">댓글 등록</button></div></div>'}
  return h+'</article>'}
 function draw(){var a=posts.filter(function(p){return !p.x&&(cat==='all'||p.c===cat)});if(sort==='hot')a=a.slice().sort(function(x,y){return ((y.up||0)*3+(y.cm||0)*2)-((x.up||0)*3+(x.cm||0)*2)||y.ts-x.ts});
  L.innerHTML=a.length?a.slice(0,shown).map(card).join(''):'<div class="card tk-empty"><b>아직 글이 없어요</b><p class="small mute" style="margin:6px 0 12px">'+(ready?'첫 글을 쓰면 광장 맨 위에 걸립니다.':'광장 글을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.')+'</p><button type="button" class="btn sm gold" data-act="new">✍ 첫 글 쓰기</button></div>';
  $('#tkMore').hidden=a.length<=shown}
 function load(){return TK.list(150).then(function(a){posts=a;ready=true;st.textContent='글 '+a.filter(function(p){return !p.x}).length+'개 · 방금 새로고침';draw();var m=location.hash.match(/p=([\w]+)/);if(m&&!open[m[1]]){toggle(m[1],true);var e=$('#p-'+m[1]);if(e)e.scrollIntoView({block:'start'})}}).catch(function(e){ready=false;st.textContent=e===403?'광장 문 여는 중 — 곧 글을 쓸 수 있어요':'불러오지 못했어요 · 새로고침해 주세요';draw()})}
 function comments(id){return fetch(TK.FS+'/ghb/'+id+'/c?pageSize=300&orderBy=ts&key='+FB.k).then(function(r){return r.ok?r.json():{}}).then(function(j){cache[id]=(j.documents||[]).map(TK.dec).filter(function(c){return !c.x});draw()}).catch(function(){cache[id]=[];draw()})}
 function toggle(id,force){open[id]=force||!open[id];if(open[id]&&!cache[id])comments(id);draw()}
 function find(id){for(var i=0;i<posts.length;i++)if(posts[i].id===id)return posts[i]}
 function showForm(){F.hidden=false;F.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(function(){($('#tkNick').value?$('#tkTitle'):$('#tkNick')).focus()},300)}
 $('#tkNew').onclick=showForm;$('#tkCancel').onclick=function(){F.hidden=true};
 $('#tkMore').onclick=function(){shown+=20;draw()};
 $('#tkBody').oninput=function(){$('#tkCnt').textContent=this.value.length+' / 2000'};
 $('#tkCats').onclick=function(e){var b=e.target.closest('button');if(!b)return;cat=b.getAttribute('data-c');$$('#tkCats button').forEach(function(x){x.classList.toggle('on',x===b)});shown=20;draw()};
 $('#tkSort').onclick=function(e){var b=e.target.closest('button');if(!b)return;sort=b.getAttribute('data-s');$$('#tkSort button').forEach(function(x){x.classList.toggle('on',x===b)});draw()};
 $('#tkFCat').onclick=function(e){var b=e.target.closest('button');if(!b)return;fcat=b.getAttribute('data-c');$$('#tkFCat button').forEach(function(x){x.classList.toggle('on',x===b)})};
 F.onsubmit=async function(e){e.preventDefault();var n=$('#tkNick').value.trim(),t=$('#tkTitle').value.trim(),b=$('#tkBody').value.trim();
  if(!n)return toast('닉네임을 적어 주세요');if(t.length<2)return toast('제목을 2자 이상 적어 주세요');if(b.length<2)return toast('내용을 적어 주세요');var w=bad(n+' '+t+' '+b);if(w)return toast(w);if(cool('tkLast',30e3))return toast('새 글은 30초 뒤에 쓸 수 있어요');
  var btn=$('#tkSend');btn.disabled=true;var id=did(),sec=rnd(16),h=await sha(sec);
  var ok=await commit([{update:{name:TK.DOC+'/ghb/'+id,fields:{c:S(fcat),t:S(t),b:S(b),n:S(n),h:S(h),up:I(0),cm:I(0),rp:I(0),x:{booleanValue:false}}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'ts',setToServerValue:'REQUEST_TIME'}]}]).catch(function(){return false});
  btn.disabled=false;if(!ok)return toast('등록하지 못했어요. 잠시 뒤 다시 시도해 주세요');
  ls('tkNick',n);ls('tkLast',now());MY[id]=sec;ls('tkMine',MY);var first=!ls('tkN');ls('tkN',(ls('tkN')||0)+1);
  posts.unshift({id:id,c:fcat,t:t,b:b,n:n,ts:now(),up:0,cm:0,rp:0});cache[id]=[];open={};open[id]=true;cat='all';$$('#tkCats button').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-c')==='all')});
  F.reset();F.hidden=true;$('#tkNick').value=n;$('#tkCnt').textContent='0 / 2000';draw();var el=$('#p-'+id);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
  burst();toast(first?'🎉 첫 글 등록! 강호에 이름을 남겼어요':'글을 올렸어요');if(typeof ach==='function')ach()};
 L.onclick=async function(e){var b=e.target.closest('[data-act]');if(!b)return;var act=b.getAttribute('data-act');if(act==='new')return showForm();
  var art=b.closest('.tk-card');if(!art)return;var id=art.getAttribute('data-id'),p=find(id);if(!p)return;
  if(act==='open'){toggle(id);if(open[id])history.replaceState(null,'','#p='+id);return}
  if(act==='up'){if(UP[id])return toast('이미 추천했어요');UP[id]=1;ls('tkUp',UP);p.up=(p.up||0)+1;draw();if(!await commit([inc('ghb/'+id,'up')]).catch(function(){return false})){delete UP[id];ls('tkUp',UP);p.up--;draw();toast('추천하지 못했어요')}else toast('👍 추천했어요');return}
  if(act==='rp'){if(RP[id])return;RP[id]=1;ls('tkRp',RP);draw();await commit([inc('ghb/'+id,'rp')]).catch(function(){});toast('신고했어요. 운영자가 확인합니다');return}
  if(act==='share'){var u=location.origin+'/talk/#p='+id;if(navigator.share)navigator.share({title:p.t,url:u}).catch(function(){});else{copy(u);toast('글 주소를 복사했어요')}return}
  if(act==='del'){if(b.getAttribute('data-sure')!=='1'){b.setAttribute('data-sure','1');b.textContent='한 번 더 누르면 지워져요';return}
   var ok=await commit([{update:{name:TK.DOC+'/ghb/'+id,fields:{x:{booleanValue:true},z:S(MY[id])}},updateMask:{fieldPaths:['x','z']},currentDocument:{exists:true}}]).catch(function(){return false});
   if(ok){p.x=true;delete MY[id];ls('tkMine',MY);draw();toast('글을 지웠어요')}else toast('지우지 못했어요');return}
  if(act==='hide'){var k=ownKey();if(!k)return toast('운영자 코드로 다시 들어와 주세요');var ok2=await commit([{update:{name:TK.DOC+'/ghx/'+id,fields:{k:S(k)}}},{update:{name:TK.DOC+'/ghb/'+id,fields:{x:{booleanValue:true}}},updateMask:{fieldPaths:['x']}}]).catch(function(){return false});
   if(ok2){p.x=true;draw();toast('가렸어요')}else toast('가리지 못했어요');return}
  if(act==='csend'){var box=b.closest('.tk-cw'),cn=$('.tk-cn',box).value.trim(),cb=$('.tk-cb',box).value.trim();if(!cn)return toast('닉네임을 적어 주세요');if(!cb)return toast('댓글을 적어 주세요');var w=bad(cn+' '+cb);if(w)return toast(w);if(cool('tkLastC',8e3))return toast('잠시 뒤에 다시 달아 주세요');
   b.disabled=true;var cid=did(),sec=rnd(16),h=await sha(sec);
   var ok3=await commit([{update:{name:TK.DOC+'/ghb/'+id+'/c/'+cid,fields:{b:S(cb),n:S(cn),h:S(h),x:{booleanValue:false}}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'ts',setToServerValue:'REQUEST_TIME'}]},inc('ghb/'+id,'cm')]).catch(function(){return false});
   b.disabled=false;if(!ok3)return toast('댓글을 올리지 못했어요');ls('tkNick',cn);ls('tkLastC',now());MY['c_'+cid]=sec;ls('tkMine',MY);(cache[id]=cache[id]||[]).push({id:cid,b:cb,n:cn,ts:now()});p.cm=(p.cm||0)+1;draw();toast('💬 댓글을 달았어요');return}
  if(act==='cdel'||act==='chide'){var cel=b.closest('.tk-c'),c2=cel.getAttribute('data-cid'),path='ghb/'+id+'/c/'+c2,w2;
   if(act==='cdel')w2=[{update:{name:TK.DOC+'/'+path,fields:{x:{booleanValue:true},z:S(MY['c_'+c2])}},updateMask:{fieldPaths:['x','z']},currentDocument:{exists:true}}];
   else{var k2=ownKey();if(!k2)return toast('운영자 코드로 다시 들어와 주세요');w2=[{update:{name:TK.DOC+'/ghx/'+id+'_'+c2,fields:{k:S(k2)}}},{update:{name:TK.DOC+'/'+path,fields:{x:{booleanValue:true}}},updateMask:{fieldPaths:['x']}}]}
   if(await commit(w2).catch(function(){return false})){cache[id]=(cache[id]||[]).filter(function(c){return c.id!==c2});delete MY['c_'+c2];ls('tkMine',MY);draw();toast('댓글을 지웠어요')}else toast('지우지 못했어요')}};
 addEventListener('hashchange',function(){var m=location.hash.match(/p=([\w]+)/);if(m&&!open[m[1]])toggle(m[1],true)});
 draw();load();
})();

/* ── 방문 통계 · 운영자 패널 (운영자 코드 ?k=… 로만 열림) ── */
(function(){var API='https://hitscounter.dev/api/hit?url=',BASE=(window.SITE_BASE||location.origin)+'/__stat/',H='f4c7e457288081b49b546c3494dd03f9d876743bb83ac57dd3ad7e9b90a143c0';
 function g(k){try{return localStorage.getItem(k)}catch(e){return null}}function s(k,v){try{localStorage.setItem(k,v)}catch(e){}}
 async function sha(x){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x));return [].map.call(new Uint8Array(b),function(v){return v.toString(16).padStart(2,'0')}).join('')}
 async function hit(k){var r=await fetch(API+encodeURIComponent(BASE+k),{cache:'no-store'});var x=await r.text();var m=x.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)/);if(!m)throw 0;return +m[2].replace(/,/g,'')}
 async function unlock(){var u=new URL(location.href),k=u.searchParams.get('k');if(!k)return;u.searchParams.delete('k');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash);if(k==='off'){try{localStorage.removeItem(PFX+'owner');localStorage.removeItem(PFX+'ok')}catch(e){}return}try{if(await sha('tn:'+k)===H){s(PFX+'owner','1');s(PFX+'ok',k)}}catch(e){}}
 function owner(){return g(PFX+'owner')==='1'}
 var FSB='https://firestore.googleapis.com/v1/projects/'+FB.p+'/databases/(default)/documents',FDOC='projects/'+FB.p+'/databases/(default)/documents',W0=2969;
 function wn(t){return Math.floor(((t||Date.now())+9*36e5+3*864e5)/(7*864e5))}
 function md(d){return d.slice(5).replace('-','')}
 function finc(k){return fetch(FSB+':commit?key='+FB.k,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[{transform:{document:FDOC+'/vote/w'+wn()+'/o/'+k,fieldTransforms:[{fieldPath:'n',increment:{integerValue:'1'}}]}}]})}).catch(function(){})}
 async function fweek(w){var r=await fetch(FSB+'/vote/w'+w+'/o?pageSize=300&key='+FB.k,{cache:'no-store'});if(!r.ok)throw 0;var j=await r.json(),o={};(j.documents||[]).forEach(function(x){var k=x.name.split('/').pop();if(k.indexOf('gk')===0)o[k]=+(((x.fields||{}).n||{}).integerValue||0)});return o}
 function src(){var r=document.referrer||'';if(!r)return 'd';try{var h=new URL(r).hostname}catch(e){return 'o'}if(h===location.hostname)return '';if(/google\./.test(h))return 'g';if(/naver\./.test(h))return 'n';if(/daum\.|kakao/.test(h))return 'k';if(/youtube|dcinside|inven|arca|ruliweb|fmkorea|instagram|facebook|twitter|x\.com|t\.co/.test(h))return 's';return 'o'}
 var PG={home:'hm',start:'st',rewards:'rw',pc:'pc',now:'nw',classes:'cl','classes-test':'ct',systems:'sy',schedule:'sc',homework:'hw',enhance:'en',summon:'sm',daily:'dy',vote:'vt',faq:'fq',talk:'tk',backup:'bk',about:'ab',contact:'co',privacy:'pv',terms:'tm'};
 function count(){var d=kst(),k=md(d),pd=g(PFX+'vd'),pg=PG[document.body.getAttribute('data-page')]||'xx';finc('gkp'+k);finc('gkq'+pg);
  var sc=src();if(sc)finc('gks'+sc+k);
  if(pd===d)return;s(PFX+'vd',d);finc('gkv'+k);if(pd)finc('gkr'+k);
  hit('day-'+d).catch(function(){});hit('total').catch(function(){});if(pd)hit('ret-'+d).catch(function(){})}
 async function stats(){var d=kst(),k=md(d),yd=kst(Date.now()-864e5),yk=md(yd),cw=wn(),ws=[],tot=0,o={},oy={};for(var w=W0;w<=cw;w++)ws.push(w);var all=await Promise.all(ws.map(function(w){return fweek(w).catch(function(){return {}})}));
  all.forEach(function(x,i){for(var q in x){if(/^gkv\d{4}$/.test(q))tot+=x[q]}});o=all[all.length-1];oy=wn(Date.now()-864e5)===cw?o:(all[all.length-2]||{});
  var srcs={g:'구글',n:'네이버',k:'다음·카카오',s:'커뮤니티·SNS',d:'직접',o:'기타'},sl=[];for(var c in srcs){var v=o['gks'+c+k]||0;if(v)sl.push(srcs[c]+' '+v)}
  var inv={};for(var p in PG)inv[PG[p]]=p;var top=Object.keys(o).filter(function(q){return /^gkq/.test(q)}).sort(function(a,b){return o[b]-o[a]}).slice(0,3).map(function(q){return (inv[q.slice(3)]||q.slice(3))+' '+o[q]});
  return {v:o['gkv'+k]||0,r:o['gkr'+k]||0,p:o['gkp'+k]||0,yv:oy['gkv'+yk]||0,tot:tot,src:sl.join(' · '),top:top.join(' · ')}}
 async function draw(){var el=$('#ownerStat');if(!el){el=document.createElement('div');el.id='ownerStat';el.style.cssText='position:fixed;left:12px;bottom:84px;z-index:80;background:#141418f2;border:1px solid #d6b26e;border-radius:12px;padding:10px 14px;font:600 13px/1.6 Pretendard,system-ui,sans-serif;color:#efe8da;box-shadow:0 10px 30px #000a;cursor:pointer;max-width:320px';el.title='누르면 새로고침';el.onclick=draw;document.body.appendChild(el)}
  try{var x=await stats();el.innerHTML='<div style="font-size:11px;color:#d6b26e;letter-spacing:.06em">운영자만 보임 · 강호노트 · '+kst().slice(5).replace('-','/')+'</div>오늘 <b style="font-size:18px">'+x.v+'</b>명 · 다시 온 '+x.r+' · 페이지뷰 '+x.p+'<br>어제 '+x.yv+'명 · 누적 '+(x.tot+BASE0).toLocaleString()+'명'+(x.src?'<div style="font-size:12px;color:#bdb4a2">유입: '+x.src+'</div>':'')+(x.top?'<div style="font-size:12px;color:#bdb4a2">인기(이번 주): '+x.top+'</div>':'')}catch(e){el.innerHTML='<div style="font-size:11px;color:#d6b26e">운영자만 보임</div>집계 서버 응답 없음 · 눌러서 다시'}}
 var BASE0=72;window.ghStats=stats;
 if(/^(127\.|localhost)/.test(location.hostname))return;unlock().then(function(){owner()?draw():count()});
})();


/* ── 강화 시뮬레이터 ── */
(function(){var T=$('#enTable');if(!T)return;var E=D.enh||{},PR=E.presets||[];if(E.official)PR=[E.official].concat(PR);
 var st=ls('enh')||{};var rows,pk;
 function load(k){var p=PR.filter(function(x){return x.k===k})[0]||PR[0];pk=p.k;rows=(k==='custom'&&st.custom?st.custom:p.rows).map(function(r){return r.slice()});$('#enNote').textContent=p.src?'출처: '+p.src+(p.k==='orig'?' — 천상비M2 확률이 아닙니다. 계산기 사용 예시입니다.':''):'칸을 눌러 숫자를 바꾸세요. 성공·하락·초기화·파괴를 뺀 나머지는 자동으로 유지가 됩니다.'}
 var ps=$('#enPreset');ps.innerHTML=PR.map(function(p){return '<option value="'+p.k+'">'+esc(p.n)+'</option>'}).join('');
 try{var q=new URLSearchParams(location.search).get('t');if(q){st.custom=JSON.parse(atob(q));ls('enh',st);ps.value='custom'}}catch(e){}
 load(ps.value=st.k&&PR.some(function(p){return p.k===st.k})?st.k:ps.value);
 function fix(r){var o=r[0]+r[2]+r[3]+r[4];if(o>100){r[1]=0}else r[1]=+(100-o).toFixed(4);return r}
 function table(){T.tBodies[0].innerHTML=rows.map(function(r,i){fix(r);return '<tr><th class="num">+'+i+' → +'+(i+1)+'</th>'+[0,1,2,3,4,5].map(function(j){return '<td><input type="number" min="0" max="'+(j<5?100:9999)+'" step="0.01" data-i="'+i+'" data-j="'+j+'" value="'+r[j]+'" style="width:'+(j===5?64:70)+'px;min-height:38px;padding:0 6px'+(j===1?';opacity:.55" readonly tabindex="-1" title="자동 계산':'')+'"></td>'}).join('')+'</tr>'}).join('');
  var f=$('#enFrom'),t=$('#enTo'),fv=+f.value||0,tv=+t.value||rows.length;f.innerHTML=rows.map(function(_,i){return '<option value="'+i+'">+'+i+'</option>'}).join('');t.innerHTML=rows.map(function(_,i){return '<option value="'+(i+1)+'">+'+(i+1)+'</option>'}).join('');f.value=Math.min(fv,rows.length-1);t.value=Math.min(Math.max(tv,+f.value+1),rows.length);calc()}
 T.addEventListener('change',function(e){var x=e.target;if(!x.dataset.i)return;var v=Math.max(0,+x.value||0);rows[+x.dataset.i][+x.dataset.j]=v;if(pk!=='custom'){ps.value='custom';pk='custom'}st.custom=rows;st.k='custom';ls('enh',st);table()});
 ps.onchange=function(){load(ps.value);st.k=pk;ls('enh',st);table();reset()};
 $('#enAdd').onclick=function(){rows.push(rows[rows.length-1].slice());pk='custom';ps.value='custom';st.custom=rows;st.k='custom';ls('enh',st);table()};
 $('#enDel').onclick=function(){if(rows.length>1){rows.pop();pk='custom';ps.value='custom';st.custom=rows;st.k='custom';ls('enh',st);table()}};
 $('#enShare').onclick=function(){copy(location.origin+location.pathname+'?t='+btoa(JSON.stringify(rows)));toast('확률표 링크를 복사했어요')};
 ['#enFrom','#enTo','#enProt','#enProtCost'].forEach(function(s){$(s).addEventListener('change',function(){calc();reset()})});
 function P(i){var r=rows[i],pr=$('#enProt').checked;var s=r[0]/100,k=r[1]/100,d=r[2]/100,z=r[3]/100,x=r[4]/100;if(pr){k+=d+x;d=0;x=0}var tot=s+k+d+z+x||1;return {s:s/tot,k:k/tot,d:d/tot,z:z/tot,x:x/tot,c:r[5]+(pr?(+$('#enProtCost').value||0):0)}}
 function solve(from,to,val){/* val(i) = 한 번 누를 때 더하는 값. 상태 0..to-1 미지수, to=성공(0), 파괴=0 */var n=to,A=[],b=[];for(var i=0;i<n;i++){A.push(new Array(n).fill(0));b.push(0)}
  for(i=0;i<n;i++){var p=P(i);A[i][i]+=1;b[i]=val(i,p);if(i+1<n)A[i][i+1]-=p.s;A[i][i]-=p.k;if(i>0)A[i][i-1]-=p.d;else A[i][i]-=p.d;A[i][0]-=p.z}
  for(var c=0;c<n;c++){var m=c;for(var r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;var t=A[c];A[c]=A[m];A[m]=t;t=b[c];b[c]=b[m];b[m]=t;if(Math.abs(A[c][c])<1e-12)return null;for(r=0;r<n;r++){if(r===c)continue;var f=A[r][c]/A[c][c];if(!f)continue;for(var k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}
  return b.map(function(v,i){return v/A[i][i]})[from]}
 function okProb(from,to){var n=to,A=[],b=[];for(var i=0;i<n;i++){A.push(new Array(n).fill(0));b.push(0)}for(i=0;i<n;i++){var p=P(i);A[i][i]+=1;if(i+1<n)A[i][i+1]-=p.s;else b[i]+=p.s;A[i][i]-=p.k;if(i>0)A[i][i-1]-=p.d;else A[i][i]-=p.d;A[i][0]-=p.z}
  for(var c=0;c<n;c++){var m=c;for(var r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;var t=A[c];A[c]=A[m];A[m]=t;t=b[c];b[c]=b[m];b[m]=t;if(Math.abs(A[c][c])<1e-12)return 0;for(r=0;r<n;r++){if(r===c)continue;var f=A[r][c]/A[c][c];if(!f)continue;for(var k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}return b[from]/A[from][from]}
 function fmt(v){return v==null||!isFinite(v)?'∞':v>=1e6?(v/1e4).toFixed(0)+'만':v>=100?Math.round(v).toLocaleString():v.toFixed(1)}
 function one(i){var p=P(i),u=Math.random();if(u<p.s)return 's';u-=p.s;if(u<p.k)return 'k';u-=p.k;if(u<p.d)return 'd';u-=p.d;if(u<p.z)return 'z';return 'x'}
 function calc(){var f=+$('#enFrom').value,t=+$('#enTo').value;if(t<=f){t=f+1;$('#enTo').value=t}
  var ok=okProb(f,t),tr=solve(f,t,function(){return 1}),mt=solve(f,t,function(i,p){return p.c});
  $('#kTry').textContent=fmt(tr)+'회';$('#kOk').textContent=(ok*100).toFixed(ok>.999?1:2)+'%';$('#kMat').textContent=fmt(mt)+'개';$('#kBreak').textContent=((1-ok)*100).toFixed(2)+'%';
  var N=10000,res=[],brk=0,cap=200000;for(var n=0;n<N;n++){var lv=f,c=0;while(lv<t&&c<cap){var o=one(lv);c++;if(o==='s')lv++;else if(o==='d')lv=Math.max(0,lv-1);else if(o==='z')lv=0;else if(o==='x'){brk++;lv=-1;break}}if(lv>=t)res.push(c)}
  res.sort(function(a,b){return a-b});var q=function(x){return res.length?res[Math.min(res.length-1,Math.floor(res.length*x))]:'-'};
  var mx=res.length?res[res.length-1]:1,bins=8,w=Math.max(1,Math.ceil(q(.98)/bins)),h=new Array(bins).fill(0);res.forEach(function(v){h[Math.min(bins-1,Math.floor((v-1)/w))]++});var hm=Math.max.apply(null,h)||1;
  $('#enDist').innerHTML='<div class="row small" style="justify-content:space-between;margin-bottom:8px"><span>운 좋은 10% <b class="num">'+q(.1)+'회</b></span><span>보통 <b class="num">'+q(.5)+'회</b></span><span>운 나쁜 10% <b class="num">'+q(.9)+'회</b></span></div>'+
   h.map(function(v,i){return '<div class="row" style="gap:8px;flex-wrap:nowrap;margin:3px 0"><span class="num mute" style="width:84px;font-size:12px">'+(i*w+1)+'~'+(i===bins-1?'':(i+1)*w)+'회</span><div class="bar" style="flex:1;height:12px"><i style="width:'+(v/hm*100)+'%"></i></div><span class="num mute" style="width:42px;text-align:right;font-size:12px">'+(v/N*100).toFixed(1)+'%</span></div>'}).join('')+(brk?'<p class="small" style="color:#ff8a75;margin:8px 0 0">1만 번 중 '+brk.toLocaleString()+'번 파괴</p>':'')}
 var L={lv:0,c:0,m:0,auto:null};function reset(){if(L.auto){clearInterval(L.auto);L.auto=null;$('#enAuto').textContent='목표까지 자동'}L.lv=+$('#enFrom').value;L.c=0;L.m=0;$('#enLog').innerHTML='';ui()}
 function ui(){var b=$('#enLv');b.textContent=L.lv<0?'파괴':'+'+L.lv;b.style.color=L.lv<0?'#ff8a75':L.lv>=+$('#enTo').value?'var(--gold)':'';$('#enStat').textContent='시도 '+L.c.toLocaleString()+'회 · 재료 '+L.m.toLocaleString()+'개'}
 var NM={s:['성공','var(--jade)'],k:['유지','var(--mute)'],d:['하락','#ff8a75'],z:['초기화','#ff8a75'],x:['파괴','#ff5a43']};
 function hit(quiet){var t=+$('#enTo').value;if(L.lv<0||L.lv>=t)return false;var o=one(L.lv),from=L.lv;L.c++;L.m+=P(L.lv).c;if(o==='s')L.lv++;else if(o==='d')L.lv=Math.max(0,L.lv-1);else if(o==='z')L.lv=0;else if(o==='x')L.lv=-1;
  if(!quiet||o!=='k'){var lg=$('#enLog');lg.insertAdjacentHTML('afterbegin','<div><span class="num mute">'+L.c+'회</span> +'+from+' → <b style="color:'+NM[o][1]+'">'+NM[o][0]+'</b>'+(L.lv>=0?' (+'+L.lv+')':'')+'</div>');if(lg.children.length>60)lg.lastChild.remove()}
  ui();var b=$('#enLv');b.animate&&b.animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:220});
  if(L.lv>=t){burst();toast('+'+t+' 달성! '+L.c+'번 만에 🎉');return false}if(L.lv<0){toast('장비가 파괴됐어요…');return false}return true}
 $('#enTry').onclick=function(){if(L.lv<0||L.lv>=+$('#enTo').value)reset();hit()};
 $('#enReset').onclick=reset;
 $('#enAuto').onclick=function(){if(L.auto){clearInterval(L.auto);L.auto=null;this.textContent='목표까지 자동';return}if(L.lv<0||L.lv>=+$('#enTo').value)reset();var me=this;me.textContent='멈추기';L.auto=setInterval(function(){for(var i=0;i<3;i++)if(!hit(true)){clearInterval(L.auto);L.auto=null;me.textContent='목표까지 자동';break}},60)};
 table();reset();
})();

/* ── 소환 계산기 ── */
(function(){var Pn=$('#smP');if(!Pn)return;var S=ls('summon')||{};['smP','smN','smK'].forEach(function(k){if(S[k])$('#'+k).value=S[k]});
 function lnC(n,k){var s=0;for(var i=1;i<=k;i++)s+=Math.log(n-k+i)-Math.log(i);return s}
 function atLeast(n,p,k){if(k<=0)return 1;if(p<=0)return 0;if(p>=1)return n>=k?1:0;var s=0;for(var i=0;i<k&&i<=n;i++)s+=Math.exp(lnC(n,i)+i*Math.log(p)+(n-i)*Math.log(1-p));return Math.max(0,1-s)}
 function pct(x){return x>=.9999?'99.99%+':(x*100).toFixed(x<.01?3:1)+'%'}
 function calc(){var p=Math.min(1,Math.max(0,(+Pn.value||0)/100)),n=Math.max(1,Math.floor(+$('#smN').value||1)),k=Math.max(1,Math.floor(+$('#smK').value||1));S={smP:Pn.value,smN:n,smK:k};ls('summon',S);
  $('#sm1').textContent=pct(1-Math.pow(1-p,n));$('#smKk').textContent=pct(atLeast(n,p,k));$('#smE').textContent=(n*p).toFixed(n*p<10?2:0)+'개';$('#sm50').textContent=p>0?Math.ceil(Math.log(.5)/Math.log(1-p)).toLocaleString()+'회':'∞';
  var marks=[11,55,110,220,550,1100];$('#smBars').innerHTML='<div class="small mute" style="margin-bottom:6px">횟수별 1개 이상 나올 확률</div>'+marks.map(function(m){var v=1-Math.pow(1-p,m);return '<div class="row" style="gap:8px;flex-wrap:nowrap;margin:4px 0"><span class="num mute" style="width:56px;font-size:12.5px">'+m+'회</span><div class="bar j" style="flex:1;height:12px"><i style="width:'+v*100+'%"></i></div><span class="num" style="width:62px;text-align:right;font-size:12.5px">'+pct(v)+'</span></div>'}).join('')}
 ['#smP','#smN','#smK'].forEach(function(s){$(s).addEventListener('input',calc)});$$('[data-n]').forEach(function(b){b.onclick=function(){$('#smN').value=b.dataset.n;calc()}});
 $('#smRoll').onclick=function(){var p=(+Pn.value||0)/100,n=Math.floor(+$('#smN').value||1),got=[];for(var i=1;i<=n;i++)if(Math.random()<p)got.push(i);$('#smOut').innerHTML=got.length?'<b style="color:var(--gold)">'+got.length+'개</b> 나왔어요 · 첫 등장 '+got[0]+'번째':'<b style="color:#ff8a75">0개</b> — '+n+'번 모두 꽝';if(got.length){burst()}};
 var MINE=[['r_pre','사전예약 · 11회 소환권 상자',11],['r_store','스토어 사전예약 · 팔괘 11회 소환권',11]];
 function mine(){$('#smMine').innerHTML=MINE.map(function(m){return chkHTML(m[0],m[1],'+'+m[2]+'회')}).join('');var t=MINE.filter(function(m){return isDone(m[0])}).reduce(function(a,m){return a+m[2]},0);$('#smMineN').textContent=t+'회';$('#smMineN').dataset.n=t}
 document.addEventListener('click',function(e){if(e.target.closest('#smMine .chk'))setTimeout(mine,0)});$('#smMineN').onclick=function(){var t=+this.dataset.n;if(t){$('#smN').value=t;calc()}};
 mine();calc();
})();

/* ── 첫 화면 업데이트 기록 (최근 3일) ── */
(function(){var B=$('#chg');if(!B)return;var lim=kst(now()-2*864e5),L=(D.chg||[]).filter(function(c){return c.d>=lim}).slice(0,8);if(!L.length){B.closest('section').style.display='none';return}
 B.innerHTML=L.map(function(c){return '<li><span class="tag '+(c.d===kst()?'r':'')+'">'+(c.d===kst()?'오늘':c.d.slice(5).replace('-','/'))+'</span> '+(c.l?'<a href="'+esc(c.l)+'">'+esc(c.t)+'</a>':esc(c.t))+'</li>'}).join('')})();

/* ── 시작 ── */
$$('[data-list]').forEach(hydrateList);refresh();ach();
var cur=location.pathname,HOME=(window.PREFIX||'')+'/';$$('.ddm a,.drawer a,.tabbar a').forEach(function(a){var h=a.getAttribute('href');if(h===cur||(h!==HOME&&h!=='#'&&cur.indexOf(h)===0)){a.classList.add('on');var dd=a.closest('.dd');if(dd)dd.classList.add('on')}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(function(){});

/* 폰 달력에 알림 넣기 (.ics + 구글 캘린더) */
(function(){var B=document.getElementById('cal');if(!B)return;var T=D.t;
 var EV=[{id:'pc',n:'캐릭터 · 방파 사전 생성',s:T.precreate,m:60,d:'이름 선점 · 방파 개설. 보상: 환영술 소환권 · 팔괘 소환권'},{id:'pr',n:'사전예약 마감 3시간 전',s:'2026-12-07T21:00:00+09:00',m:179,d:'7일 자정 마감. 아직 안 했다면 공식 + 스토어 사전예약 둘 다'},{id:'ln',n:'정식 출시',s:T.launch,m:60,d:'사전예약 쿠폰 문자 확인 · 우편함 비우기'}];
 function z(iso,add){return new Date(new Date(iso).getTime()+(add||0)*6e4).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'')}
 function ics(list){var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ganghonote//KO','CALSCALE:GREGORIAN'];list.forEach(function(e){L.push('BEGIN:VEVENT','UID:'+e.id+'-cheonsangbim2@ganghonote.com','DTSTAMP:'+z(new Date().toISOString()),'DTSTART:'+z(e.s),'DTEND:'+z(e.s,e.m),'SUMMARY:천상비M2 '+e.n,'DESCRIPTION:'+e.d+' — ganghonote.com','BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:천상비M2 '+e.n+' 30분 전','END:VALARM','END:VEVENT')});L.push('END:VCALENDAR');return L.join('\r\n')}
 function dl(list,name){var b=new Blob([ics(list)],{type:'text/calendar;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);ls('cal',1);toast('달력 파일을 열면 일정이 추가돼요')}
 function g(e){return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('천상비M2 '+e.n)+'&dates='+z(e.s)+'/'+z(e.s,e.m)+'&details='+encodeURIComponent(e.d+' — ganghonote.com')}
 var t=Date.now(),live=EV.filter(function(e){return new Date(e.s).getTime()+e.m*6e4>t});
 if(!live.length){B.innerHTML='<p class="small mute">출시 일정이 모두 지났습니다.</p>';return}
 B.innerHTML=live.map(function(e){return '<div class="calr"><div class="calt"><b>'+esc(e.n)+'</b><small>'+esc(fmtKst(e.s))+' · '+dday(e.s)+'</small></div><div class="calb"><button type="button" class="btn sm" data-ics="'+e.id+'">달력 파일</button><a class="btn sm ghost" target="_blank" rel="noopener" href="'+g(e)+'">구글 캘린더</a></div></div>'}).join('')+(live.length>1?'<button type="button" class="btn gold calall" data-ics="all">'+live.length+'개 한 번에 넣기</button>':'');
 B.addEventListener('click',function(e){var b=e.target.closest('[data-ics]');if(!b)return;var k=b.dataset.ics;dl(k==='all'?live:live.filter(function(x){return x.id===k}),k==='all'?'cheonsangbim2-schedule.ics':'cheonsangbim2-'+k+'.ics');burst()})})();

/* ── 무협 닉네임 짓기 ── */
(function(){var L=$('#nmList');if(!L)return;
 var SUR=['남궁','모용','제갈','사마','독고','황보','상관','동방','서문','백','이','장','한','진','위','당','초','운','엽','유','하','설','연','조','적'];
 var GN=['천','운','무','현','휘','율','청','진','소','월','결','영','강','호','류','담','성','광','준','하','승','태','검','풍','혁','우','도','명','석','건'];
 var GF=['설','연','화','하','린','소','영','월','아','은','란','서','향','교','희','주','비','초','령','유'];
 var SA1=['혈','마','귀','흑','야','독','패','살','광','염','사','명'];
 var SA2=['랑','혼','영','귀','살','왕','패','검','수','마','천','룡','호','객'];
 var HO1=['무영','비월','일검','천풍','청운','적룡','백야','유성','낙화','파천','추풍','한설','섬광','고월','풍운','철혈','무진','천하','은월','태허'];
 var HO2=['검객','도객','협','신검','선자','광인','공자','검','도','창','권','랑','객','수','왕','선'];
 var st='jeong',seen={};
 function r(a){return a[Math.floor(Math.random()*a.length)]}
 function one(){switch(st){
  case 'jeong':return r(SUR)+r(GN)+(Math.random()<.55?r(GN):'');
  case 'sa':return Math.random()<.5?r(SA1)+r(SA2):r(SA1)+r(SA1)+r(SA2);
  case 'ho':return r(HO1)+r(HO2);
  case 'yeo':return r(SUR)+r(GF)+(Math.random()<.6?r(GF):'');
  default:return r(GN.concat(GF))+r(GN.concat(GF,SA2));}}
 function gen(){var mx=+$('#nmLen').value,has=$('#nmHas').value.replace(/[^가-힣]/g,'').slice(0,2),o=[],t=0;
  while(o.length<12&&t<4000){t++;var n=one();if(has&&n.indexOf(has)<0){var k=Math.floor(Math.random()*(n.length+1));n=Math.random()<.5?has+n.slice(has.length):n.slice(0,n.length-has.length)+has;}
   if(n.length<2||n.length>mx||o.indexOf(n)>=0||/(.)\1/.test(n))continue;o.push(n)}
  L.innerHTML=o.map(function(n){return '<div class="nm"><button type="button" class="nmn" data-c="'+esc(n)+'">'+esc(n)+'</button><button type="button" class="nms'+(F().indexOf(n)>=0?' on':'')+'" data-f="'+esc(n)+'" aria-label="'+esc(n)+' 후보에 담기">'+(F().indexOf(n)>=0?'★':'☆')+'</button></div>'}).join('');
  var g=ls('nmGen')||0;ls('nmGen',g+1)}
 function F(){return ls('nmFav')||[]}
 function fav(){var f=F(),b=$('#nmFav');$('#nmCnt').textContent=f.length;$('#nmEmpty').style.display=f.length?'none':'';
  b.innerHTML=f.map(function(n,i){return '<li><b class="serif">'+esc(n)+'</b><span><button type="button" class="btn sm ghost" data-c="'+esc(n)+'">복사</button>'+(i?'<button type="button" class="btn sm ghost" data-up="'+i+'" aria-label="위로">▲</button>':'')+'<button type="button" class="btn sm ghost" data-rm="'+i+'" aria-label="빼기">✕</button></span></li>'}).join('')}
 document.addEventListener('click',function(e){var b=e.target.closest('[data-c],[data-f],[data-up],[data-rm],#nmStyle button');if(!b)return;
  if(b.dataset.s){st=b.dataset.s;$$('#nmStyle button').forEach(function(x){x.classList.toggle('on',x===b)});gen();return}
  if(b.dataset.c){copy(b.dataset.c);toast('「'+b.dataset.c+'」 복사했어요');return}
  var f=F();
  if(b.dataset.f){var n=b.dataset.f,i=f.indexOf(n);if(i>=0){f.splice(i,1);b.classList.remove('on');b.textContent='☆'}else{if(f.length>=20)return toast('후보는 20개까지예요');f.push(n);b.classList.add('on');b.textContent='★';if(f.length===4){burst();toast('🎉 후보 4개 완성! 사전 생성 준비 끝')}else toast('「'+n+'」 '+f.length+'순위로 담았어요')}ls('nmFav',f);fav();return}
  if(b.dataset.up){var j=+b.dataset.up,t=f[j-1];f[j-1]=f[j];f[j]=t;ls('nmFav',f);fav();return}
  if(b.dataset.rm){f.splice(+b.dataset.rm,1);ls('nmFav',f);fav();gen();return}});
 $('#nmGo').onclick=gen;$('#nmLen').onchange=gen;
 $('#nmCopyAll').onclick=function(){var f=F();if(!f.length)return toast('담은 후보가 없어요');copy(f.map(function(n,i){return (i+1)+'. '+n}).join('\n'));toast('후보 '+f.length+'개 복사했어요')};
 gen();fav()})();
})();
