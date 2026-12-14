(() => {
  const panel = document.querySelector('#reader-filter');
  if (panel) {
    const cards = [...document.querySelectorAll('.grid article.card')];
    const fields = [...panel.querySelectorAll('select')];
    const update = () => {
      let count = 0;
      for (const card of cards) {
        card.hidden = !fields.every(f => !f.value || card.dataset[f.name].split(' ').includes(f.value));
        if (!card.hidden) count++;
      }
      panel.querySelector('output').textContent = count ? count+' of '+cards.length+' books' : 'No matches. Try another filter.';
    };
    panel.addEventListener('change', update);
    panel.querySelector('button').onclick = () => {fields.forEach(f=>f.value=''); update()};
    panel.hidden = false;
    update();
  }
  const button = document.querySelector('#reader-share');
  if (!button) return;
  button.hidden = false;
  button.onclick = async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    const message = document.querySelector('#share-result');
    try {
      if (navigator.share) await navigator.share({title:document.title,url});
      else {await navigator.clipboard.writeText(url);message.textContent='Link copied'}
    } catch (e) { if(e.name!=='AbortError')message.textContent=url }
  };
})();
