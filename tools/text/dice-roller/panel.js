(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const history = [];

    const presets = element('div', '', 'panel-actions');
    presets.append(
      button('Flip Coin', () => runCoins(1), true),
      button('1d6', () => runDice(1, 6, 0)),
      button('2d6', () => runDice(2, 6, 0)),
      button('1d20', () => runDice(1, 20, 0)),
      button('1d100', () => runDice(1, 100, 0))
    );

    const fields = element('div', '', 'fields');
    const countIn = field(fields, 'Dice count (1–20)', { type: 'number', min: '1', max: '20', step: '1', value: '2' });
    const sidesIn = field(fields, 'Sides (2–1000)', { type: 'number', min: '2', max: '1000', step: '1', value: '6' });
    const modIn = field(fields, 'Modifier (-100 to 100)', { type: 'number', min: '-100', max: '100', step: '1', value: '0' });
    const coinIn = field(fields, 'Coins to flip (1–20)', { type: 'number', min: '1', max: '20', step: '1', value: '1' });

    const actions = element('div', '', 'panel-actions');
    const rollBtn = button('Roll custom dice', () => {
      runDice(countIn.valueAsNumber, sidesIn.valueAsNumber, modIn.valueAsNumber);
    }, true);
    const flipBtn = button('Flip custom coins', () => {
      runCoins(coinIn.valueAsNumber);
    });
    const clearBtn = button('Clear log', () => {
      history.length = 0;
      badges.replaceChildren();
      totalOut.textContent = '—';
      renderHistory();
      ctx.setNotice('Cleared roll history.');
    });
    actions.append(rollBtn, flipBtn, clearBtn);

    const totalOut = element('output', '—');
    totalOut.setAttribute('role', 'status');

    const badges = element('div');
    badges.style.display = 'flex';
    badges.style.flexWrap = 'wrap';
    badges.style.justifyContent = 'center';
    badges.style.gap = '8px';

    const logTitle = element('strong', 'Last 10 results');
    const logList = element('ol');
    logList.style.margin = '0';

    function renderBadges(items, isCoin) {
      badges.replaceChildren();
      for (const val of items) {
        const b = element('span', String(val));
        b.style.padding = '8px 14px';
        b.style.borderRadius = isCoin ? '999px' : '10px';
        b.style.border = '1px solid var(--line)';
        b.style.background = 'var(--surface)';
        b.style.fontWeight = '700';
        b.style.fontVariantNumeric = 'tabular-nums';
        badges.append(b);
      }
    }

    function renderHistory() {
      logList.replaceChildren();
      if (!history.length) {
        logList.append(element('li', 'No rolls yet. Choose a preset or roll custom dice.'));
        return;
      }
      for (const line of history) {
        logList.append(element('li', line));
      }
    }

    function pushHistory(entry) {
      history.unshift(entry);
      if (history.length > 10) history.length = 10;
      renderHistory();
    }

    function runDice(count, sides, modifier) {
      try {
        const res = core.rollDice(Math.trunc(count), Math.trunc(sides), Math.trunc(modifier || 0));
        totalOut.textContent = String(res.total);
        renderBadges(res.rolls, false);
        const summary = res.notation + ' → ' + res.total + ' [' + res.rolls.join(', ') + ']'
          + (res.modifier ? ' (mod ' + (res.modifier > 0 ? '+' : '') + res.modifier + ')' : '');
        pushHistory(summary);
        ctx.setNotice('Rolled ' + res.notation + ' using local cryptographic randomness.');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function runCoins(count) {
      try {
        const res = core.flipCoins(Math.trunc(count));
        totalOut.textContent = res.flips.length === 1
          ? res.flips[0]
          : res.heads + 'H / ' + res.tails + 'T';
        renderBadges(res.flips, true);
        pushHistory('Coin ×' + res.flips.length + ' → ' + res.flips.join(', '));
        ctx.setNotice('Flipped ' + res.flips.length + (res.flips.length === 1 ? ' coin.' : ' coins.'));
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    root.append(presets, fields, actions, totalOut, badges, logTitle, logList);
    renderHistory();
    ctx.setNotice('Pick a preset or roll custom dice up to 20d1000 offline.');
  }

  (mmt.panels ??= {})['dice-roller'] = { mount };
})();
