// Turns the Circuit release source into the browser-only copy at public/circuit/online.
// Usage: download the release's source (github.com/theDutchmanJames/SlotForgeCircuit, tag zip) and unpack it to
// .cache/circuit-<tag>-src/, then run: node scripts/prepare-circuit.mjs [tag]   (default: the tag in content/releases.json)
// Since v0.7.0 Circuit is TypeScript: the storage guard goes into the unpacked source, which is then bundled with Circuit's own build.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
const tag=process.argv[2]??JSON.parse(await fs.readFile(path.join(root,'content/releases.json'),'utf8')).apps.Circuit.tag;
const unpacked=path.join(root,`.cache/circuit-${tag}-src`);
const [folder]=(await fs.readdir(unpacked,{withFileTypes:true})).filter(d=>d.isDirectory());
if(!folder)throw Error(`No unpacked Circuit source in ${unpacked}`);
const source=path.join(unpacked,folder.name);
const target=path.join(root,'public/circuit/online');
// The guard: the hosted copy never looks for Circuit's local disk service.
const storage=path.join(source,'app/local-workspace.ts');
let storageCode=await fs.readFile(storage,'utf8');
const guard='if ((globalThis as { SLOTFORGE_BROWSER_ONLY?: boolean }).SLOTFORGE_BROWSER_ONLY === true) return;';
if(!storageCode.includes(guard)){
 const expected=/async function init\(\)\s*\{/;
 if(!expected.test(storageCode))throw Error('Circuit storage adapter changed; review before preparing a browser build.');
 await fs.writeFile(storage,storageCode.replace(expected,m=>`${m}\n  ${guard}`));
}
const run=command=>execSync(command,{cwd:source,stdio:'inherit',env:{...process.env,ELECTRON_SKIP_BINARY_DOWNLOAD:'1'}});
if(!await fs.access(path.join(source,'node_modules/esbuild')).then(()=>true,()=>false)){
 run('npm ci --ignore-scripts --no-audit --no-fund');
 run('node node_modules/esbuild/install.js');
}
run('node desktop/build-app.cts');
await fs.rm(target,{recursive:true,force:true});
await fs.mkdir(target,{recursive:true});
// Only what the browser loads: no TypeScript sources, tests, source maps or development notes.
const skip=/(?:\.c?ts|\.map|\.py|\.zip|\.icns)$|[\\/]app[\\/](?:[^\\/]+\.txt|validation\.json|package\.json|package-files\.json|guides)$|[\\/]track-packs[\\/]tools$/;
for(const dir of ['app','designs','track-packs'])await fs.cp(path.join(source,dir),path.join(target,dir),{recursive:true,filter:f=>!skip.test(f)});
for(const file of ['LICENSE','THIRD-PARTY-NOTICES.txt'])await fs.copyFile(path.join(source,file),path.join(target,file));
for(const name of (await fs.readdir(path.join(target,'app'))).filter(f=>f.endsWith('.bundle.js'))){
 const file=path.join(target,'app',name);
 await fs.writeFile(file,(await fs.readFile(file,'utf8')).replace(/\n\/\/# sourceMappingURL=.*\s*$/,'\n'));
}
const index=path.join(target,'app/index.html');
let html=await fs.readFile(index,'utf8');
for(const marker of ['<head>','<footer class="statusbar">'])if(!html.includes(marker))throw Error(`Circuit index.html no longer contains ${marker}; review before preparing a browser build.`);
html=html.replace('<head>','<head><script src="host-mode.js"></script>');
html=html.replace('<footer class="statusbar">','<footer class="statusbar"><a href="../" style="margin-right:12px">← Circuit website</a>');
// The website's starting options for the piece list: only "All folders in one list" is on, at every start.
// "Ready to place only" was removed in Circuit 0.11.0; it is switched off only where it still exists.
html=html.replace('<input id="buildable" type="checkbox" checked />','<input id="buildable" type="checkbox" autocomplete="off" />');
const startOff={'<input id="search-all" type="checkbox" />':'<input id="search-all" type="checkbox" autocomplete="off" />'};
for(const [from,to] of Object.entries(startOff)){
 if(!html.includes(from))throw Error(`Circuit index.html no longer contains ${from}; review the website's starting options.`);
 html=html.replace(from,to);
}
const startOptions={'slotforge.catalogue-all.v1':'true','slotforge.mirror-new.v1':'false','slotforge.piece-colours.v1':'false'};
const appCode=await fs.readFile(path.join(source,'app/app.ts'),'utf8');
for(const key of Object.keys(startOptions))if(!appCode.includes(`localStorage.getItem('${key}')`))throw Error(`Circuit no longer reads ${key}; review the website's starting options.`);
await fs.writeFile(index,html);
await fs.writeFile(path.join(target,'app/host-mode.js'),'// Browser-only hosting adapter; preserves Circuit’s built-in browser persistence.\nglobalThis.SLOTFORGE_BROWSER_ONLY=true;\n// The website always starts with these piece list options.\ntry {\n'+Object.entries(startOptions).map(([key,value])=>`  localStorage.setItem('${key}', '${value}');\n`).join('')+'} catch {}\n');
await fs.writeFile(path.join(target,'HOSTING-NOTES.txt'),`SlotForge Circuit browser edition\nBased on official release ${tag}:\nhttps://github.com/theDutchmanJames/SlotForgeCircuit/releases/tag/${tag}\n\nWebsite adaptation on ${new Date().toISOString().slice(0,10)}:\n- Bundled the app from its source with its own build; kept the app, designs and track-packs files the browser needs.\n- Added host-mode.js and a guard in LocalWorkspace.init to select the existing browser mode without probing a local disk service.\n- Set the piece list options at every start: All folders in one list on; Search every pack, Mirror new pieces and Colour pieces by size off.\n- Added a return link to the Circuit website in the status bar.\n- Retained the original licence and third-party notices.\n\nNo local helper, installation scripts, server or user data are hosted.\nBrowser and installed workspaces remain separate. Export workspace backups before clearing site data or changing browser origins.\n`);
console.log(`Prepared Circuit ${tag} for browser-only static hosting.`);
