const page=document.body.dataset.page, navEl=document.getElementById("navlist"), q=document.getElementById("q");
const NAMES={home:"홈",java:"Java","cs-basics":"컴퓨터 기초",database:"데이터베이스","distributed-system":"분산 시스템","high-performance":"고성능","high-availability":"고가용성","system-design":"시스템 설계",ai:"AI 애플리케이션","ai-coding":"AI 코딩","interview-preparation":"면접 준비",tools:"도구","open-source-project":"오픈소스 프로젝트",books:"도서",roadmap:"로드맵","high-quality-technical-articles":"기술 아티클","about-the-author":"저자 이야기",javaguide:"JavaGuide 소개"};
function render(filter){navEl.innerHTML="";const f=(filter||"").toLowerCase();
 for(const g of window.NAV){const items=g.items.filter(([h,t])=>!f||t.toLowerCase().includes(f));if(!items.length)continue;
  const d=document.createElement("details");const has=items.some(([h])=>h===page);d.open=!!f||has||g.g==="home";
  const s=document.createElement("summary");s.textContent=(NAMES[g.g]||g.g)+" ("+items.length+")";d.appendChild(s);
  for(const [h,t] of items){const a=document.createElement("a");a.href=h;a.textContent=t;if(h===page)a.className="cur";d.appendChild(a)}
  navEl.appendChild(d)}
 const cur=navEl.querySelector(".cur");if(cur&&!f)cur.scrollIntoView({block:"center"})}
render();q.addEventListener("input",()=>render(q.value));
document.getElementById("menu").addEventListener("click",()=>document.body.classList.toggle("open"));
(async()=>{
 if(document.querySelector("pre code[class^=language-]")){const hljs=(await import("https://cdn.jsdelivr.net/npm/highlight.js@11.9.0/+esm")).default;
  document.querySelectorAll("pre code[class^=language-]").forEach(el=>{try{hljs.highlightElement(el)}catch(e){}})}
 if(document.querySelector("pre.mermaid")){const m=(await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs")).default;
  m.initialize({startOnLoad:false,theme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"default"});await m.run({querySelector:"pre.mermaid"})}
 if(location.hash){const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(el)el.scrollIntoView()}
})();
