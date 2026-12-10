import { useEffect } from 'react'

/* Entrance for the parts of every section: each [data-reveal] rises in once as
   it enters, staggered within its section. Content is visible without script
   (the hidden state only exists under html.reveal-on). */
export function useReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = document.documentElement
    root.classList.add('reveal-on')
    const els = [...document.querySelectorAll('[data-reveal]')]
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        const el = e.target
        const sib = [...(el.closest('section, footer')?.querySelectorAll('[data-reveal]') || [])]
        const i = Math.max(0, sib.indexOf(el))
        el.style.setProperty('--d', `${Math.min(i, 6) * 75}ms`)
        el.classList.add('is-in')
        io.unobserve(el)
      })
    }, { rootMargin: '0px', threshold: 0 })
    els.forEach((el) => io.observe(el))
    return () => { io.disconnect(); root.classList.remove('reveal-on') }
  }, [])
}
