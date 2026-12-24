import { defineConfig } from 'vitepress'
import { genSidebar } from '../tools/gen-sidebar.mjs'

const sidebar = genSidebar('src')

export default defineConfig({
  lang: 'ko-KR',
  title: 'JavaGuide 한국어',
  description: 'JavaGuide 한국어판: Java 면접, 백엔드, 컴퓨터 기초, 분산 시스템, AI 애플리케이션 개발',
  base: '/JavaGuide/',
  srcDir: 'src',
  cleanUrls: true,
  ignoreDeadLinks: true,
  lastUpdated: false,
  sitemap: { hostname: 'https://zhsks311.github.io/JavaGuide/' },
  head: [['meta', { name: 'theme-color', content: '#3451b2' }],
         // 원본 이미지 서버(oss.javaguide.cn)는 다른 사이트의 Referer를 403으로 막으므로 Referer를 보내지 않는다.
         ['meta', { name: 'referrer', content: 'no-referrer' }],
         ['link', { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css' }]],
  markdown: {
    lineNumbers: false, image: { lazyLoading: true },
    // 제목 앵커(id)를 NFC 한글 그대로 만든다. (기본 slugify는 한글 자모를 분해해 URL이 깨진 글자처럼 보인다.)
    anchor: {
      slugify: (s: string) =>
        s.normalize('NFC').replace(/<[^>]+>/g, '').trim().toLowerCase()
          .replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'),
    },
    config(md) {
      // ```mermaid 블록은 페이지에서 필요할 때만 mermaid를 불러와 렌더링한다.
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const t = tokens[idx]
        if (t.info.trim().split(/\s/)[0] === 'mermaid')
          return `<div class="mermaid-block" data-code="${encodeURIComponent(t.content)}"></div>`
        return fence(tokens, idx, options, env, self)
      }
    },
  },
  themeConfig: {
    siteTitle: 'JavaGuide 한국어',
    nav: [
      { text: '백엔드 면접', link: '/home', activeMatch: '^/(home|java|database|distributed-system|high-performance|high-availability|system-design|tools|interview-preparation|javaguide)' },
      { text: '컴퓨터 기초', link: '/cs-basics/', activeMatch: '^/cs-basics' },
      { text: 'Go', link: '/go/', activeMatch: '^/go/' },
      { text: 'Python', link: '/python/', activeMatch: '^/python/' },
      { text: '풀스택', link: '/full-stack/', activeMatch: '^/full-stack/' },
      { text: 'AI 앱 개발', link: '/ai/', activeMatch: '^/ai/' },
      { text: 'AI 코딩', link: '/ai-coding/', activeMatch: '^/ai-coding' },
      { text: '더 읽을거리', items: [
        { text: '학습 로드맵', link: '/roadmap/' },
        { text: '오픈소스 프로젝트', link: '/open-source-project/' },
        { text: '기술 서적', link: '/books/' },
        { text: '프로그래머의 삶', link: '/high-quality-technical-articles/' },
        { text: '저자 이야기', link: '/about-the-author/' } ] },
    ],
    sidebar,
    socialLinks: [{ icon: 'github', link: 'https://github.com/zhsks311/JavaGuide' }],
    search: { provider: 'local', options: {
      // 색인 크기를 줄이기 위해 각 절의 본문은 앞부분만 색인한다.
      _render(src: string, env: any, md: any) {
        const html: string = md.render(src, env)
        return html.replace(/(<\/h[1-6]>)([\s\S]*?)(?=<h[1-6][\s>]|$)/g, (_m, h, body) => {
          const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300)
          return h + (text ? `<p>${text.replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;')}</p>` : '')
        })
      },
      locales: { root: { translations: {
      button: { buttonText: '검색', buttonAriaLabel: '검색' },
      modal: { displayDetails: '자세히 보기', resetButtonTitle: '지우기', backButtonTitle: '닫기', noResultsText: '검색 결과가 없습니다', footer: { selectText: '선택', navigateText: '이동', closeText: '닫기' } } } } } } },
    outline: { level: [2, 3], label: '이 페이지 목차' },
    docFooter: { prev: '이전 글', next: '다음 글' },
    darkModeSwitchLabel: '테마', lightModeSwitchTitle: '라이트 모드로 전환', darkModeSwitchTitle: '다크 모드로 전환',
    sidebarMenuLabel: '메뉴', returnToTopLabel: '맨 위로', langMenuLabel: '언어', skipToContentLabel: '본문으로 건너뛰기',
    footer: { message: '원문: <a href="https://javaguide.cn/" target="_blank" rel="noreferrer">JavaGuide</a>(Snailclimb, Apache-2.0) · 한국어 번역·수정본(LLM 번역)', copyright: '원본 저장소: <a href="https://github.com/Snailclimb/JavaGuide" target="_blank" rel="noreferrer">Snailclimb/JavaGuide</a>' },
  },
  vite: { build: { chunkSizeWarningLimit: 4000 } },
})
