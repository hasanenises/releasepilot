const test=require('node:test'),assert=require('node:assert/strict'),core=require('../core.js');
const f=(path,text='',size=20)=>({path,size,text});
test('Unity recognition and missing meta',()=>{const r=core.analyze([f('ProjectSettings/ProjectVersion.txt'),f('Assets/Game.unity')]);assert(r.types.includes('Unity'));assert.equal(r.checks.find(x=>x.id==='unity-meta').level,'high');});
test('generated directories excluded',()=>{const r=core.analyze([f('Library/a.cs'),f('node_modules/a.js'),f('README.md')]);assert.equal(r.files,1);});
test('secret evidence contains file name only',()=>{const secret='ghp_'+ 'z'.repeat(36);const r=core.analyze([f('settings.json',secret)]);assert.equal(r.checks.find(x=>x.id==='secrets').level,'high');assert(!JSON.stringify(r).includes(secret));});
test('Node lockfile and checks',()=>{const r=core.analyze([f('package.json'),f('package-lock.json'),f('README.md'),f('LICENSE'),f('.gitignore'),f('.github/workflows/test.yml'),f('tests/a.js')]);assert.equal(r.score,100);assert(r.types.includes('Node.js'))});
test('large file threshold',()=>{const r=core.analyze([f('asset.bin','',50*1024*1024)]);assert.equal(r.checks.find(x=>x.id==='large').level,'warn')});
test('markdown output',()=>{const r=core.analyze([f('README.md')],{name:'Demo',partial:true});assert(core.markdown(r).includes('Demo'));assert(core.markdown(r).includes('partial'))});
