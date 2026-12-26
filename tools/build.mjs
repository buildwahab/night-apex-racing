import { build as bundle } from 'esbuild';
import { mkdir, writeFile, readFile, rename, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export async function build(prod=true) {
  const out = await bundle({
    define:{__DEV__:String(!prod)},
    entryPoints: ['src/main.js'], bundle:true, minify:prod, write:false,
    outdir:'dist', format:'iife', target:'es2022', legalComments:'inline',
    loader:{'.woff2':'dataurl','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl','.svg':'text','.glsl':'text'}
  });
  const read = ext => out.outputFiles.find(f=>f.path.endsWith(ext))?.text || '';
  // Keep all third-party notices with copies of the single downloadable file.
  const licenses=(await readdir('licenses')).filter(n=>n.endsWith('.txt')).sort();
  const notices=(await Promise.all(licenses.map(async n=>
      n+'\n\n'+(await readFile('licenses/'+n,'utf8')).trim()))).join('\n\n')
      .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const icon='data:image/svg+xml;base64,'+(await readFile('src/crest.svg')).toString('base64');
  const html = (await readFile('src/index.html','utf8'))
    .replace('__ICON__',icon)
    .replace('__NOTICES__',()=>notices)
    .replace('/* STYLE */',()=>read('.css'))
    .replace('/* CODE */',()=>read('.js').replace(/<\/script/gi, '<\\/script'));
  if (prod) {
    await mkdir('dist',{recursive:true});
    const path = 'dist/index.html';
    await writeFile(path+'.part',html);
    await rename(path+'.part',path);
    console.log('Built',resolve(path),Buffer.byteLength(html),'bytes');
  }
  return html;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) await build();
