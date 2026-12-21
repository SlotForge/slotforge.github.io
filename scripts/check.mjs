import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),dist=path.join(root,'dist');
const data=JSON.parse(await fs.readFile(path.join(root,'content/apps.json'),'utf8'));
const releases=JSON.parse(await fs.readFile(path.join(root,'content/releases.json'),'utf8'));
const pages=['index.html','about/index.html','library/index.html','circuit/online/index.html','timing/wiring/index.html',...Object.keys(data.apps).map(n=>n.toLowerCase()+'/index.html')];
let checks=0;
for(const file of pages){
 const text=await fs.readFile(path.join(dist,file),'utf8');
 assert.match(text,/<title>[^<]+<\/title>/);assert.match(text,/<meta name="description"/);assert.match(text,/<html lang="en"/);
 for(const [,j] of text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)){const d=[].concat(JSON.parse(j));for(const x of d)assert.equal(x['@context'],'https://schema.org',`${file}: structured data`);}
 const ids=[...text.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,`Duplicate ids in ${file}`);
 for(const [,value] of text.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(/^(?:https?:|data:|mailto:)/.test(value))continue;
  const decoded=value.replaceAll('&amp;','&');const [withQuery,anchor]=decoded.split('#');const relative=withQuery.split('?')[0];
  let destination=path.resolve(path.dirname(path.join(dist,file)),relative||'.');
  if(!relative)destination=path.join(dist,file);
  const stat=await fs.stat(destination).catch(()=>null);assert(stat,`${file}: missing ${value}`);
  if(stat.isDirectory())destination=path.join(destination,'index.html');
  await fs.access(destination);checks++;
  if(anchor&&!anchor.includes('=')&&destination.endsWith('.html')){const target=await fs.readFile(destination,'utf8');assert(target.includes(`id="${anchor}"`),`${file}: missing anchor ${value}`);}
 }
 if(file.includes('/index')&&Object.keys(data.apps).some(n=>file===n.toLowerCase()+'/index.html')){
  const n=Object.keys(data.apps).find(n=>file.startsWith(n.toLowerCase()+'/'));
  for(const [,features] of data.featureGroups[n])for(const [title] of features)assert(text.includes(title.replaceAll('&','&amp;')),`${n}: missing feature ${title}`);
  for(const asset of [...text.matchAll(/href="(https:\/\/github.com\/[^" ]+\/releases\/download\/[^" ]+)"/g)].map(m=>m[1]))assert([...releases.apps[n].assets,...(releases.apps[n].partsLists??[])].some(a=>a.url===asset),`Unverified ${n} download ${asset}`);
  if(n!=='Circuit')assert(!text.includes('Discover Circuit')&&!text.includes('Use Circuit online'),`${n}: unrelated Circuit navigation`);
 }
}
for(const [name,pictures] of Object.entries(data.galleries))for(const picture of pictures)for(const file of new Set([picture.light,picture.dark,picture.file].filter(Boolean)))await fs.access(path.join(dist,'assets/apps',name.toLowerCase(),file));
const appHtml=await fs.readFile(path.join(dist,'circuit/online/app/index.html'),'utf8');
for(const [,source] of appHtml.matchAll(/(?:src|href)="([^"]+)"/g)){
 if(/^(?:https?:|data:|#)/.test(source))continue;
 const pathname=source.split('#')[0];if(!pathname)continue;
 await fs.access(path.resolve(dist,'circuit/online/app',pathname));checks++;
}
assert.match(await fs.readFile(path.join(dist,'circuit/online/app/circuit.bundle.js'),'utf8'),/SLOTFORGE_BROWSER_ONLY/);
// The browser copy is made by hand (scripts/prepare-circuit.mjs): say so when a newer Circuit is out. A warning, so publishing goes on.
{const hosted=(await fs.readFile(path.join(dist,'circuit/online/HOSTING-NOTES.txt'),'utf8')).match(/release (v[\d.]+)/)?.[1],latest=releases.apps.Circuit.tag;
 if(latest.localeCompare(hosted??'',undefined,{numeric:true})>0)console.log(`${process.env.GITHUB_ACTIONS?'::warning title=Circuit in the browser is behind::':'WARNING: '}Try Circuit runs ${hosted}, the latest release is ${latest}. Run scripts/prepare-circuit.mjs.`);}
// The Mega wiring designer: every choice draws, and (when SlotForge Timing sits next to this folder) gives the same pins as the app.
{const vm=await import('node:vm');const load=async(f,name)=>{const ctx={console};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(await fs.readFile(f,'utf8'),ctx);return ctx[name];};
 const W=await load(path.join(dist,'assets/mega-wiring.js'),'MegaWiring');
 const timing=path.resolve(root,'../Timing/app/renderer/megalink.js'),T=await fs.access(timing).then(()=>load(timing,'SlotMega'),()=>null);
 for(let l=1;l<=16;l++)for(let m=0;m<64;m++){const p={};W.PART_KEYS.forEach((k,i)=>{p[k]=!!(m>>i&1);});
  assert.match(W.draw(l,p).svg,/^<svg /,`wiring ${l} ${m}`);assert.match(W.draw(l,p,'light').svg,/^<svg /);assert.match(W.draw(l,p,'dark',{mosfet:true,dial:true,slot:true}).svg,/^<svg /);checks++;
  if(T)assert.equal(JSON.stringify(W.layout(l,p)),JSON.stringify(T.layout(l,p)),`Mega pins differ from Timing: ${l} lanes, ${JSON.stringify(p)}`);}
 if(!T)console.log('(SlotForge Timing not found next to the website: Mega pins not compared with the app.)');
 // Uno and Nano: the guide's layouts A and B (v1.42), its pin counts, and never D0, D1, D13, A6 or A7
 const ALL={laneCalls:true,central:true,yellow:true,startLight:true,flags:true};
 const pins=(l,p)=>Object.keys(W.layout(l,W.fitted(l,'uno',p),'uno')).sort().join(' ');
 assert.equal(pins(2,ALL),'A0 A1 A2 A3 A4 A5 D10 D11 D12 D2 D3 D4 D5 D6 D7 D8 D9','layout A, step 8: 17 pins');
 assert.equal(pins(2,{sectors:true,central:true,yellow:true}),'A0 A1 A4 A5 D2 D3 D4 D5 D6 D7','layout A, step 3B');
 assert.equal(pins(8,{central:true,yellow:true,flags:true}),'A0 A1 A2 A3 A4 A5 D11 D12 D2 D3 D6 D7 D8 D9','layout B with flag lights: 14 pins');
 assert.equal(pins(8,{...ALL,sectors:true}),'A0 A1 A2 A3 A4 A5 D11 D12 D2 D3 D6 D7 D8 D9','layout B leaves out what needs a Mega');
 for(const b of ['uno','nano'])for(let l=1;l<=8;l++)for(let m=0;m<64;m++){const p={};W.PART_KEYS.forEach((k,i)=>{p[k]=!!(m>>i&1);});
  const f=W.fitted(l,b,p),lay=W.layout(l,f,b);
  for(const pin of Object.keys(lay))assert(!['D0','D1','D13','A6','A7'].includes(pin),`${b} ${l} lanes uses ${pin}`);
  const want=l*(1+(f.laneCalls?1:0)+(f.sectors?2:0))+(f.central?1:0)+(f.yellow?1:0)*2+((f.central||f.laneCalls)?1:0)+(f.startLight?7:0)+(f.flags?2:0);
  assert.equal(Object.keys(lay).length,want,`${b} ${l} lanes ${m}: two jobs on one pin`);
  assert.match(W.draw(l,f,'dark',{},b).svg,/^<svg /);checks++;}}
// llms.txt: every link on this site resolves, and every app's Markdown page has all of its features and only verified downloads.
{const SITE='https://thedutchmanjames.github.io/',llms=await fs.readFile(path.join(dist,'llms.txt'),'utf8');
 assert.match(llms,/^# SlotForge\n\n> /,'llms.txt starts with a title and a summary');
 for(const n of Object.keys(data.apps)){const md=await fs.readFile(path.join(dist,n.toLowerCase(),'index.md'),'utf8');
  assert(llms.includes(`${SITE}${n.toLowerCase()}/index.md`),`llms.txt: no link to ${n}`);
  assert.match(md,new RegExp(`^# SlotForge ${n}\n`),`${n}/index.md title`);
  for(const [,features] of data.featureGroups[n])for(const [title] of features)assert(md.includes(`**${title}**`),`${n}/index.md: missing feature ${title}`);
  for(const [,url] of md.matchAll(/\]\((https:\/\/github\.com\/[^)]+\/releases\/download\/[^)]+)\)/g))assert([...releases.apps[n].assets,...(releases.apps[n].partsLists??[])].some(a=>a.url===url),`${n}/index.md: unverified download ${url}`);
  assert((await fs.readFile(path.join(dist,n.toLowerCase(),'index.html'),'utf8')).includes(`type="text/markdown" href="${SITE}${n.toLowerCase()}/index.md"`),`${n}: no Markdown link in the page head`);}
 for(const file of ['llms.txt','llms-full.txt',...Object.keys(data.apps).map(n=>n.toLowerCase()+'/index.md')]){const text=await fs.readFile(path.join(dist,file),'utf8');
  for(const [,url] of text.matchAll(/https:\/\/thedutchmanjames\.github\.io\/([^)\s,]*)/g)){const rel=url.replace(/[.:]$/,'');const dest=path.join(dist,rel||'.');const st=await fs.stat(dest).catch(()=>null);assert(st,`${file}: missing ${SITE}${rel}`);if(st.isDirectory())await fs.access(path.join(dest,'index.html'));checks++;}}}
console.log(`Passed: ${pages.length} website pages, ${checks} local references, ${Object.keys(data.apps).length} feature sets and verified release URLs, gallery assets, Circuit entry assets, browser-mode adapter and llms.txt.`);
