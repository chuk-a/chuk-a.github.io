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
let result=(app.slice(0,start)+library+app.slice(end)).replace(
    'new A.pF(r!==!1,q!==!1,s!==!1)', 'new A.pF(r===!0,q===!0,s===!0)'
// Blob URLs and the queue are scoped to this iframe. Don't use a persisted
// playback session for a different selection of files.
).replace('p=7\ns=10\nreturn A.d($.nZ().qi("playback-session-v1",t.z),$async$tv)', 's=9\nbreak');

function replaceOnce(sourceText, target, replacement) {
    const first = sourceText.indexOf(target);
    if (first === -1 || sourceText.indexOf(target, first + target.length) !== -1) {
        throw new Error('Expected one match for ' + target.slice(0, 70));
    }
    return sourceText.replace(target, () => replacement);
}

// ClassiPod supplies the controls and the LCD. Leave the background transparent
// so its full-viewport finish does not hide the iPod.js case.
const frameStart = result.indexOf('A.Y0.prototype={');
const frameEnd = result.indexOf('A.aqn.prototype={', frameStart);
let frame = result.slice(frameStart, frameEnd);
const lightingStart = frame.indexOf('A.fV(o,new A.aN(r,20,B.jt,o)');
const lightingEnd = frame.indexOf('A.a4g(!0', lightingStart);
if (lightingStart === -1 || lightingEnd === -1) throw new Error('Missing ClassiPod frame');
frame = frame.slice(0, lightingStart) + frame.slice(lightingEnd);
frame = replaceOnce(frame, 'new A.bo(k,s,o,o,o,m,o,B.F)', 'new A.bo(o,o,o,o,o,o,o,B.F)');
frame = replaceOnce(frame, 'B.aBt,new A.FI', 'B.qn,new A.FI');
frame = replaceOnce(frame, 'k=l.c\nm=k==null', 'k=l.c\nwindow.ipodSetFinish(l.b,k)\nm=k==null');
result = result.slice(0, frameStart) + frame + result.slice(frameEnd);
// Transparent background for the outer route only. The LCD's pages retain
// their Cupertino theme and do not inherit the body finish.
result = replaceOnce(result, 't.ea),s),r),s),s,!1,s)', 't.ea),s),r),s),B.b7,!1,s)');
result = replaceOnce(result, 'B.XK=new A.b0(20,30,20,20)', 'B.XK=new A.b0(35,35,35,14)');
result = replaceOnce(result, 'new A.a6(s.a.a-40-10,300)', 'new A.a6(s.a.a-70-10,300)');
result = replaceOnce(result, 'n=b.b+40,m=p.a', 'n=b.b+70,m=p.a');
result = replaceOnce(result, 'q.sdn(0.61)\np.sdn(0.2175)', 'q.sdn(0.622)\np.sdn(0.224)');
result = replaceOnce(result, 's=A.blY(s==null?"silver":s)', 's=A.blY(window.ipodInitialFinish??s??"black")');

// Use the same ClassiPod list and wheel for the added items. The React host
// supplies local video, photos, podcasts and utilities when selected.
const addedItems = ['Videos', 'Photos', 'Podcasts', 'Extras'];
const enumPrefix = addedItems.map((label, index) => 'new A.tZ(' + (index + 4) + ',"' + label + '")');
result = replaceOnce(result, 'B.fb=s([B.aK_,B.aK0,B.aK1,B.aK2],',
    'B.fb=s([B.aK_,' + enumPrefix.join(',') + ',B.aK0,B.aK1,B.aK2],');
const rootStart = result.indexOf('A.tZ.prototype={');
const rootEnd = result.indexOf('A.aRJ.prototype={', rootStart);
let rootMenu = result.slice(rootStart, rootEnd);
rootMenu = replaceOnce(rootMenu, 'case 3:return A.H(b,B.i,t.J).gae()}}}',
    'case 3:return A.H(b,B.i,t.J).gae();default:return this.b}}}');
