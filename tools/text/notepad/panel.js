(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const note = field(root, 'Your note', { rows: 12, maxLength: 100000, placeholder: 'Start writing…' }, 'textarea');
    const stats = element('p');
    const save = button('Download .txt', () => download(new Blob([note.value], { type: 'text/plain;charset=utf-8' }), 'note.txt'), true);
    const copy = button('Copy', () => ctx.copyResult(note));
    const clear = button('Clear', () => {
      if (!window.confirm('Clear this note? Unsaved text will be lost.')) return;
      note.value = '';
      update();
      note.focus();
    });
    function update() {
      const words = note.value.match(/\S+/gu)?.length || 0;
      stats.textContent = words + (words === 1 ? ' word' : ' words') + ' · ' + note.value.length.toLocaleString() + ' / 100,000 characters';
      save.disabled = copy.disabled = clear.disabled = !note.value;
      ctx.setNotice('');
    }
    note.oninput = update;
    actions.append(save, copy, clear);
    root.append(stats, actions, element('p', 'Download your note before leaving. This page does not autosave.'));
    update();
  }

  (mmt.panels ??= {})['notepad'] = { mount };
})();
