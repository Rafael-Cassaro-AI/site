(function(){
'use strict';
  // ---------- ORIGEM DO VISITANTE (UTM) ----------
  // PT: pedido do Rafael (27/10): saber de onde veio cada pessoa do formulario.
  // Na chegada, guarda as UTMs da campanha (e gclid/fbclid/referrer) no navegador
  // por 90 dias. Assim a origem nao se perde se a pessoa navegar ou voltar outro dia.
  // Visita sem UTM nao apaga uma origem de campanha ja guardada.
  var ATTR_KEY='rc_attr',ATTR_DIAS=90;
  var lerAttr=function(){
    try{var a=JSON.parse(localStorage.getItem(ATTR_KEY)||'null');
      if(a&&a.ts&&(Date.now()-a.ts)<ATTR_DIAS*864e5)return a;}catch(e){}
    return null;
  };
  (function(){
    var q=new URLSearchParams(location.search),a={};
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid'].forEach(function(k){
      var v=q.get(k);if(v)a[k]=v.slice(0,200);
    });
    var ref='';try{ref=document.referrer&&new URL(document.referrer).hostname!==location.hostname?document.referrer:'';}catch(e){}
    var veio=Object.keys(a).length>0;
    if(!veio&&(lerAttr()||!ref))return;
    a.referrer=ref.slice(0,300);
    a.landing_page=(location.origin+location.pathname+location.search).slice(0,300);
    a.ts=Date.now();
    try{localStorage.setItem(ATTR_KEY,JSON.stringify(a));}catch(e){}
  })();

  // ---------- FORMULARIO: envio real, com validacao e estado de erro ----------
  var f=document.getElementById('inqForm'),th=document.getElementById('thanks'),er=document.getElementById('inqErr');
  if(f&&th){
    var val=function(n){var e=f.elements[n];return e?String(e.value).trim():'';};
    var fail=function(msg){if(er){er.textContent=msg;er.hidden=false;er.scrollIntoView({behavior:'smooth',block:'center'});}};
    // PT: REGRA DESTE HANDLER — nunca falhar em silencio e nunca barrar gente de verdade.
    // O unico motivo pra nao enviar e a pessoa nao ter deixado NENHUM contato.
    // Spam quem filtra e o SERVIDOR (campo escondido _honey + detector em
    // lib/antiBot.js da API, desde 07/12/2026), nunca este codigo aqui.
    var ok=function(){
      try{(window.dataLayer=window.dataLayer||[]).push({event:'generate_lead',form_location:'site_inquiry',currency:'USD',value:1});}catch(e){}
      try{if(window.gtag)gtag('event','generate_lead',{form_location:'site_inquiry',currency:'USD',value:1});}catch(e){}
      try{(window.dataLayer=window.dataLayer||[]).push({event:'lead_meta',content_name:'site_inquiry'});}catch(e){}
      try{if(window.fbq)fbq('track','Lead',{content_name:'site_inquiry'});}catch(e){}
      f.style.display='none';th.style.display='block';
      try{th.focus();th.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
    };
    f.addEventListener('submit',function(ev){
      ev.preventDefault();
      var b=document.getElementById('sub');
      if(b&&b.disabled)return;
      var em=val('email'),ph=val('phone'),ig=val('instagram');
      if(!em&&!ph&&!ig)return fail('Please leave one way to reach you: email, phone or Instagram.');
      if(em&&!ph&&!ig&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em))
        return fail('That email looks incomplete, and it is the only way I would have to reach you.');
      if(er)er.hidden=true;
      // PREVIEW: fora do dominio oficial nada e enviado, e a tela diz isso.
      // Em rafaelcassaro.com esta linha nunca bloqueia (envio real em camadas, abaixo).
      if(!/^(www\.)?rafaelcassaro\.com$/.test(location.hostname))return fail('Preview only. The form is valid, and nothing was sent.');
      if(b){b.disabled=true;b.textContent='Sending…';}
      // PT: ENTREGA EM CAMADAS (refeito 13/11/2026) — o lead NUNCA depende de um servico so.
      //   1) Servidor (/api/contact na Vercel): grava no Supabase e avisa por WhatsApp,
      //      planilha e e-mail do Google. Avisa mesmo se o banco cair.
      //   2) Se o servidor nao responder: o navegador manda DIRETO para a planilha do
      //      Google (Apps Script), que grava a linha e manda o e-mail pela conta Google.
      //      Empresa diferente da Vercel. Teto de envios por hora no proprio script.
      //   3) FormSubmit, so como ultima reserva.
      //   4) Se tudo falhar, mostrar os contatos diretos em vez de sumir.
      // Motivo: em 13/11/2026 os dois avisos por e-mail estavam mortos ao mesmo tempo.
      var pronto=false;
      var API=f.dataset.api;
      var SHEET=f.dataset.reserva;

      var payload={
        name:val('name'),
        email:em,
        phone:ph,
        instagram:ig,
        message:val('message'),
        source:'site_inquiry',
        // campo escondido: pessoa nunca ve, robo preenche. O servidor usa isso
        // pra barrar robo sem atrapalhar ninguem. Ate 07/12/2026 ele ia so pro
        // FormSubmit e pra planilha, entao a API aceitava robo de qualquer jeito.
        _honey:val('_honey')
      };
      // origem: o que ficou guardado na chegada; sem nada guardado, o referrer desta visita
      var at=lerAttr()||{referrer:document.referrer||'',landing_page:location.href};
      ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid','referrer','landing_page'].forEach(function(k){
        if(at[k])payload[k]=at[k];
      });

      var semSaida=function(){
        if(b){b.disabled=false;b.textContent='Send inquiry';}
        fail('Something went wrong on my end and your message did not go through. Please reach me directly on Instagram @rafaelcassaro or call (561) 419-3996, and I will take it from there.');
      };

      var ultimaReserva=function(){
        // Camada 3: FormSubmit. Camada 4: contatos diretos.
        fetch('https://formsubmit.co/ajax/contato.rafaelcassaro@gmail.com',
          {method:'POST',headers:{'Accept':'application/json'},body:new FormData(f)})
          .then(function(r){return r.json();})
          .then(function(j2){
            if(pronto)return;
            if(!(j2&&String(j2.success)==='true'))throw new Error('rejected');
            pronto=true; ok();
          })
          .catch(function(){ if(pronto)return; pronto=true; semSaida(); });
      };

      var reserva=function(){
        // Camada 2: planilha do Google direto do navegador.
        if(pronto)return;
        var linha={
          origem:(payload.utm_source?payload.utm_source+(payload.utm_medium?' / '+payload.utm_medium:''):'site'),
          data:new Date().toISOString(), nome:payload.name||ig||em||ph, email:em, telefone:ph,
          instagram:ig?'@'+ig.replace(/^@/,''):'', mensagem:payload.message,
          utm_source:payload.utm_source||'', utm_medium:payload.utm_medium||'', utm_campaign:payload.utm_campaign||'',
          utm_content:payload.utm_content||'', utm_term:payload.utm_term||'',
          landing_page:payload.landing_page||'', referrer:payload.referrer||'',
          canal:'site', _honey:val('_honey')
        };
        fetch(SHEET,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({linha:linha})})
          .then(function(){ if(pronto)return; pronto=true; ok(); })
          .catch(function(){ if(pronto)return; ultimaReserva(); });
      };

      // rede de seguranca por tempo: servidor travado por 12s, vai para a reserva.
      var rede=setTimeout(reserva,12000);

      fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
        .then(function(r){return r.json().catch(function(){return {};});})
        .then(function(j){
          if(pronto)return;
          if(!(j&&j.ok===true))throw new Error('api_rejected');
          pronto=true; clearTimeout(rede);
          ok();   // o servidor ja gravou e ja disparou os avisos
        })
        .catch(function(){ clearTimeout(rede); reserva(); });
    });
  }

  // fallback nao-AJAX do FormSubmit volta em /?sent=1 — mostrar o agradecimento
  if(/[?&]sent=1/.test(location.search)&&f&&th){
    f.style.display='none';th.style.display='block';
    try{(window.dataLayer=window.dataLayer||[]).push({event:'generate_lead',form_location:'site_inquiry_fallback',currency:'USD',value:1});}catch(e){}
    try{if(window.gtag)gtag('event','generate_lead',{form_location:'site_inquiry_fallback',currency:'USD',value:1});}catch(e){}
  }

  // ---------- MENU MOBILE ----------
  var nt=document.getElementById('navToggle'),ns=document.getElementById('navSheet'),nc=document.getElementById('navClose');
  if(nt&&ns){
    var setNav=function(open){
      ns.classList.toggle('open',open);
      if(open){ns.removeAttribute('hidden');}else{ns.setAttribute('hidden','');}
      nt.setAttribute('aria-expanded',open?'true':'false');
      nt.setAttribute('aria-label',open?'Close menu':'Open menu');
      document.body.style.overflow=open?'hidden':'';
      if(open){try{ns.focus();}catch(e){}}else{nt.focus();}
    };
    nt.addEventListener('click',function(){setNav(!ns.classList.contains('open'));});
    if(nc)nc.addEventListener('click',function(){setNav(false);});
    ns.addEventListener('click',function(e){if(e.target.tagName==='A')setNav(false);});
    ns.addEventListener('keydown',function(e){
      if(e.key!=='Tab')return;
      var fx=ns.querySelectorAll('a,button'),a=fx[0],z=fx[fx.length-1];
      if(e.shiftKey&&(document.activeElement===a||document.activeElement===ns)){e.preventDefault();z.focus();}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}
    });
    window.matchMedia('(min-width:1181px)').addEventListener('change',function(m){if(m.matches&&ns.classList.contains('open'))setNav(false);});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ns.classList.contains('open'))setNav(false);});
  }


  // ---------- WORKS em tela cheia: o cabecalho fica sobre o papel, como na referencia ----------
  var cw=document.getElementById('works');
  if(cw){var topo=function(){var y=cw.getBoundingClientRect().top;document.body.classList.toggle('at-works',innerWidth>1023&&y<24&&y>-24);};
    addEventListener('scroll',topo,{passive:true});addEventListener('resize',topo);topo();}
  // ---------- MENU: secao visivel na Home ----------
  if(document.body.classList.contains('pg-home')&&'IntersectionObserver' in window){
    var par={works:'#works',artist:'the-artist/',archive:'archive/',process:'#process',commissions:'#commissions',faq:'#faq',inquiry:'inquiry/'},vis={};
    var marca=function(){
      var id=null;Object.keys(par).forEach(function(k){if(vis[k])id=k;});
      document.querySelectorAll('.nav a').forEach(function(a){
        if(id&&a.getAttribute('href')===par[id])a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
    };
    var io=new IntersectionObserver(function(es){es.forEach(function(e){vis[e.target.id]=e.isIntersecting;});marca();},{rootMargin:'-38% 0px -60% 0px'});
    Object.keys(par).forEach(function(k){var s=document.getElementById(k);if(s)io.observe(s);});
  }
})();
