const period = document.querySelector('#period')
const axis = document.querySelector('#axis')
function updateAxis() {
  const count = Number(period.value)
  const date = new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Lagos', day: 'numeric', month: 'short'})
  axis.replaceChildren()
  const ticks = count === 30 ? 5 : 7
  for (let index = ticks - 1; index >= 0; index--) {
    const n = Math.round(index * (count - 1) / (ticks - 1))
    const label = document.createElement('span')
    label.textContent = date.format(Date.now() - n * 86400000)
    axis.append(label)
  }
}
period.addEventListener('change', updateAxis)
updateAxis()

const filters = document.querySelector('#filters')
const emptyState = document.querySelector('tbody td span')
const start = document.querySelector('#start')
const end = document.querySelector('#end')
function updateFilters() {
  start.max = end.value
  end.min = start.value
  const active = [...filters.querySelectorAll('select,input')].filter(field => field.value.trim()).length
  emptyState.textContent = start.value && end.value && start.value > end.value
    ? 'Choose an end date on or after the start date.'
    : (active ? 'Filters selected (' + active + '). ' : '') + 'Records unavailable'
}
filters.addEventListener('input', updateFilters)
filters.addEventListener('reset', () => requestAnimationFrame(updateFilters))
filters.addEventListener('submit', event => event.preventDefault())
