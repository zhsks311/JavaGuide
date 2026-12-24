import DefaultTheme from 'vitepress/theme'
import { nextTick, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'
import './custom.css'

let chain: Promise<void> = Promise.resolve()
async function renderMermaid() {
  await nextTick()
  const els = Array.from(document.querySelectorAll<HTMLElement>('div.mermaid-block'))
  if (!els.length) return
  const mermaid = (await import('mermaid')).default
  const dark = document.documentElement.classList.contains('dark')
  mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default', securityLevel: 'loose' })
  for (const el of els) {
    const code = decodeURIComponent(el.dataset.code || '')
    try {
      const { svg } = await mermaid.render('m' + Math.random().toString(36).slice(2), code)
      el.innerHTML = svg
    } catch (e) {
      el.innerHTML = '<pre><code></code></pre>'
      el.querySelector('code')!.textContent = code
    }
  }
}
const schedule = () => { chain = chain.then(renderMermaid).catch(() => {}) }

// 본문 그림을 누르면 화면 가득 확대한다. 링크가 걸린 그림은 링크 동작을 그대로 둔다.
function zoomImage(e: MouseEvent) {
  const img = (e.target as HTMLElement).closest<HTMLImageElement>('.vp-doc img')
  if (!img || img.closest('a')) return
  const overlay = document.createElement('div')
  overlay.className = 'img-zoom'
  const big = document.createElement('img')
  big.src = img.currentSrc || img.src
  big.alt = img.alt
  overlay.append(big)
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey) }
  const onKey = (k: KeyboardEvent) => { if (k.key === 'Escape') close() }
  overlay.addEventListener('click', close)
  document.addEventListener('keydown', onKey)
  document.body.append(overlay)
}

export default {
  extends: DefaultTheme,
  setup() {
    const route = useRoute()
    onMounted(() => {
      schedule()
      document.addEventListener('click', zoomImage)
      new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    })
    watch(() => route.path, schedule)
  },
}
