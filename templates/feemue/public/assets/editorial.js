const compose = document.querySelector('#ed-compose')
if (compose) {
  const body = compose.querySelector('textarea')
  const preview = compose.querySelector('section')
  const result = compose.querySelector('output')
  const copy = compose.querySelector('button[type="button"]')
  const original = copy.textContent
  compose.oninput = () => {
    preview.hidden = true
    copy.textContent = original
    body.setCustomValidity('')
  }
  compose.onsubmit = e => {
    e.preventDefault()
    if (!body.value.trim()) {
      body.value=''
      body.reportValidity()
      return
    }
    result.textContent = compose.querySelector('select').value + '\n\n' + body.value.trim()
    preview.hidden = false
    copy.focus()
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(result.textContent)
      copy.textContent=copy.dataset.done
    } catch {
      const selection = window.getSelection()
      selection.selectAllChildren(result)
      copy.textContent=copy.dataset.select
    }
  }
}
