(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['tip'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_BILL = 1e9;
  const MAX_PEOPLE = 1000;
  const PRESETS = [10, 15, 18, 20, 25];
  const encoder = new TextEncoder();

  function parseNum(val, label) {
    if (typeof val === 'string') {
      if (encoder.encode(val).length > MAX_INPUT_BYTES) {
        throw new Error(`${label} exceeds the 1,024 byte limit.`);
      }
      if (!val.trim()) throw new Error(`Enter a valid ${label.toLowerCase()}.`);
      val = Number(val);
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Enter a valid ${label.toLowerCase()}.`);
    }
    return val;
  }

  function cleanZero(n) {
    return n === 0 ? 0 : n;
  }

  function calculateTip(billInput, tipPercentInput, peopleInput = 1) {
    const bill = parseNum(billInput, 'Bill amount');
    const tipPercent = parseNum(tipPercentInput, 'Tip percentage');
    const people = parseNum(peopleInput, 'Split count');

    if (bill < 0 || bill > MAX_BILL || Math.abs(bill * 100 - Math.round(bill * 100)) > 0.0001) {
      throw new Error('Bill amount must be between 0 and 1 billion with at most two decimal places.');
    }
    if (tipPercent < 0 || tipPercent > 1000) {
      throw new Error('Tip percentage must be between 0% and 1,000%.');
    }
    if (!Number.isInteger(people) || people < 1 || people > MAX_PEOPLE) {
      throw new Error(`Split count must be a whole number between 1 and ${MAX_PEOPLE}.`);
    }

    const billCents = Math.round(bill * 100);
    const tipCents = Math.round((billCents * tipPercent) / 100);
    const totalCents = billCents + tipCents;
    const perPersonCents = Math.round(totalCents / people);
    const tipPerPersonCents = Math.round(tipCents / people);

    return {
      bill: cleanZero(billCents / 100),
      tip: cleanZero(tipCents / 100),
      total: cleanZero(totalCents / 100),
      perPerson: cleanZero(perPersonCents / 100),
      tipPerPerson: cleanZero(tipPerPersonCents / 100),
      people
    };
  }

  return {
    MAX_INPUT_BYTES,
    MAX_PEOPLE,
    PRESETS,
    calculateTip
  };
}));
