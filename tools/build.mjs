import {mkdir,copyFile,cp,writeFile} from 'node:fs/promises';
import path from 'node:path';
const root=new URL('../',import.meta.url);
for(const mode of ['basic','full']){
 const out=new URL('dist/'+mode+'/',root);
 await mkdir(out,{recursive:true});
 await copyFile(new URL('index.html',root),new URL('index.html',out));
 await cp(new URL('src/',root),new URL('src/',out),{recursive:true});
 await cp(new URL('assets/',root),new URL('assets/',out),{recursive:true});
 await writeFile(new URL('src/build-config.js',out),'export const FULL_PLATFORM='+String(mode==='full')+';\n');
 console.log('Prepared dist/'+mode);
}