rootMenu = replaceOnce(rootMenu, 'q.cH(new A.aRJ(q,a))\ncase 2:switch(a.a)',
    'q.cH(new A.aRJ(q,a))\nif(a.a>=4){window.ipodOpenSection(a.b);s=3;break}\ncase 2:switch(a.a)');
rootMenu = replaceOnce(rootMenu, 'new A.aRL(p),4,o,o,B.hq', 'new A.aRL(p),B.fb.length,o,o,B.hq');
rootMenu = replaceOnce(rootMenu, 'switch(B.fb[s.gcR()].a){case 0:', 'switch(B.fb[s.gcR()].a){default:case 0:');
result = result.slice(0, rootStart) + rootMenu + result.slice(rootEnd);
result = replaceOnce(result, 'gc_(){return"Menu"},\ngaH(){return"Music"},\ngae(){return"Now Playing"}',
    'gc_(){return"iPod"},\ngaH(){return"Music"},\ngae(){return"Now Playing"}');

// Storefront branding. Keep the upstream legal attribution in the host's help.
const playerName = /ga7\(\)\{return"classipod[^"\n]*"\}/gi;
if (!playerName.test(result)) throw new Error('Missing localized player name');
result = result.replaceAll(playerName, 'ga7(){return"iPod Mongolia"}');
result = replaceOnce(result, 'B.aLd,B.aLe,B.aLf],A.aa("F<f4>"))',
    'B.aLd,B.aLe],A.aa("F<f4>"))');
result = replaceOnce(result, 'new A.aWx(r,p),19,q,q,', 'new A.aWx(r,p),B.ea.length,q,q,');
result = replaceOnce(result,
    'case 22:s=37\nreturn A.d(A.b73(A.cN("https://buymeacoffee.com/adeeteya",0,null),B.ZK),$async$j8)\ncase 37:s=3',
    'case 22:s=3');
result = replaceOnce(result, 'new A.qo(A.H(a,B.i,s).gbW(),"Aditya",q)',
    'new A.qo("Made by","iPod Mongolia",q)');

