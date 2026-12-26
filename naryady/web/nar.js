(function(){
var $=function(i){return document.getElementById(i)};
var MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
var MNp=['январе','феврале','марте','апреле','мае','июне','июле','августе','сентябре','октябре','ноябре','декабре'];
var MNr=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function monr(k){return MNr[+k.slice(5)-1]+' '+k.slice(0,4)}
var MNg=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
var SEED=__SEED__;
var D=ST.get('nar',null);
var hadSavedOrders=!!(D && D.parts);
if(!D||!D.parts){D=JSON.parse(JSON.stringify(SEED));ST.set('nar',D)}if(!D.m)D.m={};if(D.premMs===undefined)D.premMs=90;if(D.msK===undefined)D.msK=0.8;
var pad=function(n){return (n<10?'0':'')+n},now=new Date(),curK=now.getFullYear()+'-'+pad(now.getMonth()+1);
var MK=curK,HALF=(function(){var h=ST.get('narHalf',null);return h==='a'||h==='p'?h:(now.getDate()<=15?'a':'p')})(),ONLY=false,HN={a:'Аванс',p:'Получка'};
function sv(){
  ST.set('nar',D);
  if (window.Android && Android.financeStatus) syncSavedOrders(true);
}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(v){var x=parseFloat(String(v).replace(/\s/g,'').replace(',','.'));return isNaN(x)?null:x}
function shift(k,n){var y=+k.slice(0,4),m=+k.slice(5)-1+n;y+=Math.floor(m/12);m=((m%12)+12)%12;return y+'-'+pad(m+1)}
function mon(k){return MN[+k.slice(5)-1]+' '+k.slice(0,4)}
function monl(k){return MNg[+k.slice(5)-1]}
function rub(v){return (Math.round(v*100)/100).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₽'}
function qs(v){return String(Math.round(v*1000)/1000).replace('.',',')}
function P(id){for(var i=0;i<D.parts.length;i++)if(D.parts[i].id===id)return D.parts[i];return null}
function fixed(p){return p.fx!==null&&p.fx!==undefined&&p.fx!==''}
function base(p){return fixed(p)?+p.fx:(+p.b||0)*D.coef}
function mult(p,k){var f=1;(D.raises||[]).forEach(function(r){if(r.f<=k&&r.f>(p.k||''))f*=1+r.pct/100});return f}
function price(p,k){return base(p)*mult(p,k||MK)}
function fac(p){return p.ms?+D.msK:1}
function M(k,make){if(!D.m[k]&&make)D.m[k]={a:{},p:{}};var m=D.m[k];if(m){m.a=m.a||{};m.p=m.p||{}}return m}
function bv(x){return x&&typeof x==='object'?+x.n||0:+x||0}
function bm(x){return !!(x&&typeof x==='object'&&x.ms)}
function bd(x){return x&&typeof x==='object'?x.d||null:null}
function today(){var t=new Date();return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())}
var DAY=today();
function dshift(d,n){var t=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())}
function dlabel(d){if(d===today())return 'Сегодня';if(d===dshift(today(),-1))return 'Вчера';var s=(+d.slice(8,10))+' '+MNr[+d.slice(5,7)-1].split(' ')[0];return d.slice(0,4)===today().slice(0,4)?s:s+' '+d.slice(0,4)}
var ICS={day:['#1D9E75','<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],adv:['#378ADD','<path d="M12 3v18"/><path d="M16 7.5c0-1.7-1.8-2.5-4-2.5s-4 .9-4 2.6c0 3.8 8 1.9 8 5.8 0 1.8-1.8 2.6-4 2.6s-4-.8-4-2.5"/>'],pay:['#7F77DD','<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14.5" r="1.3"/>'],mon:['#5F6B76','<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4v2h6V4M9 11h6M9 15h4"/>'],prem:['#D85A30','<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M12 9v11M4 13h16M12 9c-1.5-4-6-4-5-1 .6 1 3 1 5 1zm0 0c1.5-4 6-4 5-1-.6 1-3 1-5 1z"/>'],prev:['#C08A1E','<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8"/>'],sum:['#2E8B57','<path d="M17 5H7l5 7-5 7h10"/>']};
function ic(k){var x=ICS[k];return '<span class="ic" style="background:'+x[0]+'"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+x[1]+'</svg></span>'}
function partEarn(k,id){var p=P(id),m=M(k),t=1-D.tax/100,s=0;if(!p||!m)return 0;['a','p'].forEach(function(h){(m[h][id]||[]).forEach(function(x){s+=price(p,k)*bv(x)*(bm(x)?+D.msK:1)*t*(1+(bm(x)?D.premMs:D.prem)/100)})});return s}
function dayEarn(day){var t=1-D.tax/100,r={n:0,c:0};Object.keys(D.m).forEach(function(k){var m=M(k);['a','p'].forEach(function(h){for(var id in m[h]){var p=P(id);if(!p)continue;m[h][id].forEach(function(x){if(bd(x)!==day)return;var g=price(p,k)*bv(x)*(bm(x)?+D.msK:1)*t;r.n+=g*(1+(bm(x)?D.premMs:D.prem)/100);r.c+=bv(x)})}})});return r}
function sum(a){var s=0;(a||[]).forEach(function(x){s+=bv(x)});return s}
function sumM(a,ms){var s=0;(a||[]).forEach(function(x){if(bm(x)===ms)s+=bv(x)});return s}
function bgross(p,a,k){var s=0;(a||[]).forEach(function(x){s+=price(p,k)*bv(x)*(bm(x)?+D.msK:1)});return s}
if(!D.bm){D.parts.forEach(function(p){if(!p.ms)return;Object.keys(D.m).forEach(function(k){['a','p'].forEach(function(h){var a=D.m[k][h]&&D.m[k][h][p.id];if(a)D.m[k][h][p.id]=a.map(function(x){return bm(x)?x:{n:bv(x),ms:1}})})})});D.bm=1;ST.set('nar',D)}
function q(k,h,id){var m=M(k);return m?sum(m[h][id]):0}
function gross(k,h){var m=M(k),s=0;if(!m)return 0;for(var id in m[h]){var p=P(id);if(p)s+=bgross(p,m[h][id],k)}return s}
function cnt(k,h){var m=M(k),s=0;if(!m)return 0;for(var id in m[h])if(P(id))s+=sum(m[h][id]);return s}
function has(k){return cnt(k,'a')+cnt(k,'p')>0}
function calc(k){var t=1-D.tax/100,r={ga:0,gp:0,pr:0,prm:0},m=M(k);if(m)['a','p'].forEach(function(h){for(var id in m[h]){var p=P(id);if(!p)continue;m[h][id].forEach(function(x){var g=price(p,k)*bv(x)*(bm(x)?+D.msK:1),pr=g*t*(bm(x)?D.premMs:D.prem)/100;r['g'+h]+=g;r.pr+=pr;if(bm(x))r.prm+=pr})}});r.na=r.ga*t;r.np=r.gp*t;r.g=r.ga+r.gp;r.n=r.na+r.np;return r}
function prevPrem(k){var m=M(k);if(m&&m.ppo!==null&&m.ppo!==undefined)return {v:+m.ppo,man:1};var pk=shift(k,-1);return {v:has(pk)?calc(pk).pr:0,man:0}}
/* ---------- render ---------- */
function render(){$('nMon').textContent=mon(MK);var c=calc(MK),pp=prevPrem(MK),tot=c.n+pp.v,pk=shift(MK,-1),nk=shift(MK,1);
numTo($('nTot'),tot,'tot');$('nTotSub').textContent='наряды '+rub(c.n)+' + премия за '+monl(pk)+' '+rub(pp.v);
var cell=function(t,v,s,cls,k){return '<div'+(cls?' class="'+cls+'"':'')+'><small>'+(k?ic(k):'')+t+'</small><b>'+v+'</b>'+(s?'<i>'+s+'</i>':'')+'</div>'};
var td=dayEarn(DAY),isT=DAY===today();
$('nGr').innerHTML='<div class="acc wide dayc"><small>'+ic('day')+'Заработок за день</small><div class="dnav"><button id="dPrev" aria-label="Предыдущий день">‹</button><label class="dlb"><span>'+dlabel(DAY)+'</span><input type="date" id="dPick" value="'+DAY+'"></label><button id="dNext" aria-label="Следующий день"'+(isT?' disabled':'')+'>›</button></div><b id="dEarn">'+rub(NV.day===undefined?td.n:NV.day)+'</b><i>'+(td.c>0?'после налога, с премией · '+qs(td.c)+' шт':'после налога, с премией · '+(isT?'сегодня':'в этот день')+' ничего не записано')+(isT?'':' · новые партии пишутся на этот день')+'</i><button class="p dayl" id="dList">'+(td.c>0?'Записи за день — изменить или добавить':'Записать в этот день из нарядов')+'</button></div>'+cell('Аванс',rub(c.ga),'чистыми '+rub(c.na),'','adv')+cell('Получка',rub(c.gp),'чистыми '+rub(c.np),'','pay')+
cell('Наряды за месяц',rub(c.g),'после налога '+rub(c.n),'','mon')+cell('Премия за этот месяц',rub(c.pr),'придёт в '+MNp[+nk.slice(5)-1]+(c.prm>0?' · из неё многостаночка '+rub(c.prm):''),'acc','prem')+
'<div><small>'+ic('prev')+'Премия за '+monl(pk)+'</small><b>'+rub(pp.v)+'</b><i>'+(pp.man?'вписана вручную':'из нарядов за '+monl(pk))+' · <button class="lnk" id="nPPed">изменить</button></i></div>'+
cell('Наряды + премия',rub(c.n+c.pr),'после налога, этого месяца','','sum');
numTo($('dEarn'),td.n,'day');$('dList').onclick=openDay;$('dPrev').onclick=function(){DAY=dshift(DAY,-1);render()};$('dNext').onclick=function(){if(DAY<today()){DAY=dshift(DAY,1);render()}};$('dPick').onchange=function(){if(this.value){DAY=this.value>today()?today():this.value;render()}};
$('nPPed').onclick=openPP;renderRaises();
[].forEach.call($('nHalf').children,function(b){b.classList.toggle('on',b.dataset.h===HALF)});$('nOnly').classList.toggle('on',ONLY);$('nOnly').classList.toggle('p',ONLY);
$('nCoef').value=String(D.coef).replace('.',',');$('nTax').value=String(D.tax).replace('.',',');$('nPrem').value=String(D.prem).replace('.',',');$('nPremMs').value=String(D.premMs).replace('.',',');$('nMsK').value=String(D.msK).replace('.',',');
list()}
function list(){var la=LANIM;LANIM=0;var f=String($('nQ').value||'').trim().toLowerCase(),L=D.parts.filter(function(p){var t=(p.dw+' '+p.nm).toLowerCase();if(f&&t.indexOf(f)<0)return false;if(ONLY&&q(MK,'a',p.id)+q(MK,'p',p.id)<=0)return false;return true});
L=L.map(function(p,i){return {p:p,i:i,f:p.fav||0,o:q(MK,HALF,p.id)>0?0:p.fav?1:2}}).sort(function(a,b){return a.o-b.o||(a.f?0:1)-(b.f?0:1)||(a.f&&b.f?a.f-b.f:0)||a.i-b.i});
$('nList').innerHTML=L.length?L.map(function(x){var p=x.p,n=q(MK,HALF,p.id),o=q(MK,HALF==='a'?'p':'a',p.id);
return '<div class="nr'+(n>0?' has':'')+(p.fav?' fav':'')+'" data-pid="'+p.id+'"><button class="fv" data-fv="1" aria-label="'+(p.fav?'Убрать из избранного':'В избранное')+'"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/></svg></button><div class="t"><b>'+esc(p.dw||'без номера')+'</b><small>'+(p.nm?esc(p.nm)+' · ':'')+'<em>'+rub(price(p))+'</em>'+(hasMs(p)?' · <em class="ms">МС</em>':'')+(p.dr&&p.dr.length?' · <span class="clip" aria-label="есть чертёж">📎'+(p.dr.length>1?p.dr.length:'')+'</span>':'')+(o>0?' · '+(HALF==='a'?'получка ':'аванс ')+qs(o):'')+'</small>'+(n+o>0?'<small class="earn">заработано '+rub(partEarn(MK,p.id))+'</small>':'')+'</div><div class="nq"><button data-d="-1" aria-label="Минус">−</button><span class="'+(n>0?'':'z')+'">'+qs(n)+'</span><button data-d="1" aria-label="Плюс">+</button></div></div>'}).join(''):'<div class="s" style="padding:12px 4px">'+(!D.parts.length?'Деталей пока нет — добавьте первую зелёной кнопкой «+» справа от поиска':ONLY?'В этом месяце на '+HN[HALF].toLowerCase()+' ещё ничего не записано':'Ничего не найдено')+'</div>';if(la&&!RM)[].forEach.call($('nList').children,function(r,i){if(i<14)anim(r,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,delay:i*28,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})})}
/* quick ± changes the last batch of the current half */
function hasMs(p){var m=M(MK);if(m&&['a','p'].some(function(h){return (m[h][p.id]||[]).some(bm)}))return true;return !!p.ms}
function bump(id,d){var m=M(MK,1),a=m[HALF][id]=m[HALF][id]||[],p=P(id),ms=!!(p&&p.ms),L=a[a.length-1];if(d>0&&!(L&&bd(L)===DAY&&bm(L)===ms)){var nb={n:1,d:DAY};if(ms)nb.ms=1;a.push(nb)}else{if(!a.length)return;var i=a.length-1;if(typeof a[i]==='object')a[i].n+=d;else a[i]+=d;if(bv(a[i])<=0)a.pop()}if(!a.length)delete m[HALF][id];sv();render()}
/* ---------- sheets ---------- */
var SH=null,MSNEW={id:null,on:false};
var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),LANIM=1,NV={};
function anim(el,kf,o){if(RM||!el||!el.animate)return;try{el.animate(kf,o)}catch(e){}}
function numTo(el,v,key){if(!el)return;var from=NV[key];NV[key]=v;if(RM||from===undefined||Math.abs(from-v)<0.005){el.textContent=rub(v);return}var t0=null,d=Math.min(700,250+Math.abs(v-from)/40);el._tk=(el._tk||0)+1;var tk=el._tk;var step=function(ts){if(tk!==el._tk)return;if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/d),e=1-Math.pow(1-k,3);el.textContent=rub(from+(v-from)*e);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
function sheet(html){var old=$('nSheet'),obg=$('nSheetBg');if(old&&old.classList.contains('shOut')){old.remove();if(obg)obg.remove();old=null;obg=null}var re=!!old;if(old){var sb0=$('nSetBox');if(sb0&&old.contains(sb0))$('nSetHold').appendChild(sb0);old.remove()}
var bg=obg||document.createElement('div');bg.id='nSheetBg';var s=document.createElement('div');s.id='nSheet';if(re)s.className='re';s.innerHTML='<div class="grab"></div>'+html;bg.onclick=close;if(!obg)document.body.appendChild(bg);document.body.appendChild(s);SH=s;var sc=old?old.scrollTop:0;if(sc)s.scrollTop=sc;return s}
function close(){var s=$('nSheet'),bg=$('nSheetBg');SH=null;if(!s&&!bg)return;if(s&&s.classList.contains('shOut'))return;var fin=function(){var sb=$('nSetBox');if(sb&&sb.parentNode!==$('nSetHold'))$('nSetHold').appendChild(sb);if(s)s.remove();if(bg)bg.remove()};
if(RM){fin();return}if(s)s.classList.add('shOut');if(bg)bg.classList.add('shOut');setTimeout(fin,230)}
function favGrp(id){var dn=function(x){return q(MK,HALF,x.id)>0};var me=P(id);return D.parts.filter(function(x){return x.fav&&dn(x)===dn(me)}).sort(function(a,b){return a.fav-b.fav})}
function favMove(id,d){var g=favGrp(id),i=g.findIndex(function(x){return x.id===id}),j=i+d;if(i<0||j<0||j>=g.length)return;var pos=flipPos(),a=g[i],b=g[j],t=a.fav;a.fav=b.fav;b.fav=t;if(a.fav===b.fav)a.fav+=d;sv();render();flipRun(pos);openPart(id)}
function flipPos(){var pos={};[].forEach.call($('nList').children,function(r){if(r.dataset.pid)pos[r.dataset.pid]=r.getBoundingClientRect().top});return pos}
function flipRun(pos){[].forEach.call($('nList').children,function(r){var o=pos[r.dataset.pid];if(o===undefined)return;var dy=o-r.getBoundingClientRect().top;if(Math.abs(dy)>1)anim(r,[{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'})})}
function favToggle(id,keep){var p=P(id);if(!p)return;var pos=flipPos();
if(p.fav)delete p.fav;else{var mx=0;D.parts.forEach(function(x){if(x.fav>mx)mx=x.fav});p.fav=Math.max(Date.now(),mx+1)}sv();render();if(keep)openPart(id);
flipRun(pos);
var nr=$('nList').querySelector('.nr[data-pid="'+id+'"] .fv svg');if(nr&&p.fav)anim(nr,[{transform:'scale(.4) rotate(-90deg)'},{transform:'scale(1.35) rotate(15deg)'},{transform:'none'}],{duration:450,easing:'cubic-bezier(.3,1.5,.5,1)'})}
function openPart(id){var p=P(id);if(!p)return;
if(MSNEW.id!==id)MSNEW={id:id,on:!!p.ms};
var blk=function(h){var a=(M(MK)||{a:{},p:{}})[h][id]||[],n=sum(a),nm=sumM(a,true);return '<div class="nbk'+(h===HALF?' cur':'')+'"><div class="tt"><b>'+HN[h]+'</b><span>'+qs(n)+' шт'+(nm>0?' (МС '+qs(nm)+')':'')+' · '+rub(bgross(p,a))+'</span></div>'+(a.length?'<div class="nbat">'+a.map(function(v,i){return '<span'+(bm(v)?' class="ms"':'')+'><button class="tg" data-tg="'+h+':'+i+'" title="Нажмите, чтобы переключить многостаночку">'+qs(bv(v))+(bm(v)?' МС':'')+'</button><button data-del="'+h+':'+i+'" aria-label="Убрать">✕</button></span>'}).join('')+'</div>':'')+'<div class="nadd"><label class="f"><span>Добавить</span><input id="nIn_'+h+'" inputmode="decimal" placeholder="шт"></label><button class="p" data-add="'+h+'">+</button></div></div>'};
var s=sheet('<div class="hd"><div><b>'+esc(p.dw||'без номера')+'</b><small>'+esc(p.nm||'')+'</small><small>'+(fixed(p)?'конечная цена '+rub(price(p))+' (своя)':'цена '+String(p.b||0).replace('.',',')+' × '+String(D.coef).replace('.',',')+' = '+rub(base(p))+(mult(p,MK)!==1?' → с повышением '+rub(price(p)):''))+'</small><small class="earn">заработано за '+monl(MK)+': '+rub(partEarn(MK,id))+' (после налога, с премией)</small></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div>'+(function(){if(!p.fav)return '<button class="fvb" id="nFv"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/></svg>В избранное — закрепить наверху</button>';var g=favGrp(id),i=g.findIndex(function(x){return x.id===id});return '<div class="fvbar"><span><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/></svg>В избранном'+(g.length>1?' · '+(i+1)+' из '+g.length:'')+'</span><button id="nFvU" aria-label="Выше"'+(i<=0?' disabled':'')+'>↑</button><button id="nFvD" aria-label="Ниже"'+(i>=g.length-1?' disabled':'')+'>↓</button><button id="nFv" aria-label="Убрать из избранного">✕</button></div>'})()+'<label class="sw"><span>Многостаночка<small>для новых партий: сумма ×'+String(D.msK).replace('.',',')+', премия '+D.premMs+'%</small></span><input type="checkbox" id="nMsNew"'+(MSNEW.on?' checked':'')+'><i></i></label>'+blk('a')+blk('p')+drBlock(p)+'<div class="s">Количество за '+mon(MK).toLowerCase()+'. Каждое добавление — отдельная партия: нажмите на партию, чтобы отметить или снять «МС», лишнюю уберите крестиком.</div><div class="row" style="margin:0"><button id="nEd">Изменить деталь</button></div>');
$('nX').onclick=close;$('nEd').onclick=function(){openForm(id)};$('nFv').onclick=function(){favToggle(id,1)};if($('nFvU')){$('nFvU').onclick=function(){favMove(id,-1)};$('nFvD').onclick=function(){favMove(id,1)}}$('nMsNew').onchange=function(){MSNEW.on=this.checked};
s.addEventListener('click',function(e){var th=e.target.closest('[data-dr]');if(th){view(id,th.dataset.dr);return}var b=e.target.closest('button');if(!b)return;
if(b.dataset.add){var h=b.dataset.add,v=num($('nIn_'+h).value);if(!(v>0))return;var m=M(MK,1);var nb={n:v,d:DAY};if(MSNEW.on)nb.ms=1;(m[h][id]=m[h][id]||[]).push(nb);sv();render();openPart(id)}
if(b.dataset.tg){var tp=b.dataset.tg.split(':'),mt=M(MK,1),at=mt[tp[0]][id]||[],x=at[+tp[1]];var o=x&&typeof x==='object'?x:{n:bv(x)};if(o.ms)delete o.ms;else o.ms=1;at[+tp[1]]=o;sv();render();openPart(id)}
if(b.dataset.del){var hp=b.dataset.del.split(':'),m2=M(MK,1),a=m2[hp[0]][id]||[];a.splice(+hp[1],1);if(!a.length)delete m2[hp[0]][id];sv();render();openPart(id)}});
$('drIn').onchange=function(){var fl=[].slice.call(this.files);this.value='';addDrawings(id,fl)};
['a','p'].forEach(function(h){$('nIn_'+h).addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();s.querySelector('[data-add="'+h+'"]').click()}})})}
function openForm(id){var p=id?P(id):{dw:'',nm:'',b:'',fx:null},fx=fixed(p);
var s=sheet('<div class="hd"><div><b>'+(id?'Изменить деталь':'Новая деталь')+'</b></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div>'+
'<label class="f txt"><span>№ по чертежу</span><input id="fDw" value="'+esc(p.dw)+'" placeholder="170.0206-41"></label>'+
'<label class="f txt"><span>Название</span><input id="fNm" value="'+esc(p.nm)+'" placeholder="для себя"></label>'+
'<label class="f"><span>Цена</span><input id="fB" inputmode="decimal" value="'+(p.b===null||p.b===undefined?'':String(p.b).replace('.',','))+'" placeholder="0"></label>'+
'<label class="sw"><span>Своя конечная цена<small>без умножения на коэффициент</small></span><input type="checkbox" id="fFxOn"'+(fx?' checked':'')+'><i></i></label>'+
'<label class="f" id="fFxW"'+(fx?'':' hidden')+'><span>Конечная цена</span><input id="fFx" inputmode="decimal" value="'+(fx?String(p.fx).replace('.',','):'')+'"></label>'+
'<label class="sw"><span>Многостаночка по умолчанию<small>новые партии отмечаются МС: сумма ×'+String(D.msK).replace('.',',')+', премия '+D.premMs+'% вместо '+D.prem+'%</small></span><input type="checkbox" id="fMs"'+(p.ms?' checked':'')+'><i></i></label><div class="s" id="fPv"></div><div class="row" style="margin:0"><button class="p" id="fOk">Сохранить</button>'+(id?'<button id="fDel" class="danger">Удалить деталь</button>':'')+'</div>');
var pv=function(){var on=$('fFxOn').checked,b=num($('fB').value)||0,f=num($('fFx').value);$('fFxW').hidden=!on;$('fPv').textContent='Конечная цена: '+rub(on&&f!==null?f:b*D.coef)+(on?'':' ('+String(b).replace('.',',')+' × '+String(D.coef).replace('.',',')+')')};
['fB','fFx'].forEach(function(i){$(i).addEventListener('input',pv)});$('fFxOn').addEventListener('change',pv);pv();
$('nX').onclick=close;
$('fOk').onclick=function(){var dw=$('fDw').value.trim(),nm=$('fNm').value.trim();if(!dw&&!nm){$('fPv').textContent='Впишите номер по чертежу или название';return}
var o=id?P(id):{id:'p'+Date.now().toString(36)},ob=o.b,ofx=o.fx;o.dw=dw;o.nm=nm;o.b=num($('fB').value);o.fx=$('fFxOn').checked?num($('fFx').value):null;o.ms=$('fMs').checked?1:0;if(!id||o.b!==ob||o.fx!==ofx)o.k=MK;if(!id)D.parts.unshift(o);sv();render();if(id)openPart(id);else close()};
if(id)$('fDel').onclick=function(){var b=this;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Точно удалить? Нажмите ещё раз';return}
(P(id).dr||[]).forEach(function(x){FS.del(x.id)});D.parts=D.parts.filter(function(x){return x.id!==id});Object.keys(D.m).forEach(function(k){delete D.m[k].a[id];delete D.m[k].p[id]});sv();close();render()}}
function renderRaises(){var L=D.raises||[];$('nRaises').innerHTML=L.length?L.map(function(x,i){return '<div class="nrs"><span>с '+monr(x.f)+'</span><b>+'+String(x.pct).replace('.',',')+'%</b><button data-rdel="'+i+'" aria-label="Отменить повышение">✕</button></div>'}).join(''):'<div class="s">Повышений не было</div>';$('nRhint').textContent='Цены всех деталей вырастут начиная с '+monr(MK)+' (открытый месяц). Прошлые месяцы не изменятся.'}
function dayRows(){var L=[];Object.keys(D.m).sort().forEach(function(k){var m=M(k);['a','p'].forEach(function(h){for(var id in m[h]){var p=P(id);if(!p)continue;m[h][id].forEach(function(x,i){if(bd(x)===DAY)L.push({k:k,h:h,id:id,i:i,p:p,x:x})})}})});return L}
function freeRows(){var L=[],ks=Object.keys(D.m).sort().reverse();ks.forEach(function(k){var m=M(k);['a','p'].forEach(function(h){for(var id in m[h]){var p=P(id);if(!p)continue;m[h][id].forEach(function(x,i){if(!bd(x)&&bv(x)>0)L.push({k:k,h:h,id:id,i:i,p:p,x:x})})}})});L.sort(function(a,b){return (a.k===MK?0:1)-(b.k===MK?0:1)||(b.k>a.k?1:b.k<a.k?-1:0)});return L}
function takeDay(r,cnt){var a=D.m[r.k][r.h][r.id],x=a[r.i],ms=bm(x),have=bv(x);cnt=Math.min(cnt,have);if(!(cnt>0))return;
var tgt=null;for(var q=0;q<a.length;q++){var y=a[q];if(q!==r.i&&y&&typeof y==='object'&&y.d===DAY&&bm(y)===ms){tgt=y;break}}
if(cnt>=have){if(tgt){tgt.n+=cnt;a.splice(r.i,1)}else{var nb={n:have,d:DAY};if(ms)nb.ms=1;a[r.i]=nb}}
else{if(typeof x==='object')x.n-=cnt;else a[r.i]=x-cnt;if(tgt)tgt.n+=cnt;else{var nb2={n:cnt,d:DAY};if(ms)nb2.ms=1;a.push(nb2)}}sv();render();openDay()}
function openDay(){var L=dayRows(),F=freeRows(),t=1-D.tax/100;
var s=sheet('<div class="hd"><div><b>Записи за день</b><small>'+dlabel(DAY).toLowerCase()+(DAY===today()?'':', '+DAY.split('-').reverse().join('.'))+'</small></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div>'+(L.length?L.map(function(r,j){var e=price(r.p,r.k)*bv(r.x)*(bm(r.x)?+D.msK:1)*t*(1+(bm(r.x)?D.premMs:D.prem)/100);return '<div class="drow"><div class="t"><b>'+esc(r.p.dw||'без номера')+'</b><small>'+(r.p.nm?esc(r.p.nm)+' · ':'')+(r.h==='a'?'аванс':'получка')+(r.k!==MK?' '+monl(r.k):'')+(bm(r.x)?' · МС':'')+' · '+rub(e)+'</small></div><div class="nq"><button data-dm="'+j+'" aria-label="Минус">−</button><span>'+qs(bv(r.x))+'</span><button data-dp="'+j+'" aria-label="Плюс">+</button></div><button class="ib dx" data-dd="'+j+'" aria-label="Удалить">✕</button></div>'}).join(''):'<div class="s">За этот день ничего не записано</div>')+(F.length?'<div class="lb" style="margin:4px 0 0">Добавить из нарядов</div><div class="s" style="margin-top:-6px">Партии, которые уже в нарядах, но ещё не записаны ни в какой день.</div>'+F.map(function(r,j){var e=price(r.p,r.k)*(bm(r.x)?+D.msK:1)*t*(1+(bm(r.x)?D.premMs:D.prem)/100),n=bv(r.x);return '<div class="drow fr"><div class="t"><b>'+esc(r.p.dw||'без номера')+'</b><small>'+(r.p.nm?esc(r.p.nm)+' · ':'')+(r.h==='a'?'аванс':'получка')+(r.k!==MK?' '+monl(r.k):'')+(bm(r.x)?' · МС':'')+' · '+qs(n)+' шт · '+rub(e)+'/шт</small></div>'+(n>1?'<button class="tk" data-f1="'+j+'">+1</button>':'')+'<button class="p tk" data-fa="'+j+'">'+(n>1?'Все '+qs(n):'Добавить')+'</button></div>'}).join(''):'')+
'<div class="s">Здесь только то, что идёт в заработок за этот день. − и ✕ убирают детали из дня, но в нарядах месяца они остаются. + добавляет деталь и в день, и в месяц. Удалить из нарядов совсем — в карточке детали.</div>');
$('nX').onclick=close;
s.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.fa!==undefined||b.dataset.f1!==undefined){var fr=F[+(b.dataset.fa||b.dataset.f1)];if(fr)takeDay(fr,b.dataset.fa!==undefined?bv(fr.x):1);return}var j=b.dataset.dm||b.dataset.dp||b.dataset.dd;if(j===undefined)return;var r=L[+j];if(!r)return;var a=D.m[r.k][r.h][r.id],x=a[r.i];
var undated=function(k){var ms=bm(x);for(var q=0;q<a.length;q++){var y=a[q];if(q!==r.i&&!bd(y)&&bm(y)===ms){if(typeof y==='object')y.n+=k;else a[q]=y+k;return}}var nb={n:k};if(ms)nb.ms=1;a.push(nb)};
if(b.dataset.dd!==undefined){delete x.d}
else if(b.dataset.dp!==undefined){x.n+=1}
else{if(x.n>1){x.n-=1;undated(1)}else delete x.d}sv();render();openDay()})}
function openPP(){var m=M(MK),pk=shift(MK,-1),auto=has(pk)?calc(pk).pr:0;
sheet('<div class="hd"><div><b>Премия за '+monl(pk)+'</b><small>приходит в '+mon(MK).toLowerCase()+'</small></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div><div class="s">Автоматически: '+D.prem+'% (многостаночка '+D.premMs+'% от суммы ×'+String(D.msK).replace('.',',')+') от нарядов за '+monl(pk)+' после налога = '+rub(auto)+(has(pk)?'':' (за '+monl(pk)+' в приложении нет записей)')+'. Если пришло другое число — впишите его.</div><label class="f"><span>Сумма премии</span><input id="ppV" inputmode="decimal" value="'+(m&&m.ppo!=null?String(m.ppo).replace('.',','):'')+'" placeholder="'+String(Math.round(auto*100)/100).replace('.',',')+'"></label><div class="row" style="margin:0"><button class="p" id="ppOk">Сохранить</button><button id="ppAuto">Считать автоматически</button></div>');
$('nX').onclick=close;$('ppOk').onclick=function(){var v=num($('ppV').value);var mm=M(MK,1);if(v===null)delete mm.ppo;else mm.ppo=v;sv();close();render()};
$('ppAuto').onclick=function(){var mm=M(MK);if(mm)delete mm.ppo;sv();close();render()}}
/* ---------- drawings ---------- */
var FS=(function(){var A=window.Android,idb=null;
function db(){if(idb)return idb;idb=new Promise(function(res,rej){try{var r=indexedDB.open('naryady',1);r.onupgradeneeded=function(){r.result.createObjectStore('f')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}}catch(e){rej(e)}});return idb}
function tx(mode,fn){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('f',mode),st=t.objectStore('f'),q=fn(st);t.oncomplete=function(){res(q&&q.result)};t.onerror=function(){rej(t.error)}})})}
function b64(blob){return new Promise(function(res){var r=new FileReader();r.onload=function(){res(String(r.result))};r.readAsDataURL(blob)})}
function toBlob(u){var p=u.split(','),bin=atob(p[1]),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:(p[0].match(/data:([^;]+)/)||[])[1]||'image/jpeg'})}
var api={put:function(id,blob){if(A&&A.putFile)return b64(blob).then(function(u){if(!A.putFile(id,u.split(',')[1]))throw new Error('нет места')});return tx('readwrite',function(s){return s.put(blob,id)})},
get:function(id){if(A&&A.getFile){var s=A.getFile(id);return Promise.resolve(s?'data:image/jpeg;base64,'+s:'')}return tx('readonly',function(s){return s.get(id)}).then(function(b){return b?b64(b):''})},
del:function(id){if(A&&A.delFile){A.delFile(id);return Promise.resolve()}return tx('readwrite',function(s){return s.delete(id)}).catch(function(){})}};
api.putUrl=function(id,u){return api.put(id,toBlob(u))};return api})();
function shrink(file,max,q){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(function(b){b?res({b:b,c:c}):rej(new Error('не удалось обработать фото'))},'image/jpeg',q)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('это не картинка'))};im.src=u})}
function drBlock(p){var L=p.dr||[];return '<div class="nbk"><div class="tt"><b>Чертежи</b><span>'+(L.length?L.length+' шт':'нет')+'</span></div><div class="ndr">'+L.map(function(x){return '<button class="th" data-dr="'+x.id+'" aria-label="Открыть чертёж"><img src="'+x.th+'" alt=""></button>'}).join('')+'<label class="th add" aria-label="Добавить чертёж"><span>+</span><small>Фото</small><input type="file" id="drIn" accept="image/*" multiple hidden></label></div><div class="s" id="drMsg">'+(L.length?'Нажмите на чертёж, чтобы открыть':'Сфотографируйте чертёж или выберите картинку — хранится в приложении')+'</div></div>'}
function addDrawings(id,files){var p=P(id);if(!p||!files.length)return;var m=$('drMsg');if(m)m.textContent='Сохраняю…';
var go=function(i){if(i>=files.length){sv();render();openPart(id);return}var f=files[i];Promise.all([shrink(f,2600,0.88),shrink(f,240,0.7)]).then(function(r){var did='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);return FS.put(did,r[0].b).then(function(){(p.dr=p.dr||[]).push({id:did,th:r[1].c.toDataURL('image/jpeg',0.7),t:Date.now()});sv()})}).then(function(){go(i+1)}).catch(function(e){if(m)m.textContent='Не удалось сохранить: '+(e&&e.message||e)})};go(0)}
function view(pid,did){var p=P(pid),x=(p.dr||[]).filter(function(d){return d.id===did})[0];if(!x)return;
var w=document.createElement('div');w.id='nView';w.innerHTML='<img alt=""><div class="vb"><span>'+esc(p.dw||'')+'</span><button id="vDel">Удалить</button><button class="p" id="vX">Закрыть</button></div><div class="vl">Загружаю…</div>';document.body.appendChild(w);
var img=w.querySelector('img'),S={s:1,x:0,y:0},P2=new Map(),ld=0,last=0;
var ap=function(){img.style.transform='translate('+S.x+'px,'+S.y+'px) scale('+S.s+')'};
FS.get(did).then(function(u){var l=w.querySelector('.vl');if(!u){l.textContent='Файл чертежа не найден';return}l.remove();img.src=u});
var close2=function(){w.remove()};$('vX').onclick=close2;
$('vDel').onclick=function(){var b=this;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Точно удалить?';return}FS.del(did);p.dr=p.dr.filter(function(d){return d.id!==did});sv();close2();render();openPart(pid)};
img.addEventListener('pointerdown',function(e){img.setPointerCapture(e.pointerId);P2.set(e.pointerId,[e.clientX,e.clientY]);if(P2.size===2){var a=[].slice.call(P2.values());ld=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}
var n=Date.now();if(P2.size===1&&n-last<300){S=S.s>1?{s:1,x:0,y:0}:{s:2.5,x:0,y:0};ap()}last=n});
img.addEventListener('pointermove',function(e){if(!P2.has(e.pointerId))return;var o=P2.get(e.pointerId);P2.set(e.pointerId,[e.clientX,e.clientY]);if(P2.size===1){S.x+=e.clientX-o[0];S.y+=e.clientY-o[1]}else if(P2.size===2){var a=[].slice.call(P2.values()),d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(ld)S.s=Math.max(1,Math.min(8,S.s*d/ld));ld=d}ap()});
['pointerup','pointercancel'].forEach(function(t){img.addEventListener(t,function(e){P2.delete(e.pointerId);ld=0})});
w.addEventListener('wheel',function(e){e.preventDefault();S.s=Math.max(1,Math.min(8,S.s*(e.deltaY<0?1.15:0.87)));ap()},{passive:false})}
/* ---------- send ---------- */
function sendText(h){var m=M(MK)||{a:{},p:{}},rows=[];D.parts.forEach(function(p){var a=m[h][p.id],n0=sumM(a,false),n1=sumM(a,true);if(n0>0)rows.push({p:p,n:n0});if(n1>0)rows.push({p:p,n:n1,ms:1})});
if(!rows.length)return null;
return rows.map(function(r){return (r.p.dw||'')+(r.p.nm?' ('+r.p.nm+')':'')+' — '+qs(r.n)+' шт'+(r.ms?' (многостаночка)':'')}).join('\n')}
function copy(t,cb){var done=function(ok){cb(ok)};try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){done(true)},function(){done(fb())});return}}catch(e){}done(fb());
function fb(){try{var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,t.length);var ok=document.execCommand('copy');ta.remove();return ok}catch(e){return false}}}
function openSend(){var s=sheet('<div class="hd"><div><b>Отправить наряды</b><small>'+mon(MK)+'</small></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div><div class="seg" id="sdH"><button data-h="a">На аванс</button><button data-h="p">На получку</button></div><textarea id="sdT" readonly style="height:220px"></textarea><div class="row" style="margin:0"><button class="p" id="sdCp">Скопировать</button><button id="sdSh" hidden>Поделиться…</button></div><div class="s" id="sdM"></div>');
var h=HALF,upd=function(){[].forEach.call($('sdH').children,function(b){b.classList.toggle('on',b.dataset.h===h)});var t=sendText(h);$('sdT').value=t||'';$('sdCp').disabled=!t;$('sdM').textContent=t?'':'На '+(h==='a'?'аванс':'получку')+' за '+mon(MK).toLowerCase()+' ничего не записано'};
$('sdH').onclick=function(e){var b=e.target.closest('button');if(b){h=b.dataset.h;upd()}};upd();$('nX').onclick=close;
$('sdCp').onclick=function(){var t=$('sdT').value;if(!t)return;copy(t,function(ok){$('sdM').textContent=ok?'Скопировано — вставьте в сообщение':'Не получилось скопировать: выделите текст выше и скопируйте вручную'})};
if(navigator.share){$('sdSh').hidden=false;$('sdSh').onclick=function(){var t=$('sdT').value;if(t)navigator.share({text:t}).catch(function(){})}}}
/* ---------- events ---------- */
$('nList').addEventListener('click',function(e){var r=e.target.closest('.nr');if(!r)return;var b=e.target.closest('button');if(b&&b.dataset.fv){favToggle(r.dataset.pid);return}if(b&&b.dataset.d){var pid=r.dataset.pid,dd=+b.dataset.d;bump(pid,dd);var nr=$('nList').querySelector('.nr[data-pid="'+pid+'"]');if(nr){anim(nr.querySelector('.nq span'),[{transform:'scale(1.45)',color:dd>0?'#1D9E75':'#D85A30'},{transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.3,1.6,.5,1)'});if(dd>0)anim(nr,[{boxShadow:'0 0 0 2px rgba(29,158,117,.55)'},{boxShadow:'0 0 0 0 rgba(29,158,117,0)'}],{duration:500})}return}openPart(r.dataset.pid)});
$('nHalf').onclick=function(e){var b=e.target.closest('button');if(b&&b.dataset.h!==HALF){HALF=b.dataset.h;ST.set('narHalf',HALF);LANIM=1;render()}};
$('nOnly').onclick=function(){ONLY=!ONLY;render()};
$('nQ').addEventListener('input',list);
var slide=function(dir){LANIM=1;render();['nMon','nGr'].forEach(function(id,i){anim($(id),[{opacity:0,transform:'translateX('+(dir*26)+'px)'},{opacity:1,transform:'none'}],{duration:300,delay:i*40,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})});anim(document.querySelector('.nhero'),[{transform:'scale(.97)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'})};
$('nPrev').onclick=function(){MK=shift(MK,-1);slide(-1)};$('nNext').onclick=function(){MK=shift(MK,1);slide(1)};
$('nNew').onclick=function(){openForm(null)};$('nSend').onclick=openSend;
[['nCoef','coef'],['nTax','tax'],['nPrem','prem'],['nPremMs','premMs'],['nMsK','msK']].forEach(function(x){$(x[0]).addEventListener('change',function(){var v=num(this.value);if(v!==null&&v>=0){D[x[1]]=v;sv()}render()})});
$('nExp').onclick=function(){var ids=[];D.parts.forEach(function(p){(p.dr||[]).forEach(function(x){ids.push(x.id)})});$('nMsg').textContent=ids.length?'Собираю чертежи…':'';
Promise.all(ids.map(function(i){return FS.get(i).then(function(u){return [i,u]})})).then(function(L){var o=JSON.parse(JSON.stringify(D)),f={};L.forEach(function(x){if(x[1])f[x[0]]=x[1]});o.files=f;
saveFile('naryady_'+curK,'json',JSON.stringify(o),function(m){$('nMsg').textContent=m+(ids.length?' (с чертежами: '+Object.keys(f).length+')':'')})})};
$('nImp').onchange=function(){var f=this.files[0];this.value='';if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result);if(!o||!o.parts||!o.m)throw 0;var fl=o.files||{};delete o.files;D=o;if(D.premMs===undefined)D.premMs=90;if(D.msK===undefined)D.msK=0.8;sv();render();Object.keys(fl).forEach(function(i){FS.putUrl(i,fl[i])});$('nMsg').textContent='Загружено: деталей '+D.parts.length+', месяцев '+Object.keys(D.m).length}catch(e){$('nMsg').textContent='Это не файл нарядов'}};r.readAsText(f)};
/* ---------- start ---------- */
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&SH)close()});
window.NAR={calc:calc,prevPrem:prevPrem,data:function(){return D}};
var filled=Object.keys(D.m).filter(has).sort();if(filled.length)MK=filled[filled.length-1];
$('nRadd').onclick=function(){var v=num($('nRpct').value);if(!(v>0))return;(D.raises=D.raises||[]).push({f:MK,pct:v});D.raises.sort(function(a,b){return a.f<b.f?-1:1});$('nRpct').value='';sv();render()};
$('nRaises').onclick=function(e){var b=e.target.closest('[data-rdel]');if(!b)return;if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Отменить?';return}D.raises.splice(+b.dataset.rdel,1);sv();render()};
$('nGear').onclick=function(){var s=sheet('<div class="hd"><div><b>Настройки</b><small>расчёт, резервная копия, обновления</small></div><button class="ib" id="nX" aria-label="Закрыть">✕</button></div>');s.appendChild($('nSetBox'));$('nX').onclick=close};
/*__FINANCE__*/
$('t6').hidden=false;render();
})();
