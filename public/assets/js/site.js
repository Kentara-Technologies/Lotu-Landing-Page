const toggle = document.querySelector('#toggle')
const nav = document.querySelector('#nav')
const compact = matchMedia('(max-width: 760px)')

function setMenu(open) {
  toggle.hidden = !compact.matches
  nav.hidden = compact.matches && !open
  toggle.setAttribute('aria-expanded', String(open))
}

setMenu(false)
compact.addEventListener('change', () => setMenu(false))
toggle.addEventListener('click', () => setMenu(nav.hidden))
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !toggle.hidden && !nav.hidden) {
    setMenu(false)
    toggle.focus()
  }
})
document.querySelector('header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false)
})

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('enter')
        reveal.unobserve(entry.target)
      }
    }
  })
  document.querySelectorAll('.block').forEach(section => reveal.observe(section))
}

const previews = document.querySelector('dialog')
if (previews?.showModal) {
  const expand = document.querySelector('#expand')
  expand.hidden = false
  expand.addEventListener('click', () => {
    const enlarged = previews.querySelector('.enlarged')
    if (!enlarged.children.length) {
      for (const phone of document.querySelectorAll('.devices .phone')) {
        const copy = phone.cloneNode(true)
        copy.querySelector('.status').setAttribute('aria-hidden', 'true')
        enlarged.append(copy)
      }
    }
    previews.showModal()
    previews.scrollTop = 0
  })
}
