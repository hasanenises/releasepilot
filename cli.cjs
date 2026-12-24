#!/usr/bin/env node
const fs=require('node:fs/promises'),path=require('node:path'),core=require('./core.js');
async function main(){
 const args=process.argv.slice(2);
 if(!args.length||args.includes('--help')){console.log('Usage: node cli.cjs <directory> [--json] [--strict]');return}
 const root=path.resolve(args[0]),files=[];let partial=false, inspected=0;
 async function walk(dir){
   for(const e of await fs.readdir(dir,{withFileTypes:true})){
     if(files.length>=20000){partial=true;return}
     const abs=path.join(dir,e.name),rel=path.relative(root,abs).split(path.sep).join('/');
     if(e.isSymbolicLink())continue;
     if(e.isDirectory()){if(!core.ignoredPath(rel+'/file'))await walk(abs);continue}
     if(!e.isFile()||core.ignoredPath(rel))continue;
     try{const st=await fs.stat(abs);const f={path:rel,size:st.size};
      if(st.size<=131072&&core.inspectText(rel)&&inspected<2000){f.text=await fs.readFile(abs,'utf8');inspected++}
      else if(core.inspectText(rel))partial=true;
      files.push(f);
     }catch{partial=true}
   }
 }
 await walk(root);
 const r=core.analyze(files,{name:path.basename(root),partial});
 console.log(args.includes('--json')?JSON.stringify(r,null,2):core.markdown(r));
 if(args.includes('--strict')&&r.checks.some(c=>c.level==='high'))process.exitCode=2;
}
main().catch(e=>{console.error('Scan failed:',e.message);process.exitCode=1});
