/* Works: filtro, miniaturas, contador e visualizador. Sem JS, as miniaturas abrem a foto. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i);};
var items=[].slice.call(document.querySelectorAll('#thumbs li')),btns=[].slice.call(document.querySelectorAll('.filters button'));
var img=$('stageImg'),count=$('count'),lb=$('lb'),lbImg=$('lbImg'),list=items,at=0,filtro='',last=null,tok=0,strip=$('thumbs');
function link(li){return li.querySelector('a');}
function show(i,silent){
  at=(i+list.length)%list.length;
  var a=link(list[at]),t=a.querySelector('img'),n=++tok;
  items.forEach(function(li){link(li).removeAttribute('aria-current');});
  a.setAttribute('aria-current','true');
  /* a coluna comeca na obra seguinte, como um filme; a ordem do DOM nao muda */
  list.forEach(function(li,k){li.style.order=(k-at-1+list.length)%list.length;});
  if(strip)strip.scrollTo({top:0,left:0});
  count.textContent=$('lbCount').textContent=('0'+(at+1)).slice(-2)+' / '+('0'+list.length).slice(-2);
  var put=function(){
    if(n!==tok)return;
    img.width=t.getAttribute('width');img.height=t.getAttribute('height');
    img.srcset=t.srcset;img.src=a.href;img.alt=t.alt;img.style.setProperty('--fp',a.dataset.fp);img.classList.remove('swap');
  };
  if(img.src!==a.href){
    var pre=new Image();pre.onload=pre.onerror=put;
    if(!silent)img.classList.add('swap');
    pre.sizes=img.sizes;pre.srcset=t.srcset;pre.src=a.href;
  }
  if(lb.classList.contains('open')){lbImg.src=a.href;lbImg.alt=t.alt;}
}
function apply(f,w,silent){
  filtro=btns.some(function(b){return b.dataset.f===f;})?f:'';
  btns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.f===filtro?'true':'false');});
  items.forEach(function(li){li.hidden=!!filtro&&li.dataset.tags.split(' ').indexOf(filtro)<0;});
  list=items.filter(function(li){return !li.hidden;});
  var i=0;list.forEach(function(li,k){if(link(li).dataset.n===w)i=k;});
  show(i,silent);
}
btns.forEach(function(b){b.addEventListener('click',function(){apply(b.dataset.f,link(list[at]).dataset.n);});});
items.forEach(function(li){link(li).addEventListener('click',function(e){
  if(e.metaKey||e.ctrlKey||e.shiftKey)return;
  e.preventDefault();show(list.indexOf(li));
  if(window.innerWidth<1024)img.scrollIntoView({block:'center'});
});});
/* as setas do teclado so valem com a cena na tela */
function cena(){var q=$('works').getBoundingClientRect();return q.top<innerHeight/2&&q.bottom>innerHeight/2;}
function step(d){show(at+d);}
$('prev').onclick=$('lbPrev').onclick=function(){step(-1);};
$('next').onclick=$('lbNext').onclick=function(){step(1);};
function open(){last=document.activeElement;lb.classList.add('open');document.body.style.overflow='hidden';show(at);$('lbClose').focus();}
function close(){lb.classList.remove('open');document.body.style.overflow='';lbImg.removeAttribute('src');(last&&last!==document.body?last:$('stageOpen')).focus();}
$('stageOpen').onclick=open;$('lbClose').onclick=close;
lb.addEventListener('click',function(e){if(e.target===lb||e.target===lbImg)close();});
document.addEventListener('keydown',function(e){
  var on=lb.classList.contains('open');
  if(e.key==='Escape'&&on)return close();
  if(document.getElementById('navSheet').classList.contains('open'))return;
  if(!on&&(!cena()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)))return;
  if(e.key==='ArrowLeft')step(-1);
  else if(e.key==='ArrowRight')step(1);
  else if(e.key==='Tab'&&on){
    var f=[$('lbPrev'),$('lbNext'),$('lbClose')],k=f.indexOf(document.activeElement);
    e.preventDefault();f[(k+(e.shiftKey?2:1))%3].focus();
  }
});
/* arrastar com o dedo, com os botoes sempre visiveis */
[$('stageOpen'),lb].forEach(function(el){var x=null,y=0;
  el.addEventListener('touchstart',function(e){x=e.touches.length===1?e.touches[0].clientX:null;y=e.touches[0].clientY;},{passive:true});
  el.addEventListener('touchend',function(e){if(x===null)return;var d=e.changedTouches[0].clientX-x,v=e.changedTouches[0].clientY-y;x=null;if(Math.abs(d)>48&&Math.abs(d)>Math.abs(v)*1.6)step(d<0?1:-1);});
});
apply('','',true);
})();
