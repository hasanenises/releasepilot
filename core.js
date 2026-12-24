(function(root,factory){const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.ReleasePilot=core})(globalThis,function(){
'use strict';
const ignored=new Set(['.git','node_modules','library','temp','logs','obj','bin','dist','build','.godot','.venv','venv','__pycache__','.vs','coverage','.next']);
const normalize=p=>p.replace(/\\/g,'/').replace(/^\.\//,'');
const ignoredPath=p=>normalize(p).split('/').slice(0,-1).some(x=>ignored.has(x.toLowerCase()));
const inspectText=p=>/\.(?:cs|js|cjs|mjs|jsx|ts|tsx|py|json|yml|yaml|toml|ini|config|xml|gd|env|txt|md)$/i.test(p)||/^(?:\.gitignore|\.env(?:\..*)?)$/i.test(p.split('/').pop());
function analyze(files,meta={}){
 const list=files.map(f=>({...f,path:normalize(f.path)})).filter(f=>!ignoredPath(f.path));
 const paths=list.map(x=>x.path.toLowerCase()), pathSet=new Set(paths), has=p=>pathSet.has(p.toLowerCase()), match=r=>paths.some(p=>r.test(p));
 const types=[];
 if(has('projectsettings/projectversion.txt')||paths.some(p=>p.startsWith('assets/'))&&has('packages/manifest.json'))types.push('Unity');
 if(match(/\.csproj$|\.slnx?$/))types.push('.NET');
 if(has('package.json'))types.push('Node.js');
 if(has('pyproject.toml')||has('requirements.txt')||match(/\.py$/))types.push('Python');
 if(has('project.godot'))types.push('Godot');
 if(has('index.html'))types.push('Web');
 if(!types.length)types.push('General');
 const checks=[];
 const add=(id,level,title,detail,fix,evidence=[])=>checks.push({id,level,title,detail,fix,evidence});
 const basic=(id,ok,title,detail,fix,level='warn')=>add(id,ok?'pass':level,title,ok?'Found in selected project.':detail,ok?'':fix);
 basic('readme',match(/^readme(?:\.|$)/),'README','No root README found.','Add purpose, setup instructions, screenshots and usage.');
 basic('license',match(/^(?:license|licence|copying)(?:\.|$)/),'License','No root license file found.','Choose a license only if you intend to share the project.');
 basic('gitignore',has('.gitignore'),'Ignore rules','No root .gitignore found.','Ignore generated output and local configuration.');
 basic('ci',match(/^\.github\/workflows\/[^/]+\.ya?ml$|^\.gitlab-ci\.yml$|^azure-pipelines\.yml$/),'CI configuration','No recognized CI configuration found.','Add a workflow that builds and tests on pull requests. This does not verify CI success.');
 basic('tests',match(/(?:^|\/)(?:tests?|__tests__)(?:\/|$)|(?:\.test|\.spec)\.[a-z]+$|test_[^/]+\.py$|tests?\.csproj$/),'Test layout','No recognized test files or folders found.','Add a small smoke test for the main workflow.');
 const env=list.filter(f=>/(?:^|\/)\.env(?:\.[^/]+)?$/i.test(f.path)&&!/(?:example|sample|template)$/i.test(f.path));
 if(env.length)add('env','warn','Local environment files','Potentially sensitive environment files are present. Their values are never included in the report.','Keep real environment files out of source control; share a sanitized template.',env.map(f=>f.path));
 else add('env','pass','Local environment files','No non-template .env filename found.','','');
 const keyPatterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\b(?:ghp_|github_pat_|sk_live_|AKIA)[A-Za-z0-9_]{16,}\b/,/\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)\s*["']?\s*[:=]\s*["'][^"'\r\n]{12,}["']/i];
 const possible=list.filter(f=>typeof f.text==='string'&&keyPatterns.some(r=>r.test(f.text))).map(f=>f.path);
 if(possible.length)add('secrets','high','Possible hardcoded secrets','Pattern match only; false positives are possible. Matched values are intentionally hidden.','Review these files locally. If a real key was committed, revoke and rotate it.',possible);
 else add('secrets','pass','Possible hardcoded secrets','No match in inspected text; this is not a security audit.','','');
 const large=list.filter(f=>f.size>=50*1024*1024).sort((a,b)=>b.size-a.size);
 if(large.length)add('large','warn','Large source assets','At least 50 MiB; review whether these belong in Git.','Consider compression, Git LFS or external asset storage.',large.slice(0,30).map(f=>f.path+' ('+(f.size/1048576).toFixed(1)+' MiB)'));
 else add('large','pass','Large source assets','No source file above the 50 MiB threshold.','','');
 if(types.includes('Unity')){
   basic('unity-scene',match(/^assets\/.*\.unity$/),'Unity scene','No scene under Assets detected.','Add a playable scene or document how to launch the project.');
   basic('unity-version',has('projectsettings/projectversion.txt'),'Unity editor version','Unity editor version file missing.','Keep ProjectSettings/ProjectVersion.txt in source control.');
   const missing=list.filter(f=>/^Assets\//i.test(f.path)&&/\.(?:cs|unity|prefab|png|jpg|mat|asset|fbx|wav)$/i.test(f.path)&&!has(f.path+'.meta'));
   if(missing.length)add('unity-meta','high','Unity asset metadata','Asset files without matching .meta files detected.','Open the project in Unity and preserve generated .meta files to keep GUIDs stable.',missing.slice(0,30).map(f=>f.path));
   else add('unity-meta','pass','Unity asset metadata','Checked recognized asset types for adjacent .meta files.','','');
 }
 if(types.includes('Node.js'))basic('node-lock',has('package-lock.json')||has('pnpm-lock.yaml')||has('yarn.lock')||has('bun.lock')||has('bun.lockb'),'Dependency lockfile','No package-manager lockfile found.','Commit the lockfile for reproducible builds.');
 if(types.includes('Godot'))basic('godot-scenes',match(/\.tscn$/),'Godot scenes','No .tscn scene file found.','Include at least one scene in the project.');
 if(types.includes('.NET'))basic('dotnet-project',match(/\.csproj$/),'C# project file','No .csproj found.','Include project files required to build.');
 const penalty=checks.reduce((n,c)=>n+(c.level==='high'?18:c.level==='warn'?7:0),0);
 return {name:meta.name||'Project',types,files:list.length,bytes:list.reduce((a,b)=>a+b.size,0),inspected:list.filter(f=>typeof f.text==='string').length,score:Math.max(0,100-penalty),checks,partial:!!meta.partial,generated:new Date().toISOString()};
}
function markdown(r){return ['# ReleasePilot • '+r.name,'','**Heuristic readiness:** '+r.score+'/100','**Detected:** '+r.types.join(', '),'**Files:** '+r.files+' | Text files inspected: '+r.inspected,'','Read-only checks; no build or vulnerability audit performed.'+(r.partial?' Scan limits reached; results are partial.':''),'',...r.checks.flatMap(c=>['- ['+(c.level==='pass'?'x':' ')+'] **'+c.title+'** — '+c.detail,...(Array.isArray(c.evidence)?c.evidence.slice(0,30).map(e=>'  - '+e):[]),...(c.fix?['  - Next: '+c.fix]:[])])].join('\n')+'\n'}
return {analyze,markdown,ignoredPath,inspectText};
});
