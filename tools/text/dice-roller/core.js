(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['dice-roller'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function randomInt(min, max, draw) {
    const next = draw || (() => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0];
    });
    const range = max - min + 1;
    const limit = 2 ** 32 - (2 ** 32 % range);
    let val;
    do { val = next(); } while (val >= limit);
    return min + (val % range);
  }

  function rollDice(count, sides, modifier = 0, draw) {
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      throw new Error('Dice count must be a whole number between 1 and 20.');
    }
    if (!Number.isInteger(sides) || sides < 2 || sides > 1000) {
      throw new Error('Sides must be a whole number between 2 and 1000.');
    }
    if (!Number.isInteger(modifier) || modifier < -100 || modifier > 100) {
      throw new Error('Modifier must be a whole number between -100 and 100.');
    }
    const rolls = [];
    let subtotal = 0;
    for (let i = 0; i < count; i++) {
      const v = randomInt(1, sides, draw);
      rolls.push(v);
      subtotal += v;
    }
    const total = subtotal + modifier;
    const modText = modifier === 0 ? '' : (modifier > 0 ? '+' + modifier : String(modifier));
    return {
      rolls,
      subtotal,
      modifier,
      total,
      notation: count + 'd' + sides + modText
    };
  }

  function flipCoins(count = 1, draw) {
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      throw new Error('Coin count must be a whole number between 1 and 20.');
    }
    const flips = [];
    let heads = 0;
    let tails = 0;
    for (let i = 0; i < count; i++) {
      const side = randomInt(0, 1, draw) === 0 ? 'Heads' : 'Tails';
      flips.push(side);
      if (side === 'Heads') heads++;
      else tails++;
    }
    return { flips, heads, tails };
  }

  return {
    randomInt,
    rollDice,
    flipCoins
  };
}));
