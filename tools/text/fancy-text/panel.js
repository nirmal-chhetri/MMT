(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;

    const inputWrap = element('div');
    const input = field(inputWrap, 'Enter text', {
      rows: 2,
      maxLength: 2000,
      spellcheck: false
    }, 'textarea');
    input.value = 'Hello World 2027';

    const actions = element('div', '', 'panel-actions');
    const clearBtn = button('Clear', () => {
      input.value = '';
      render();
    });
    actions.append(clearBtn);

    const listEl = element('div');
    listEl.style.display = 'grid';
    listEl.style.gap = '10px';

    function render() {
      listEl.replaceChildren();
      const styles = core.generateAllStyles(input.value);
      for (const s of styles) {
        const row = element('div');
        row.style.display = 'flex';
        row.style.flexWrap = 'wrap';
        row.style.alignItems = 'center';
        row.style.justifyContent = 'space-between';
        row.style.gap = '10px';
        row.style.padding = '12px';
        row.style.background = 'var(--surface)';
        row.style.border = '1px solid var(--line)';
        row.style.borderRadius = '10px';

        const left = element('div');
        left.style.flex = '1 1 200px';
        left.style.minWidth = '0';
        const lbl = element('small', s.label);
        lbl.style.color = 'var(--secondary)';
        lbl.style.display = 'block';
        const out = element('div', s.text || '—');
        out.style.fontSize = '1.15rem';
        out.style.overflowWrap = 'anywhere';
        out.style.marginTop = '2px';
        left.append(lbl, out);

        const cp = button('Copy', () => ctx.copyResult(out));
        cp.disabled = !s.text;
        row.append(left, cp);
        listEl.append(row);
      }
      ctx.setNotice('Generated ' + styles.length + ' Unicode styles locally. Copy any style directly.');
    }

    input.oninput = render;
    root.append(inputWrap, actions, listEl);
    render();
  }

  (mmt.panels ??= {})['fancy-text'] = { mount };
})();
