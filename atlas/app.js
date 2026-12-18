const $=id=>document.getElementById(id),el=(tag,value)=>{let n=document.createElement(tag);n.textContent=value;return n}
let catalog=await fetch('catalog.json').then(r=>r.json()),filtered=[],page=0,current,completed=new Set(JSON.parse(localStorage.atlasDone||'[]'))
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
for(let g of new Set(catalog.map(x=>x.group)))$('area').add(new Option(g.replaceAll('-',' '),g))
function render(){
 filtered=catalog.filter(x=>(!$('lang').value||x.lang===$('lang').value)&&(!$('area').value||x.group===$('area').value)&&norm([x.title,x.group,x.path].join(' ')).includes(norm($('q').value.trim())))
 $('done').textContent=catalog.length+' materiales · '+completed.size+' completados en este navegador'
 $('results').replaceChildren()
 $('count').textContent=filtered.length+' resultados · Página '+(page+1)+' de '+Math.max(1,Math.ceil(filtered.length/8))
 for(let x of filtered.slice(page*8,page*8+8)){let b=el('button',x.title);b.append(el('span',x.lang+(completed.has(x.id)?' ✓':' ↗')));b.onclick=()=>openItem(x);$('results').append(b)}
 $('prev').disabled=!page;$('next').disabled=(page+1)*8>=filtered.length
}
async function openItem(x){
 current=x;let body=$('lesson');body.replaceChildren(el('p','Cargando…'));if(!$('reader').open)$('reader').showModal()
 $('mark').textContent=completed.has(x.id)?'Desmarcar':'Completar'
 $('advance').disabled=x===filtered.at(-1)
 let blocks=await fetch('data/'+x.id+'.json').then(r=>r.json());if(current!==x)return
 body.replaceChildren(el('small',x.source+' / '+x.lang))
 for(let [tag,txt] of blocks)body.append(el(tag==='pre'?'pre':tag.startsWith('h')?'h3':'p',tag==='li'?'• '+txt:txt))
 let a=el('a','Fuente original ↗');a.href='https://github.com/belentani7/'+x.source+'/blob/'+x.sha+'/'+x.path;a.target='_blank';body.append(a);$('reader').scrollTop=0
}
$('closeBtn').onclick=()=>$('reader').close()
$('advance').onclick=()=>{let i=filtered.indexOf(current)+1;page=Math.floor(i/8);render();openItem(filtered[i])}
$('mark').onclick=()=>{let id=current.id;if(completed.has(id))completed.delete(id);else completed.add(id);localStorage.atlasDone=JSON.stringify([...completed]);render();$('mark').textContent=completed.has(id)?'Desmarcar':'Completar'}
for(let id of ['q','lang','area'])$(id).oninput=()=>{page=0;render()}
$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};render()
$('check').onclick=()=>{let notes=[];$('code').value.split('\n').forEach((line,i)=>{
 if(line.trim().startsWith('#'))return
 for(let [re,msg] of [[/\b(eval|exec)\s*\(/,'Evita ejecutar texto como código.'],[/^\s*except\s*:/,'Captura excepciones específicas.'],[/def .*=\s*(\[\]|\{\})/,'Usa None y crea el valor mutable dentro de la función.'],[/^\s*from .* import \*/,'Importa nombres explícitos.']])if(re.test(line))notes.push('Línea '+(i+1)+' · '+msg)
});$('report').textContent=notes.join('\n')||'Sin coincidencias en las cuatro reglas locales. Comprueba también la sintaxis con la API.'}
let s=await fetch('stats.json').then(r=>r.json())
$('summary').textContent=s.repos+' repositorios · '+s.branches+' ramas · '+s.trees+' árboles de archivos distintos'
for(let [k,n] of Object.entries(s.tech)){let d=el('div',k+' · '+n),bar=el('progress','');bar.max=s.branches;bar.value=n;d.append(bar);$('charts').append(d)}
