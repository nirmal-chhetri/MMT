// Each mounted calculator owns its history. Keep only completed calculations.
window.MMT ??= {};
window.MMT.history = (root, formula = '', automatic = false) => {
  const make = (tag, text = '', className = '') =>
    Object.assign(document.createElement(tag), { textContent: text, className });
  const box = make('section', '', 'usage'), hint = make('p');
  const add = make('button', 'Add to history', 'link');
  const details = make('details', '', 'more-tools'), summary = make('summary');
  const list = make('ol'), clear = make('button', 'Clear history', 'link');
  details.append(summary, make('p', 'Last 20 calculations. History clears when you leave this tool.'), list, clear);
  box.append(hint, add, details);
  root.append(box);
  add.hidden = automatic;

  function refresh() {
    details.hidden = !list.childElementCount;
    summary.textContent = 'Calculation history (' + list.childElementCount + ')';
  }
  function reset() {
    list.replaceChildren();
    refresh();
  }
  function update(valid, explanation = formula) {
    add.disabled = !valid;
    hint.hidden = !explanation;
    hint.textContent = explanation ? 'Formula · ' + explanation : '';
  }
  function record() {
    if (add.disabled) return;
    const entries = [...root.querySelectorAll('input, select, textarea')]
      .filter(el => !el.readOnly && !el.closest('[hidden]'))
      .map(el => (el.labels[0]?.firstChild?.textContent || 'Input') + ' = ' + el.value);
    const readings = [...root.querySelectorAll('.readings dd')]
      .map(el => el.previousElementSibling.firstChild.textContent + ' = ' + el.textContent);
    const result = readings.join('\n') || root.querySelector('#result')?.value || root.querySelector('.answer')?.textContent;
    const text = [hint.textContent, entries.join(' · '), result].filter(Boolean).join('\n');
    if (list.firstChild?.textContent !== text) {
      const row = make('li');
      row.append(make('pre', text));
      list.prepend(row);
      if (list.childElementCount > 20) list.lastChild.remove();
    }
    refresh();
    if (!automatic) details.open = true;
  }
  clear.onclick = () => { reset(); (automatic ? root.querySelector('input') : add).focus(); };
  add.onclick = record;
  update(false);
  refresh();
  function conversion(value, factors, from, to) {
    if (typeof factors[from] === 'number')
      return update(true, value+' × '+factors[from]+' ÷ '+factors[to]);
    const celsius = {
      Celsius:value, Fahrenheit:'('+value+' − 32) × 5/9',
      Kelvin:value+' − 273.15', Rankine:value+' × 5/9 − 273.15'
    }[from];
    const result = {
      Celsius:'°C', Fahrenheit:'°C × 9/5 + 32',
      Kelvin:'°C + 273.15', Rankine:'(°C + 273.15) × 9/5'
    }[to];
    update(true, '°C = '+celsius+(to==='Celsius'?'':'. '+factors[to]+' = '+result));
  }
  return {update, record, conversion, clear:reset};
};
