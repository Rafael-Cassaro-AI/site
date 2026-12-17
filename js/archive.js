// Ensaio do Archive: abre a foto inteira com o titulo e a frase dela.
(function(){
'use strict';
var $=function(i){return document.getElementById(i);},it=[].slice.call(document.querySelectorAll('#frs a')),lb=$('lb'),img=$('lbImg'),at=0,last=null;
if(!it.length||!lb)return;
function show(i){at=(i+it.length)%it.length;var a=it[at],t=a.querySelector('img');img.src=a.href;img.alt=t.alt;$('lbT').textContent=a.dataset.t;$('lbX').textContent=a.dataset.x;$('lbCount').textContent=('0'+(at+1)).slice(-2)+' / '+('0'+it.length).slice(-2);}
function close(){lb.classList.remove('open');document.body.style.overflow='';img.removeAttribute('src');if(last)last.focus();}
it.forEach(function(a,i){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();last=a;lb.classList.add('open');document.body.style.overflow='hidden';show(i);$('lbClose').focus();});});
$('lbPrev').onclick=function(){show(at-1);};$('lbNext').onclick=function(){show(at+1);};$('lbClose').onclick=close;
lb.addEventListener('click',function(e){if(e.target===lb||e.target===img)close();});
document.addEventListener('keydown',function(e){
  if(!lb.classList.contains('open'))return;
  if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(at-1);else if(e.key==='ArrowRight')show(at+1);
  else if(e.key==='Tab'){var f=[$('lbPrev'),$('lbNext'),$('lbClose')],k=f.indexOf(document.activeElement);e.preventDefault();f[(k+(e.shiftKey?-1:1)+3)%3].focus();}
});
var x0=null;lb.addEventListener('touchstart',function(e){x0=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});
lb.addEventListener('touchend',function(e){if(x0===null)return;var d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)show(at+(d<0?1:-1));x0=null;},{passive:true});
})();
