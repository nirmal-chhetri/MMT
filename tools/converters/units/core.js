(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.units = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 1024;
  const encoder = new TextEncoder();

  // Each factor is the size of one unit in meters or kilograms.
  const units = {
    Length: { Meters: 1, Feet: 0.3048, Kilometers: 1000, Miles: 1609.344, Centimeters: 0.01, Inches: 0.0254, Yards: 0.9144, Millimeters:.001 },
    Weight: { Kilograms: 1, Grams: 0.001, Pounds: 0.45359237, Ounces: 0.028349523125,
      Milligrams:1e-6, Micrograms:1e-9, Stones:6.35029318, 'Metric tons':1000 },
    Temperature: { Celsius: '°C', Fahrenheit: '°F', Kelvin: 'K', Rankine:'°R' }
  };

  function convertUnit(value, quantity, from, to) {
    if (typeof value === 'string') {
      if (encoder.encode(value).length > maxInputBytes) {
        throw new Error('Input exceeds 1,024 bytes. Enter a shorter number.');
      }
      if (!value.trim()) throw new Error('Enter a number in each field.');
      value = Number(value);
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error('Enter a finite number.');
    }
    if (encoder.encode(String(value)).length > maxInputBytes) {
      throw new Error('Input exceeds 1,024 bytes. Enter a shorter number.');
    }
    const hasOwn = Object.prototype.hasOwnProperty;
    const factors = hasOwn.call(units, quantity) ? units[quantity] : null;
    if (!factors || !hasOwn.call(factors, from) || !hasOwn.call(factors, to)) {
      throw new Error('Choose a valid measurement and units.');
    }
    if (quantity !== 'Temperature') {
      const result = value * (factors[from] / factors[to]);
      if (!Number.isFinite(result)) throw new Error('Try a smaller number.');
      return result === 0 ? 0 : result;
    }
    let celsius = value;
    if (from === 'Fahrenheit') celsius = (value - 32) * 5 / 9;
    if (from === 'Kelvin') celsius = value - 273.15;
    if (from === 'Rankine') celsius = value * (5/9) - 273.15;
    if (celsius < -273.15 - 1e-10) throw new Error('The temperature is below absolute zero.');
    let result = celsius;
    if (from === to) result = value;
    else if (to === 'Fahrenheit') result = celsius * 9 / 5 + 32;
    else if (to === 'Kelvin') result = celsius + 273.15;
    else if (to === 'Rankine') result = (celsius + 273.15) * 1.8;
    if (!Number.isFinite(result)) throw new Error('Try a smaller number.');
    return result === 0 ? 0 : result;
  }

  const panelConfig = {
    kind: 'units',
    units,
    maxInputBytes,
    firstLabel: 'Value',
    defaultFirst: '1',
    run: convertUnit
  };

  return { units, convertUnit, maxInputBytes, panelConfig };
}));
