// Rebuild the self-hosted player from the pinned, compiled ClassiPod web release.
// Usage: node scripts/prepare-classipod.mjs <directory with upstream main.dart.js and flutter_bootstrap.js>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { argv } from 'node:process';

const destination = new URL('../public/ipods/classipod/',import.meta.url);
function source(name, hash) {
    const data = readFileSync(join(argv[2],name),'utf8');
    if (createHash('sha256').update(data).digest('hex') !== hash) throw new Error('Unexpected ClassiPod release');
    return data;
}
const app = source('main.dart.js','2b6324123ce172a5bfd55c7d5429a2ffe872b46fcf28acd281a839b146b3aa73');
const loader = source('flutter_bootstrap.js','2e27cd74422ef575f056f46dbb04e1948596c2316db59e3e13dce8a7cc461644');
const start = app.indexOf('s($,"bFC","bjF",');
const end = app.indexOf('s($,"bE4","bj6",',start);
if (start < 0 || end < start) throw new Error('Missing library hook');
// Replace only the demo library factory. The player still builds its own Dart
// Song instances; user metadata is data, never inserted into executable text.
const library = `s($,"bFC","bjF",()=>A.c(window.ipodTracks.map((tr,idx)=>{
const id=idx+1,artist=tr.artist||"Unknown Artist"
return A.w1(artist,null,1,tr.album||tr.title,192000,null,1,tr.src,
A.c([tr.genre||"Other"],t.s),false,null,tr.mime||"image/png",id,0,null,null,null,null,null,null,
tr.cover,A.c([artist],t.s),Math.round(1000*tr.duration),tr.title,id,null)
}),t.r))
`;
// Default to the regular menu on the storefront. The built-in tutorial is
// still available in Settings, and an explicit preference takes precedence.
const result=(app.slice(0,start)+library+app.slice(end)).replace(
    'new A.pF(r!==!1,q!==!1,s!==!1)', 'new A.pF(r===!0,q===!0,s===!0)'
// Blob URLs and the queue are scoped to this iframe. Don't use a persisted
// playback session for a different selection of files.
).replace('p=7\ns=10\nreturn A.d($.nZ().qi("playback-session-v1",t.z),$async$tv)', 's=9\nbreak');
if (result.includes('playback-session-v1')) throw new Error('Missing session hook');
if(result.includes('/test/test_files/')) throw new Error('Unexpected external demo');
writeFileSync(new URL('main.dart.js',destination),result);
writeFileSync(new URL('flutter_bootstrap.js',destination),
    loader.slice(0,loader.lastIndexOf('_flutter.loader.load({'))+
    '_flutter.loader.load({config:{canvasKitBaseUrl:new URL("./canvaskit/",document.baseURI).href,canvasKitVariant:"full"}});\n');
