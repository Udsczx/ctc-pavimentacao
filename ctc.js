const $=(q,root=document)=>root.querySelector(q),all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const nav=$('nav'),burger=$('.hamb');
function toggle(open){burger.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
burger.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!burger.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
if($('.hero')){
 const slides=all('.slide'),keys=all('[data-slide]');
 let i=0;
 function show(n){
  i=(n+slides.length)%slides.length;
  slides.forEach((s,j)=>{s.hidden=i!==j; keys[j].setAttribute('aria-pressed',String(i===j))});
  $('#counter').textContent=String(i+1).padStart(2,'0');
 }
 keys.forEach((el,j)=>el.onclick=()=>show(j));
 all('[data-move]').forEach(el=>el.onclick=()=>show(i+Number(el.dataset.move)));
 let x,y;const hero=$('.hero');
 hero.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
 hero.ontouchend=e=>{let delta=e.changedTouches[0].clientX-x;if(Math.abs(delta)>50&&Math.abs(delta)>Math.abs(e.changedTouches[0].clientY-y)*1.5)show(i+(delta<0?1:-1))};
}
if($('.gallery')){
 const tiles=all('.tile'),filters=all('[data-filter]'),dialog=$('dialog');
 filters.forEach(f=>f.onclick=()=>{
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b===f)));
  tiles.forEach(t=>t.hidden=f.dataset.filter!=='Todas'&&t.dataset.category!==f.dataset.filter);
 });
 let current;
 function zoom(t){
  current=t;const pic=$('img',t),big=$('img',dialog);
  big.src=pic.src;big.alt=pic.alt;$('strong',dialog).textContent=pic.alt;
  if(!dialog.open)dialog.showModal()
 }
 const move=dir=>{const list=tiles.filter(t=>!t.hidden);zoom(list[(list.indexOf(current)+dir+list.length)%list.length])};
 tiles.forEach(t=>t.onclick=()=>zoom(t));
 all('[data-dir]').forEach(b=>b.onclick=()=>move(Number(b.dataset.dir)));
 $('.exit').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)};
}
const form=$('#form');
if(form){
 const service=$('#service'),review=$('#review'),file=$('input[type=file]');
 if(service){
  const requested=new URLSearchParams(location.search).get('servico');
  if(all('option',service).some(o=>o.value===requested))service.value=requested;
  service.onchange=()=>{const size=$('#size');size.disabled=size.parentElement.hidden=service.value==='locacao'};
  service.onchange()
 }
 if(file)file.onchange=()=>{const f=file.files[0];file.setCustomValidity(f&&(!/\.pdf$/i.test(f.name)||f.size>5242880)?'Selecione um PDF de até 5 MB.':'');file.reportValidity()};
 let last;
 form.onsubmit=e=>{
  e.preventDefault();
  const dl=$('dl',review);dl.replaceChildren();let text='CTC Pavimentação — '+form.dataset.title+'\nRascunho local. Nenhum dado foi enviado.\n';
  all('[name]',form).forEach(f=>{
   const value=f.type==='file'?f.files[0]?.name:f.tagName==='SELECT'?f.selectedOptions[0].textContent:f.value.trim();
   if(f.disabled||!value)return;
   const a=document.createElement('dt'),b=document.createElement('dd');
   a.textContent=f.name;b.textContent=value;dl.append(a,b);text+='\n'+f.name+'\n'+value+'\n'
  });
  if(last)URL.revokeObjectURL(last);
  last=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
  $('#save').href=last;
  form.hidden=true;review.hidden=false;review.focus();review.scrollIntoView({block:'start'})
 };
 $('#edit').onclick=()=>{form.hidden=false;review.hidden=true;form.scrollIntoView({block:'start'});$('input',form).focus({preventScroll:true})}
}
