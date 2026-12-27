(() => {
  const mmt = window.MMT;
  const { element, field, button, integer } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const pair = element('div', '', 'pair');
    const bounds = ['Minimum', 'Maximum'].map((label, index) => field(pair, label, {
      type: 'number', step: '1', min: -1e9, max: 1e9, value: index ? '100' : '1'
    }));
    const result = element('output');
    const copy = button('Copy', () => ctx.copyResult(result));
    function reset() {
      result.value = '';
      result.hidden = copy.disabled = true;
      ctx.setNotice('');
    }
    pair.oninput = reset;
    actions.append(button('Generate number', () => {
      reset();
      try {
        result.value = String(integer(...bounds.map(input => input.valueAsNumber)));
        result.hidden = copy.disabled = false;
      } catch (error) {
        ctx.setNotice(error.message);
      }
    }, true), copy);
    root.append(pair, element('p', 'Both limits are included. Use whole numbers between −1 billion and 1 billion.'), actions, result);
    reset();
  }

  (mmt.panels ??= {})['random-number'] = { mount };
})();
