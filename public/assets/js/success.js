let firstName
try {
  firstName = sessionStorage.getItem('lotu:welcome')
  sessionStorage.removeItem('lotu:welcome')
} catch { /* Storage is optional. */ }

if (firstName) {
  document.title = "You’re on the Waitlist | Lotu"
  document.querySelector('h1').textContent = 'Thank you, ' + firstName + '!'
  document.querySelector('#welcome').textContent = 'You’re on the Lotu waitlist. We’ll be in touch about the Abuja pilot. Know someone who might be interested?'
  const back = document.querySelector('#return')
  back.href = '/'
  back.textContent = 'Back to Lotu'
}

const url = new URL('/waitlist/', location.origin).href
const text = 'Lotu is coming to Abuja for home repairs and local appointments. Take a look at the waitlist!'
const statusLine = document.querySelector('[role=status]')
const whatsapp = document.querySelector('#whatsapp')
whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url)
whatsapp.hidden = false

const copy = document.querySelector('#copy')
const manual = document.querySelector('main input')
copy.hidden = false
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(url)
    manual.hidden = true
    statusLine.textContent = 'Link copied.'
  } catch {
    manual.value = url
    manual.hidden = false
    manual.focus()
    manual.select()
    statusLine.textContent = 'Copy the selected link to share it.'
  }
})

const share = document.querySelector('#share')
share.hidden = !navigator.share
share.addEventListener('click', async () => {
  try { await navigator.share({title: 'Lotu', text, url}) }
  catch (error) {
    if (error.name !== 'AbortError') statusLine.textContent = 'Sharing is unavailable. Try copying the link.'
  }
})
