// Copy buttons: put the command on the clipboard and say so for a moment.
document.querySelectorAll('.copy').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      button.textContent = 'copied'
      button.classList.add('done')
    } catch {
      button.textContent = 'select it'
    }
    setTimeout(() => {
      button.textContent = 'copy'
      button.classList.remove('done')
    }, 1500)
  })
})
