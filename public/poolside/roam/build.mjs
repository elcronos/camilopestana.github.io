import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs';
const images={};
for(const f of readdirSync('assets').filter(n=>n.endsWith('.webp')).sort()){
  images[f.slice(0,-5)]='data:image/webp;base64,'+read('assets/'+f).toString('base64');
}
const bundle=await build({entryPoints:['src/app.js'],bundle:true,minify:true,legalComments:'inline',target:'es2020',write:false});
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=read('template.html','utf8')
 .replace('/*ASSETS*/{}',()=>JSON.stringify(images))
 .replace('/*APP*/',()=>script);
write('index.html',html);
console.log('Standalone index.html',Buffer.byteLength(html),'bytes');
