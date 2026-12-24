const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('assets/experience.js','utf8');
const start=script.indexOf('const editorialIntros='),end=script.indexOf('function content(target,index,items)',start);
assert(start>=0&&end>start);
const sandbox={chapter:null,selected:null,paragraphs:[],headings:[]};
vm.createContext(sandbox);vm.runInContext(script.slice(start,end)+'\nthis.read=()=>({front:editorialFront,headings,lead:editorialLead,paragraphs});this.spec=editorialIntros;',sandbox);
const catalog=JSON.parse(fs.readFileSync('published/reader-data.json','utf8'));
assert.equal(catalog.length,38);
const norm=s=>s.replace(/\s+/g,' ').trim();
const tests=[];
for(const {slug} of catalog){
 const chapter=JSON.parse(fs.readFileSync('published/chapters/'+slug+'.json','utf8'));
 sandbox.chapter=chapter;sandbox.selected={slug};vm.runInContext('textParts()',sandbox);
 const {front,headings,lead,paragraphs}=sandbox.read();
 const original=norm(chapter.pages.join(' '));
 const output=norm([...front,...headings,...lead,...paragraphs].join(' '));
 assert.equal(output,original,'Token preservation '+slug);
 assert(chapter.pages.every(x=>typeof x==='string'&&x.trim()),'Nonempty input '+slug);
 if(sandbox.spec[slug]){
  assert.equal(headings.join('|'),sandbox.spec[slug].heading.join('|'),'Exact heading '+slug);
  assert.equal(front.join('|'),(sandbox.spec[slug].front||[]).join('|'));
  assert.equal(lead.join('|'),(sandbox.spec[slug].lead||[]).join('|'));
 }
 tests.push({slug,words:original.split(' ').length,unchanged:true,corrected:!!sandbox.spec[slug],heading:headings.join(' / ')});
}
console.log(JSON.stringify({catalogue:tests.length,corrected:tests.filter(t=>t.corrected).length,all_words_preserved:true,tests},null,2));
