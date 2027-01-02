import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
const html=await readFile(new URL('../mi-ruta.html',import.meta.url),'utf8');
const catalog=JSON.parse(await readFile(new URL('../catalog.json',import.meta.url),'utf8'));
test('Mi ruta uses the real catalog and persists saved/completed lessons', async()=>{
 const dom=new JSDOM(html,{url:'https://example.test/mi-ruta.html',runScripts:'dangerously',beforeParse(w){w.fetch=async()=>({ok:true,json:async()=>catalog});}});
 try{
 const w=dom.window,d=w.document;
 await new Promise(resolve=>setTimeout(resolve,30));
 assert.equal(Number(d.querySelector('#total').textContent),catalog.length);
 const first=d.querySelector('article.item');
 assert.ok(first); first.querySelector('button').click();
 d.querySelector('article.item button:nth-of-type(2)').click();
 assert.equal(d.querySelector('#saved').textContent,'1');
 assert.equal(d.querySelector('#done').textContent,'1');
 assert.equal(JSON.parse(w.localStorage.getItem('open-school.mi-ruta.v1')).done.length,1);
 d.querySelector('#filter').value='pending';
 d.querySelector('#filter').dispatchEvent(new w.Event('change'));
 assert.equal(d.querySelectorAll('article.item').length,0);
 d.querySelector('#filter').value='all';
 d.querySelector('#filter').dispatchEvent(new w.Event('change'));
 d.querySelector('article.item button').click();
 assert.equal(d.querySelector('#done').textContent,'0');
 }finally{dom.window.close();}
});
