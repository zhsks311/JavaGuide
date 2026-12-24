// 원본 VuePress 사이드바 구조(tools/sidebar.json)를 VitePress 사이드바로 변환한다.
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url));
export function genSidebar(srcDir){
  const up=JSON.parse(fs.readFileSync(path.join(here,'sidebar.json'),'utf8'));
  const gko=JSON.parse(fs.readFileSync(path.join(here,'groups.ko.json'),'utf8'));
  // 사이드바에서 줄바꿈되는 긴 제목은 짧은 메뉴 이름으로 바꾼다(문서 제목은 그대로).
  const lko=JSON.parse(fs.readFileSync(path.join(here,'labels.ko.json'),'utf8'));
  const cache=new Map();
  const info=(link)=>{ // link: '/a/b' or '/a/' -> {url,title} | null
    link=link.replace(/\.md$/,'').replace(/\/index$/,'/').replace(/\/README$/,'/');
    let f= link.endsWith('/')? path.join(srcDir,link,'README.md') : path.join(srcDir,link+'.md');
    if(!fs.existsSync(f)) f=link.endsWith('/')?path.join(srcDir,link,'index.md'):f;
    if(!fs.existsSync(f)) return null;
    if(cache.has(f)) return cache.get(f);
    const t=fs.readFileSync(f,'utf8'); let r=null;
    if(!/번역 제외/.test(t.slice(0,600))){
      const fm=t.match(/^---\n([\s\S]*?)\n---/); let title=null;
      if(fm){ const m=fm[1].match(/^title:\s*(.+)$/m); if(m) title=m[1].trim().replace(/^["']|["']$/g,'').replace(/\\"/g,'"'); }
      if(!title){ const m=t.match(/^#\s+(.+)$/m); title=m?m[1].trim():path.basename(f,'.md'); }
      r={url: link, title: lko[link]||title};
    }
    cache.set(f,r); return r; };
  const join=(prefix,l)=> l.startsWith('/')? l : (prefix+l).replace(/\/\//g,'/');
  const conv=(items,prefix)=>{ const out=[];
    for(const it of items){
      if(typeof it==='string'){ const i=info('/'+join(prefix,it).replace(/^\//,'')); if(i) out.push({text:i.title,link:i.url}); continue; }
      if(it.children){ const p= it.prefix? (it.prefix.startsWith('/')?it.prefix:prefix+it.prefix) : prefix;
        const ch=conv(it.children,p); const head= it.link? info('/'+join(p,it.link).replace(/^\//,'')) : null;
        if(ch.length) out.push({text:gko[it.text]||it.text,collapsed:it.collapsed!==false,items:ch,...(head?{link:head.url}:{})}); continue; }
      if(it.link){ if(/^https?:/.test(it.link)) continue; const i=info('/'+join(prefix,it.link).replace(/^\//,'')); if(i) out.push({text:i.title,link:i.url}); } }
    return out; };
  const sb={};
  for(const [k,v] of Object.entries(up)){ if(k==='/zhuanlan/') continue; sb[k]=conv(Array.isArray(v)?v:[v],k==='/'?'/':k); }
  // 원본 사이드바에 없는 번역 문서는 각 섹션 끝의 '그 밖의 글' 그룹에 보충한다.
  const used=new Set(); const mark=a=>a.forEach(x=>{ if(x.link) used.add(x.link); if(x.items) mark(x.items); }); Object.values(sb).forEach(mark);
  const all=[]; const w=d=>{ for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); if(e.isDirectory()) w(p); else if(e.name.endsWith('.md')) all.push('/'+path.relative(srcDir,p).replace(/\.md$/,'')); } }; w(srcDir);
  const keys=Object.keys(sb).filter(k=>k!=='/').sort((a,b)=>b.length-a.length); const extra={};
  for(const f of all){ if(f==='/index'||f.endsWith('/index')||/\/TODO$/.test(f)||used.has(f)) continue; const i=info(f); if(!i) continue;
    const k=keys.find(k=>f.startsWith(k))||'/'; (extra[k]??=[]).push({text:i.title,link:i.url}); }
  for(const [k,items] of Object.entries(extra)) sb[k].push({text:'그 밖의 글',collapsed:true,items:items.sort((a,b)=>a.link.localeCompare(b.link))});
  return sb; }
if(process.argv[1]&&process.argv[1].endsWith('gen-sidebar.mjs')&&process.argv[2]){ const s=genSidebar(process.argv[2]); const cnt=o=>Array.isArray(o)?o.reduce((a,x)=>a+(x.items?cnt(x.items):1),0):0; for(const k in s) console.log(k,cnt(s[k])); fs.writeFileSync('/tmp/sb.json',JSON.stringify(s,null,1)); }
