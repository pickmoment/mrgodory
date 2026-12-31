import {build} from 'esbuild'
import {copyFile,mkdir,readFile,readdir,unlink,writeFile} from 'node:fs/promises'
import {join,posix} from 'node:path'
import {writeWorker} from './precache.mjs'

const outdir='dist'
const entries=['src/main.js','src/styles.css']
const {metafile}=await build({
  entryPoints:entries, outdir, bundle:true, format:'esm', splitting:true,
  minify:true, charset:'utf8', target:'es2022', legalComments:'inline',
  entryNames:'bundles/[name]-[hash]', chunkNames:'bundles/[name]-[hash]',
  loader:{'.png':'file'}, assetNames:'assets/[name]', metafile:true
})

const outputs=Object.keys(metafile.outputs)
const emitted=outputs.map(file=>posix.relative(outdir,file))
let html=await readFile('index.html','utf8')
for(const entry of entries){
  const output=outputs.find(file=>metafile.outputs[file].entryPoint===entry)
  if(!output || !html.includes('"'+entry+'"')) throw Error('Missing entry '+entry)
  html=html.replace('"'+entry+'"','"'+posix.relative(outdir,output)+'"')
}
await writeFile(join(outdir,'index.html'),html)

const assets=(await readdir('assets',{withFileTypes:true}))
  .filter(file=>file.isFile()).map(file=>'assets/'+file.name)
const shared=['index.html','game.webmanifest',...assets]
await mkdir(join(outdir,'assets'),{recursive:true})
for(const file of ['.nojekyll','game.webmanifest',...assets]){
  if(!emitted.includes(file)) await copyFile(file,join(outdir,file))
}

// Both the source site and the bundled site can be hosted under a subdirectory.
await writeWorker('.',[...shared,...Object.keys(metafile.inputs)])
await writeWorker(outdir,[...shared,...emitted])

// Remove only obsolete esbuild outputs from the dedicated bundle directory.
for(const name of await readdir(join(outdir,'bundles'))){
  const path='bundles/'+name
  if(/-[A-Z0-9]{8}\.(js|css)$/.test(name) && !emitted.includes(path)){
    await unlink(join(outdir,path))
  }
}
