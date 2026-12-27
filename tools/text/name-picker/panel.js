(() => {
  const mmt = window.MMT;
  const { element, field, button, integer } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const names = field(root, 'One entry per line', { rows: 6, placeholder: 'Alex\nJamie\nSam', spellcheck: false }, 'textarea');
    const check = element('label', '', 'check-row');
    const remove = element('input');
    remove.type = 'checkbox';
    check.append(remove, 'Remove winner after each draw');
    const result = element('output');
    result.hidden = true;
    names.oninput = () => {
      result.hidden = true;
      result.value = '';
      ctx.setNotice('');
    };
    actions.append(button('Pick a name', () => {
      names.oninput();
      if (new TextEncoder().encode(names.value).length > 100000) return ctx.setNotice('Use a list up to 100 KB.');
      const list = names.value.split('\n').map(line => line.trim()).filter(Boolean);
      if (!list.length) return ctx.setNotice('Enter at least one name.');
      const index = integer(0, list.length - 1);
      result.hidden = false;
      result.value = list[index];
      if (remove.checked) {
        list.splice(index, 1);
        names.value = list.join('\n');
        ctx.setNotice(list.length + ' remaining.');
      }
    }, true));
    root.append(check, actions, result);
  }

  (mmt.panels ??= {})['name-picker'] = { mount };
})();
