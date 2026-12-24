// docs/ -> src/ 로 복사하면서 VitePress용으로 변환한다. (원본 docs/는 수정하지 않는다)
import fs from 'fs'; import path from 'path';
const [,, DOCS='../docs', SRC='src']=process.argv;
fs.rmSync(SRC,{recursive:true,force:true});
const SKIP=new Set(['.vuepress','snippets','zhuanlan']);
const walk=(d,o)=>{ fs.mkdirSync(o,{recursive:true}); for(const e of fs.readdirSync(d,{withFileTypes:true})){
  if(SKIP.has(e.name)) continue; const s=path.join(d,e.name), t=path.join(o,e.name);
  if(e.isDirectory()) walk(s,t); else if(e.name.endsWith('.drawio')) continue; else if(e.name.endsWith('.md')) fs.writeFileSync(e.name==='README.md'?path.join(o,'index.md'):t,fix(fs.readFileSync(s,'utf8'))); else fs.copyFileSync(s,t); } };
// 코드 블록 밖의 Vue 보간({{ }})이 컴파일 에러를 내지 않도록 이스케이프
function addTitle(t){ const m=t.match(/^---\n([\s\S]*?)\n---\n?/); if(!m) return t; const tm=m[1].match(/^title:\s*(.+)$/m); if(!tm) return t;
  const rest=t.slice(m[0].length); if(/^\s*#\s+\S/.test(rest.replace(/^(\s*<!--[\s\S]*?-->\s*)+/,''))) return t;
  const title=tm[1].trim().replace(/^["']|["']$/g,'').replace(/\\"/g,'"'); return m[0]+'\n# '+title+'\n'+rest; }
function fix(t){ t=addTitle(t); const L=t.split('\n'); let fence=null; 
  for(let i=0;i<L.length;i++){ const m=L[i].match(/^\s*(`{3,}|~{3,})/); if(m){ if(!fence) fence=m[1][0]; else if(m[1][0]===fence) fence=null; continue; }
    if(!fence){ const h=L[i].match(/^(#{2,6})\s+(.*⭐.*?)\s*$/); if(h&&!/\{#/.test(h[2])){ const slug=h[2].replace(/[⭐\uFE0F]/g,'').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').replace(/\s/g,'-'); L[i]=h[1]+' '+h[2]+' {#'+slug+'}'; } }
    if(!fence && /\{\{|\}\}/.test(L[i])) L[i]=L[i].replace(/\{\{/g,'&#123;&#123;').replace(/\}\}/g,'&#125;&#125;'); }
  return L.join('\n').replace(/(\]\([^)\s]*?|href="[^"]*?)README\.md/g,'$1index.md'); }
walk(DOCS,SRC);
// 원본 VuePress의 정적 파일(본문이 링크하는 인터랙티브 그림 등)을 VitePress public으로 복사
fs.cpSync(path.join(DOCS,'.vuepress/public'),path.join(SRC,'public'),{recursive:true});
// 홈 페이지: docs/README.md(front matter에 home: true)를 VitePress home 레이아웃으로 변환
const rd=fs.readFileSync(path.join(DOCS,'README.md'),'utf8'); const m=rd.match(/^---\n([\s\S]*?)\n---\n?/); const body=fix(rd.slice(m[0].length));
const home=`---
layout: home
title: JavaGuide 한국어
hero:
  name: JavaGuide
  text: Java&nbsp;면접 · 백엔드&nbsp;가이드
  tagline: 컴퓨터&nbsp;기초, 데이터베이스, 분산&nbsp;시스템, <span style="white-space:nowrap">고성능·고가용성</span>, 시스템&nbsp;설계, AI&nbsp;애플리케이션&nbsp;개발까지.
  actions:
    - theme: brand
      text: 백엔드 면접 가이드
      link: /home
    - theme: alt
      text: AI 애플리케이션 개발
      link: /ai/
    - theme: alt
      text: 원본 저장소
      link: https://github.com/Snailclimb/JavaGuide
features:
  - icon: ☕
    title: Java 핵심
    details: 기초, 컬렉션, 동시성, JVM, IO, 최신 버전 신기능까지 빈출 주제를 체계적으로 정리했습니다.
    link: /java/basis/java-basic-questions-01
  - icon: 🗄️
    title: 데이터베이스
    details: MySQL, Redis, MongoDB, Elasticsearch와 SQL 최적화, 캐시 설계를 다룹니다.
    link: /database/basis
  - icon: 🧠
    title: 컴퓨터 기초
    details: 네트워크, 운영체제, 자료구조, 알고리즘 등 백엔드 면접의 밑바탕.
    link: /cs-basics/
  - icon: 🌐
    title: 분산 · 고성능 · 고가용성
    details: 분산 락/트랜잭션, 메시지 큐, 로드 밸런싱, 장애 대응과 시스템 설계.
    link: /distributed-system/distributed-system-intro
  - icon: 🤖
    title: AI 애플리케이션 개발
    details: LLM, Prompt, Agent, RAG, MCP를 백엔드 개발자의 관점에서 정리했습니다.
    link: /ai/
  - icon: ⌨️
    title: AI 코딩 실천
    details: Claude Code, Codex 등 AI 코딩 도구의 활용법과 워크플로, 사례.
    link: /ai-coding/
---

${body}`;
fs.writeFileSync(path.join(SRC,'index.md'),home);
console.log('prepared', SRC);