// Adapt individual browse screens without adding artwork entries to the
// audio library used by Songs, shuffle and playlists.
function editWidget(name, edit) {
    const startIndex = result.indexOf('A.' + name + '.prototype={\n');
    const next = /\nA\.\w+\.prototype=\{/.exec(result.slice(startIndex + 1));
    const endIndex = next ? startIndex + 1 + next.index : -1;
    if (startIndex === -1 || endIndex === -1) throw new Error('Missing widget ' + name);
    result = result.slice(0, startIndex) + edit(result.slice(startIndex, endIndex)) + result.slice(endIndex);
}

// The wheel lettering is printed on the case. The LCD uses tighter menu text
// and two equally weighted lines beneath the Cover Flow artwork.
const wheelLabel = 'A.iW(o,o,i.r,o,o,o,o,o,o,o,o,16,o,o,B.aA,o,o,!0,o,o,o,o,o,o,o,o)';
editWidget('aPc', widget => {
    const colors = replaceOnce(widget, 'i=p.e,h=i.d,',
        'i=p.e,w=window.frameElement?.wheelFinish?A.blY(window.frameElement.wheelFinish).gpG(0):i,h=w.d,');
    return replaceOnce(replaceOnce(colors, 'e=i.w', 'e=w.w'), wheelLabel,
        'A.iW(o,o,w.r,o,o,o,o,o,"Inter",o,o,18.5,o,o,B.jO,o,o,!0,o,1.2,o,o,o,o,o,o)');
});
editWidget('uU', widget => replaceOnce(widget, 'if(s.e||s.d)return',
    'if(s.e||s.d||window.frameElement?.clickerEnabled===false)return'));

const lcdStyles = `B.ipodMenuType=new A.R(!0,null,null,"Inter",null,null,19,B.aA,null,-0.25,null,null,1.1,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
B.ipodCoverType=new A.R(!0,null,null,"Helvetica",null,null,20,B.aA,null,0,null,null,1.05,null,null,null,null,null,null,null,null,null,null,null,null,null,null)
`;
result = replaceOnce(result, 'B.dc=new A.R(', lcdStyles + 'B.dc=new A.R(');
editWidget('kI', widget => replaceOnce(widget, 'B.dc.ei(', 'B.ipodMenuType.ei('));
editWidget('ns', widget => widget.replaceAll('B.dc.ei(', 'B.ipodMenuType.ei('));

const withCovers = 'A.ipodCoverAlbums';
editWidget('FC', widget => widget.replaceAll('p.t(0,o,n)', withCovers + '(p.t(0,o,n))'));
editWidget('Pq', widget => replaceOnce(widget, 's=J.aW(n.t(0,$.eR(),t.u))',
    's=J.aW(' + withCovers + '(n.t(0,$.eR(),t.u)))'));
editWidget('Lc', widget => replaceOnce(widget, 'q=r.gL().t(0,$.eR(),t.u),p=J.ak(q)',
    'q=' + withCovers + '(r.gL().t(0,$.eR(),t.u),true),p=J.ak(q)'));
editWidget('LD', widget => {
    const selected = 'r.toString\nA.lR(r,"coverFlowSelection",s,B.D,t.X)';
    return replaceOnce(widget, selected, 'if(J.cE(s.d)){window.ipodOpenAlbum(s.a,s.c,s.b);return}\n' + selected)
        .replaceAll('B.bV.a6H(B.ar)', 'B.ipodCoverType.a6H(B.ar)')
        .replace('B.iv,A.bc(J.ab(', 'new A.aN(null,1,null,null),A.bc(J.ab(')
        .replaceAll('q.gL().t(0,$.eR(),t.u)', withCovers + '(q.gL().t(0,$.eR(),t.u))')
        .replaceAll('this.gL().t(0,$.eR(),t.u)', withCovers + '(this.gL().t(0,$.eR(),t.u))')
        .replaceAll('j.t(0,i,h)', withCovers + '(j.t(0,i,h))');
});
editWidget('anb', widget => replaceOnce(widget, 'q=J.yg(s.i(o,b).d).go',
    'q=A.oO(s.i(o,b).d)?.go ?? false'));
editWidget('apo', widget => replaceOnce(widget, 'J.yg(o.i(p,q).d).toString\n', ''));

// Use one list for row rendering, wheel selection, taps and long presses.
editWidget('a8D', widget => widget
    .replace('gdQ(){return this.gL().t(0,$.eR(),t.u)}',
        'gdQ(){return A.ipodBrowseAlbums(this.gL().t(0,$.eR(),t.u))}')
    .replaceAll('m.t(0,l,k)', 'o.gdQ()')
    .replace('J.ab(p.gL().t(0,$.eR(),t.u),a-1)', 'J.ab(p.gdQ(),a-1)')
    .replace('case 5:o=p.c', 'case 5:if(A.ipodOpenCover(J.ab(p.gdQ(),a-1))){s=1;break}o=p.c')
    .replace('}else{s.toString\nA.ec(s,q,J.ab(r.gL().t(0,$.eR(),t.u),a-1),B.D,B.M)}',
        '}else{const album=J.ab(r.gdQ(),a-1);if(A.ipodOpenCover(album))return;s.toString\nA.ec(s,q,album,B.D,B.M)}'));
editWidget('aLt', widget => replaceOnce(widget, 'this.a.gL().t(0,$.eR(),t.u)', 'this.a.gdQ()'));
editWidget('aLu', widget => replaceOnce(widget, 's.gL().t(0,$.eR(),t.u)', 's.gdQ()'));

editWidget('a92', widget => widget
    .replace('gdQ(){return this.gL().t(0,$.ut(),t.yp)}',
        'gdQ(){return A.ipodBrowseArtists(this.gL().t(0,$.ut(),t.yp))}')
    .replaceAll('m.t(0,l,k)', 'o.gdQ()')
    .replace('p.gL().t(0,$.ut(),t.yp)', 'p.gdQ()'));
editWidget('aMh', widget => replaceOnce(widget, 'this.a.gL().t(0,$.ut(),t.yp)', 'this.a.gdQ()'));
editWidget('aMi', widget => replaceOnce(widget, 's.gL().t(0,$.ut(),t.yp)', 's.gdQ()'));
editWidget('Ua', widget => widget
    .replace('q=J.ak(r)', 'albums=A.ipodBrowseAlbums(r,s),q=J.ak(albums)')
    .replace('if(q.gv(r)===1)return new A.yp(q.gd3(r)',
        'if(q.gv(albums)===1&&!J.cE(q.gd3(albums).d))return new A.yp(q.gd3(albums)'));
editWidget('a91', widget => widget
    .replace('gdQ(){return this.gL().t(0,$.Qw().$1(this.a.d),t.u)}',
        'gdQ(){return A.ipodBrowseAlbums(this.gL().t(0,$.Qw().$1(this.a.d),t.u),this.a.d)}')
    .replaceAll('case 0:q.cH(', `case 0:{
const album=a===0?q.QH():J.ab(q.gdQ(),a-1);
if(J.cE(album.d)&&A.ipodOpenCover(a===0?q.gdQ()[0]:album))return A.i(null,r);
}q.cH(`));

result = replaceOnce(result, '""+J.aW(b.t(0,$.ut(),t.yp))',
    '""+J.aW(A.ipodBrowseArtists(b.t(0,$.ut(),t.yp)))');
result = replaceOnce(result, '""+J.aW(b.t(0,$.eR(),t.u))',
    '""+J.aW(A.ipodBrowseAlbums(b.t(0,$.eR(),t.u)))');

const coverAdapter = `A.ipodCoverAlbums=function(albums,featuredOnly=false) {
  const covers=window.ipodCovers;
  const remaining=Array.from(albums).filter(album=>!window.ipodDemoCovers.has(album.b));
  const featured=covers.map(cover=>{
    const match=remaining.findIndex(album=>album.a===cover.album&&album.c===cover.artist);
    if(match!==-1)return remaining.splice(match,1)[0];
    return new A.df(cover.album,cover.cover,cover.artist,A.c([],t.r));
  });
  return A.c(featuredOnly?featured:[...featured,...remaining],t.u);
};
const catalogOrder = new Intl.Collator('mn', {numeric:true,sensitivity:'base'});
A.ipodBrowseAlbums=function(albums,artist) {
  const entries = Array.from(albums);
  for (const cover of window.ipodCovers) {
    if (artist && cover.artist !== artist) continue;
    if (!entries.some(album => album.a === cover.album && album.c === cover.artist)) {
      entries.push(new A.df(cover.album,cover.cover,cover.artist,A.c([],t.r)));
    }
  }
  entries.sort((left,right) => catalogOrder.compare(left.a,right.a) || catalogOrder.compare(left.c,right.c));
  return A.c(entries,t.u);
};
A.ipodBrowseArtists=function(artists) {
  const names = new Set(artists);
  for (const cover of window.ipodCovers) names.add(cover.artist);
  return A.c([...names].sort(catalogOrder.compare),t.s);
};
A.ipodOpenCover=function(album) {
  if (!album || !J.cE(album.d)) return false;
  window.ipodOpenAlbum(album.a,album.c,album.b);
  return true;
};\n`;
result = replaceOnce(result, 'A.FC.prototype={', coverAdapter + 'A.FC.prototype={');

if (result.includes('playback-session-v1')) throw new Error('Missing session hook');
if(result.includes('/test/test_files/')) throw new Error('Unexpected external demo');
writeFileSync(new URL('main.dart.js',destination),result);
writeFileSync(new URL('flutter_bootstrap.js',destination),
    loader.slice(0,loader.lastIndexOf('_flutter.loader.load({'))+
    '_flutter.loader.load({config:{canvasKitBaseUrl:new URL("./canvaskit/",document.baseURI).href,canvasKitVariant:"full"}});\n');
