/* Felles skript: veiviser, skjema-minne, popup-sperre, kalkulator. Webhook og nettside settes på <body>. */
(function(){
var B=document.body.dataset,WEBHOOK=B.hook||'',SITE=B.site,LEAD='lead_done_'+SITE;
function $(i){return document.getElementById(i);}
function hent(k){try{return sessionStorage.getItem(k);}catch(e){return null;}}
function sett(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}
function fjern(k){try{sessionStorage.removeItem(k);}catch(e){}}
function rull(el){var y=Math.max(0,el.getBoundingClientRect().top+window.pageYOffset-12);window.scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}
document.querySelectorAll('.jump').forEach(function(a){a.addEventListener('click',function(e){var t=$('skjema');if(t){e.preventDefault();rull(t);}});});
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.08});document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});}
else document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in');});

/* Kilden leses bare fra adressen idet skjemaet sendes. Ingenting lagres i nettleseren (ekomloven § 3-15). */
var P=new URLSearchParams(location.search),KILDE=['utm_source','utm_medium','utm_campaign','gclid','gbraid','wbraid'].filter(function(k){return P.get(k);});
/* Kilden følger med i adressen når noen klikker videre på siden. */
if(KILDE.length)document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="/"]');if(!a)return;var u=new URL(a.href);KILDE.forEach(function(k){u.searchParams.set(k,P.get(k));});a.href=u.pathname+u.search+u.hash;},true);

/* ---- telling: bare summer per dag, ingen ID, ingenting lagres i nettleseren ---- */
var talt={},T=B.teller||'';
function tell(h,k){if(!T||talt[h]||location.hostname.replace(/^www\./,'')!==SITE||navigator.webdriver)return;talt[h]=1;
  try{fetch(T,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:B.nokkel},body:JSON.stringify({p_side:SITE,p_sti:location.pathname,p_hendelse:h,p_kilde:k||kilde(),p_enhet:innerWidth<761?'mobil':'pc'})}).catch(function(){});}catch(e){}}
function kilde(){var r='';try{r=new URL(document.referrer).hostname.replace(/^www\./,'');}catch(e){}
  if(P.get('gclid')||P.get('gbraid')||P.get('wbraid')||P.get('utm_medium')==='cpc')return 'annonse';
  if(r===SITE)return 'intern';if(!r)return P.get('utm_source')==='chatgpt.com'?'ai':'direkte';
  return /chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(r)?'ai':/(^|\.)google\./.test(r)?'google':/bing\./.test(r)?'bing':/arcads\.no|victorskretteberg/.test(r)?'arcads':/facebook|instagram|linkedin|lnkd|t\.co/.test(r)?'sosialt':'annet';}
tell('visning');var REF='';try{REF=new URL(document.referrer).hostname.replace(/^www\./,'');}catch(e){}if(REF!==SITE)tell('besok');
if(/^\/takk(-bedrift)?\/$/.test(location.pathname)&&hent(LEAD)&&!hent('talt_'+SITE)){sett('talt_'+SITE,'1');tell((hent(LEAD)==='bedrift'?'bedrift':'kunde')+'_sendt');}

