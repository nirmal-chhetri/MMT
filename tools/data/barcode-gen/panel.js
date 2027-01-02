(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;

    const controls = element('div', '', 'panel-actions');
    const formatSelect = field(controls, 'Barcode format', {}, 'select');
    [
      ['Code 128 (text & numbers)', 'code128'],
      ['EAN-13 (12 or 13 digits)', 'ean13'],
      ['Code 39 (uppercase & digits)', 'code39']
    ].forEach(([label, value]) => formatSelect.add(new Option(label, value)));

    const input = field(root, 'Value to encode', {
      type: 'text',
      spellcheck: false,
      placeholder: 'MMT-2027'
    });

    const showLabelWrap = element('label', '');
    showLabelWrap.style.display = 'inline-flex';
    showLabelWrap.style.alignItems = 'center';
    showLabelWrap.style.gap = '6px';
    const showLabel = Object.assign(element('input'), { type: 'checkbox', checked: true });
    showLabelWrap.append(showLabel, document.createTextNode('Show text label'));

    const previewWrap = element('div');
    previewWrap.style.overflowX = 'auto';
    previewWrap.style.background = '#fff';
    previewWrap.style.padding = '12px';
    previewWrap.style.borderRadius = '8px';
    previewWrap.style.border = '1px solid var(--border, #cbd5e1)';

    const actions = element('div', '', 'panel-actions');
    const svgBtn = button('Download SVG', () => {
      if (!current) return;
      const svg = core.barcodeToSvg(current, { showText: showLabel.checked, moduleWidth: 2, barHeight: 80 });
      download(new Blob([svg], { type: 'image/svg+xml' }), 'barcode-' + current.format + '.svg');
    }, true);
    const pngBtn = button('Download PNG', () => exportPng(), false);
    actions.append(svgBtn, pngBtn);

    let current = null;

    function svgEl(tag, attrs) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
      return node;
    }

    function render() {
      previewWrap.replaceChildren();
      current = null;
      svgBtn.disabled = true;
      pngBtn.disabled = true;
      const raw = input.value;
      if (!raw.trim()) {
        previewWrap.hidden = true;
        ctx.setNotice('Enter a value to generate a barcode locally.');
        return;
      }
      try {
        current = core.encodeBarcode(formatSelect.value, raw);
        const moduleWidth = 2;
        const barHeight = 80;
        const quiet = 10;
        const withText = showLabel.checked;
        const width = (current.bits.length + quiet * 2) * moduleWidth;
        const height = barHeight + quiet * 2 + (withText ? 22 : 0);
        const svg = svgEl('svg', { viewBox: '0 0 ' + width + ' ' + height, width, height, role: 'img', 'aria-label': current.format + ' barcode for ' + current.text });
        svg.style.maxWidth = '100%';
        svg.style.height = 'auto';
        svg.style.display = 'block';
        svg.append(svgEl('rect', { width, height, fill: '#fff' }));
        for (const [start, len] of core.barcodeRuns(current.bits)) {
          svg.append(svgEl('rect', {
            x: (start + quiet) * moduleWidth,
            y: quiet,
            width: len * moduleWidth,
            height: barHeight,
            fill: '#000'
          }));
        }
        if (withText) {
          const text = svgEl('text', {
            x: Math.round(width / 2),
            y: quiet + barHeight + 16,
            'text-anchor': 'middle',
            fill: '#000',
            'font-family': 'ui-monospace, monospace',
            'font-size': 14
          });
          text.textContent = current.text;
          svg.append(text);
        }
        previewWrap.append(svg);
        previewWrap.hidden = false;
        svgBtn.disabled = false;
        pngBtn.disabled = false;
        ctx.setNotice(current.format.toUpperCase() + ' ready (' + current.text + '). Test scan before printing.');
      } catch (err) {
        previewWrap.hidden = true;
        ctx.setNotice(err.message);
      }
    }

    function exportPng() {
      if (!current) return;
      const scale = 3;
      const quiet = 10;
      const barHeight = 80;
      const withText = showLabel.checked;
      const width = (current.bits.length + quiet * 2) * scale;
      const height = (barHeight + quiet * 2 + (withText ? 24 : 0)) * (scale > 2 ? 2 : 1);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const pen = canvas.getContext('2d');
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, width, height);
      pen.fillStyle = '#000';
      const drawBarH = Math.round(barHeight * (height / (barHeight + quiet * 2 + (withText ? 24 : 0))));
      const top = Math.round(quiet * (height / (barHeight + quiet * 2 + (withText ? 24 : 0))));
      for (const [start, len] of core.barcodeRuns(current.bits)) {
        pen.fillRect((start + quiet) * scale, top, len * scale, drawBarH);
      }
      if (withText) {
        pen.font = '24px ui-monospace, monospace';
        pen.textAlign = 'center';
        pen.textBaseline = 'top';
        pen.fillText(current.text, width / 2, top + drawBarH + 8);
      }
      canvas.toBlob(blob => {
        download(blob, 'barcode-' + current.format + '.png');
        canvas.width = canvas.height = 0;
      }, 'image/png');
    }

    formatSelect.onchange = () => {
      input.placeholder = formatSelect.value === 'ean13' ? '400638133393' : formatSelect.value === 'code39' ? 'INV-2027' : 'MMT-2027';
      render();
    };
    input.oninput = render;
    showLabel.onchange = render;

    root.append(controls, showLabelWrap, actions, previewWrap);
    render();
  }

  (mmt.panels ??= {})['barcode-gen'] = { mount };
})();
