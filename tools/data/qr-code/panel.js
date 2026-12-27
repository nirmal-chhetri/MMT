(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const actions = element('div', '', 'panel-actions');
    const input = field(root, 'Website address or text', { rows: 3, spellcheck: false, placeholder: 'https://example.org/' }, 'textarea');
    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Generated QR code');
    canvas.setAttribute('role', 'img');
    const save = button('Download PNG', () => canvas.toBlob(blob => download(blob, 'qr-code.png')));
    input.oninput = () => {
      save.disabled = canvas.hidden = true;
      canvas.width = 0;
      ctx.setNotice(new TextEncoder().encode(input.value).length + ' / 512 UTF-8 bytes');
    };
    actions.append(button('Generate QR code', () => {
      input.oninput();
      try {
        const matrix = ctx.core.matrix(input.value);
        const scale = Math.ceil(720 / matrix.length);
        canvas.width = canvas.height = matrix.length * scale;
        const pen = canvas.getContext('2d');
        pen.fillStyle = '#fff';
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.fillStyle = '#000';
        matrix.forEach((row, y) => row.forEach((dark, x) => {
          if (dark) pen.fillRect(x * scale, y * scale, scale, scale);
        }));
        save.disabled = canvas.hidden = false;
        ctx.setNotice('QR code ready. Scan it to check the contents before sharing.');
      } catch (error) {
        ctx.setNotice(error.message);
      }
    }, true), save);
    root.append(actions, canvas);
    input.oninput();
  }

  (mmt.panels ??= {})['qr-code'] = { mount };
})();