/* ---- veiviser ---- */
var form=$('leadForm');
if(form){(function(){
  var type=form.dataset.type,steps=form.querySelectorAll('.wstep'),bar=$('wBar'),txt=$('wTxt'),back=$('wBack'),sum=$('qSum'),err=$('formErr'),MINNE='form_'+type+'_'+SITE,cur=0;
  var valg=[].map.call(form.querySelectorAll('.qual'),function(q){return q.dataset.key;});
  var felt=[].filter.call(form.elements,function(e){return e.name&&e.type!=='hidden'&&e.name!=='firma_url';}).map(function(e){return e.name;});
  var alle=valg.concat(felt);
  function les(){try{return JSON.parse(hent(MINNE)||'{}');}catch(e){return {};}}
  function lagre(){var o={steg:cur};alle.forEach(function(k){o[k]=form.elements[k].value;});sett(MINNE,JSON.stringify(o));}
  window.lpPopupBlocked=function(){var o=les();return !!hent(LEAD)||alle.some(function(k){return !!o[k];});};
  function vis(i){cur=Math.max(0,Math.min(i,steps.length-1));
    for(var k=0;k<steps.length;k++)steps[k].classList.toggle('on',k===cur);
    bar.style.width=Math.round((cur+1)/steps.length*100)+'%';txt.textContent=(cur+1)+' av '+steps.length;
    back.style.display=cur>0?'block':'none';
    if(cur===steps.length-1){sum.innerHTML='';valg.forEach(function(k){if(form.elements[k].value){var b=document.createElement('b');b.textContent=form.elements[k].value;sum.appendChild(b);}});}}
  function opp(){var k=$('skjema');if(k.getBoundingClientRect().top<0)rull(k);} /* toppen av steget skal alltid synes */
  function ferdig(st){return [].every.call(st.querySelectorAll('.qual'),function(q){return !!form.elements[q.dataset.key].value;});}
  function merk(g,v){g.querySelectorAll('.opt').forEach(function(b){var on=b.textContent===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}
  form.querySelectorAll('.qual').forEach(function(g){var k=g.dataset.key;merk(g,'');
    g.querySelectorAll('.opt').forEach(function(b){b.addEventListener('click',function(){form.elements[k].value=b.textContent;tell(type+'_start');merk(g,b.textContent);lagre();
      if(ferdig(g.closest('.wstep')))setTimeout(function(){vis(cur+1);lagre();opp();if(cur)tell(type+'_steg'+(cur+1));},230);});});});
  back.addEventListener('click',function(){vis(cur-1);lagre();opp();});
  form.addEventListener('input',lagre);
  var o=les();valg.forEach(function(k){if(o[k]){form.elements[k].value=o[k];merk(form.querySelector('[data-key="'+k+'"]'),o[k]);}});
  felt.forEach(function(k){if(o[k])form.elements[k].value=o[k];});vis(o.steg||0);
  function tlf(p){var d=(p||'').replace(/\D/g,'');if(d.length===12&&d.indexOf('0047')===0)d=d.slice(4);if(d.length===10&&d.indexOf('47')===0)d=d.slice(2);return d;}
  function orgnr(s){s=(s||'').replace(/\D/g,'');if(s.length!==9)return false;var v=[3,2,7,6,5,4,3,2],n=0;for(var i=0;i<8;i++)n+=v[i]*+s[i];var r=11-n%11;if(r===11)r=0;return r===+s[8];}
  form.addEventListener('submit',function(e){e.preventDefault();var f=form.elements,m='',feil=null;
    function krev(n,t){if(!m&&f[n]&&!f[n].value.trim()){m=t;feil=f[n];}}
    krev('firma','Skriv inn navnet på firmaet.');
    if(!m&&f.orgnr&&!orgnr(f.orgnr.value)){m='Sjekk organisasjonsnummeret. Det skal ha 9 siffer.';feil=f.orgnr;}
    if(!m&&f.postnr&&!/^\d{4}$/.test(f.postnr.value.trim())){m='Skriv postnummeret der jobben skal gjøres.';feil=f.postnr;}
    krev('navn','Skriv inn navnet ditt.');
    if(!m&&!/^[2-9]\d{7}$/.test(tlf(f.telefon.value))){m='Sjekk telefonnummeret. Det skal ha 8 siffer.';feil=f.telefon;}
    if(!m&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.epost.value.trim())){m='Sjekk e-postadressen.';feil=f.epost;}
    if(m){err.textContent=m;err.style.display='block';feil.focus();return;}
    err.style.display='none';
    var d=new URLSearchParams();d.set('type',type);d.set('nettside',SITE);
    alle.forEach(function(k){d.set(k,f[k].value.trim());});
    d.set('telefon','+47'+tlf(f.telefon.value));d.set('kalkulator',hent('kalk_'+SITE)||'');
    d.set('sendt_fra',location.pathname);d.set('henvist_fra',document.referrer);
    ['utm_source','utm_medium','utm_campaign','gclid'].forEach(function(k){d.set(k,P.get(k)||'');});
    var takk=form.dataset.takk;
    if(f.firma_url&&f.firma_url.value){location.href=takk;return;}
    if(!WEBHOOK){err.textContent='Forhåndsvisning. Skjemaet er ikke koblet på ennå.';err.style.display='block';window.__sisteLead=d.toString();return;}
    $('leadBtn').disabled=true;
    fetch(WEBHOOK,{method:'POST',mode:'no-cors',keepalive:true,body:d}).then(function(){fjern('talt_'+SITE);sett(LEAD,type);fjern(MINNE);location.href=takk;})
      .catch(function(){$('leadBtn').disabled=false;err.textContent='Noe gikk galt. Prøv en gang til.';err.style.display='block';});
  });
})();}

/* ---- kalkulator ---- */
var K=$('kalk');
if(K){(function(){
  var C=JSON.parse($('kalkData').textContent),r=K.querySelector('input[type=range]'),st={};
  function kr(n,rund){n=Math.round(n/rund)*rund;return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');}
  K.querySelectorAll('.qual').forEach(function(g){var o=g.querySelectorAll('.opt');st[g.dataset.k]=+g.dataset.start;
    o.forEach(function(b,i){b.addEventListener('click',function(){st[g.dataset.k]=i;regn(true);});});});
  function regn(brukt){var n=+r.value,lo=0,hi=0,ord=[n+' '+C.enhet];
    K.querySelectorAll('.qual').forEach(function(g){var i=st[g.dataset.k];g.querySelectorAll('.opt').forEach(function(b,j){b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j);});
      var v=C.valg[g.dataset.k][i];lo+=v[0]*n+(v[2]||0);hi+=v[1]*n+(v[3]||0);ord.push(g.querySelectorAll('.opt')[i].textContent);});
    lo=(lo+C.fast[0])*C.mva;hi=(hi+C.fast[1])*C.mva;
    $('kN').textContent=n+' '+C.enhet;$('kSum').textContent=kr(lo,C.rund)+' til '+kr(hi,C.rund)+' kr';
    if(brukt)sett('kalk_'+SITE,ord.join(', ')+', '+$('kSum').textContent.replace(/\u00a0/g,' '));}
  r.addEventListener('input',function(){regn(true);});regn(false);
})();}

/* ---- popup: kun på vei ut eller etter 45 s uten aktivitet ---- */
var pop=$('popup');
if(pop&&form){(function(){
  var t0=Date.now(),akt=t0,ned=0,sisteY=window.pageYOffset,maks=0,opp=0,berort=false,til=false,DONE='popup_'+SITE,forrige=null;
  form.addEventListener('focusin',function(){berort=true;});form.addEventListener('click',function(){berort=true;});
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.jump'))til=true;},true);
  function synlig(el){var r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}
  function vis(exit){if(hent(DONE)||til||berort||synlig(form)||Date.now()-t0<10000||(window.lpPopupBlocked&&window.lpPopupBlocked()))return;if(!exit&&Date.now()-ned<3000)return;
    forrige=document.activeElement;pop.classList.add('show');pop.setAttribute('aria-hidden','false');pop.removeAttribute('inert');document.body.style.overflow='hidden';$('popupGo').focus();}
  function lukk(){pop.classList.remove('show');pop.setAttribute('aria-hidden','true');pop.setAttribute('inert','');document.body.style.overflow='';sett(DONE,'1');if(forrige&&forrige.focus)forrige.focus({preventScroll:true});}
  document.addEventListener('mouseout',function(e){if(!e.relatedTarget&&e.clientY<=0)vis(true);});
  addEventListener('scroll',function(){var y=pageYOffset,d=y-sisteY;sisteY=y;akt=Date.now();maks=Math.max(maks,y);if(d>0){ned=Date.now();opp=0;}else if(d<0){opp-=d;if(opp>innerHeight*1.5&&maks>innerHeight*2&&y<innerHeight)vis(true);}},{passive:true});
  ['touchstart','keydown','mousemove','click'].forEach(function(ev){document.addEventListener(ev,function(){akt=Date.now();},{passive:true});});
  setInterval(function(){if(Date.now()-akt>45000)vis(false);},2000);
  $('popupClose').addEventListener('click',lukk);pop.addEventListener('click',function(e){if(e.target===pop)lukk();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&pop.classList.contains('show'))lukk();});
  $('popupGo').addEventListener('click',function(){lukk();rull($('skjema'));});
})();}
})();
