(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const LOGICAL_W = 640;
    const LOGICAL_H = 220;

    let mode = 'draw';
    let strokes = [];
    let activeStroke = null;
    let pointerId = null;

    const modeBar = element('div', '', 'panel-actions');
    const drawBtn = button('Draw', () => setMode('draw'), true);
    const typeBtn = button('Type', () => setMode('type'), false);
    modeBar.append(drawBtn, typeBtn);

    const optionsRow = element('div', '', 'panel-actions');
    const colorSelect = field(optionsRow, 'Ink color', {}, 'select');
    [
      ['Black', '#111827'],
      ['Ink blue', '#1d4ed8'],
      ['Slate', '#334155']
    ].forEach(([label, value]) => colorSelect.add(new Option(label, value)));

    const widthWrap = element('label', 'Stroke width');
    const widthInput = Object.assign(element('input'), {
      type: 'range',
      min: '2',
      max: '10',
      step: '0.5',
      value: '3.5'
    });
    widthWrap.append(widthInput);
    optionsRow.append(widthWrap);

    const typeControls = element('div', '', 'panel-actions');
    const textInput = field(typeControls, 'Full name or initials', {
      type: 'text',
      maxLength: 80,
      placeholder: 'Alex Rivera'
    });
    const styleSelect = field(typeControls, 'Style', {}, 'select');
    [
      ['Cursive', 'cursive'],
      ['Italic serif', 'serif'],
      ['Clean sans', 'sans']
    ].forEach(([label, value]) => styleSelect.add(new Option(label, value)));

    const canvas = element('canvas');
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
    canvas.setAttribute('aria-label', 'Signature canvas');
    canvas.setAttribute('role', 'img');
    canvas.style.width = '100%';
    canvas.style.maxWidth = '640px';
    canvas.style.height = 'auto';
    canvas.style.border = '1px solid var(--border, #cbd5e1)';
    canvas.style.borderRadius = '8px';
    canvas.style.background = '#ffffff';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'crosshair';
    canvas.style.display = 'block';

    const actions = element('div', '', 'panel-actions');
    const undoBtn = button('Undo', () => {
      if (!strokes.length) return;
      strokes.pop();
      render();
    });
    const clearBtn = button('Clear', () => {
      strokes = [];
      activeStroke = null;
      textInput.value = '';
      render();
    });
    const pngBtn = button('Download PNG (transparent)', () => exportPng(), true);
    const svgBtn = button('Download SVG', () => exportSvg(), false);
    actions.append(undoBtn, clearBtn, pngBtn, svgBtn);

    function hasContent() {
      return mode === 'draw' ? strokes.length > 0 : textInput.value.trim().length > 0;
    }

    function updateButtons() {
      const ready = hasContent();
      pngBtn.disabled = !ready;
      svgBtn.disabled = !ready;
      undoBtn.disabled = mode !== 'draw' || strokes.length === 0;
      clearBtn.disabled = !ready;
      drawBtn.setAttribute('aria-pressed', String(mode === 'draw'));
      typeBtn.setAttribute('aria-pressed', String(mode === 'type'));
      drawBtn.className = mode === 'draw' ? 'primary' : 'link';
      typeBtn.className = mode === 'type' ? 'primary' : 'link';
    }

    function drawStrokesToContext(pen, list, ox, oy) {
      pen.strokeStyle = colorSelect.value;
      pen.lineWidth = Number(widthInput.value);
      pen.lineCap = 'round';
      pen.lineJoin = 'round';
      for (const pts of list) {
        if (!pts.length) continue;
        pen.beginPath();
        pen.moveTo(pts[0][0] - ox, pts[0][1] - oy);
        if (pts.length === 1) {
          pen.lineTo(pts[0][0] - ox + 0.01, pts[0][1] - oy);
        } else {
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2 - ox;
            const my = (pts[i][1] + pts[i + 1][1]) / 2 - oy;
            pen.quadraticCurveTo(pts[i][0] - ox, pts[i][1] - oy, mx, my);
          }
          const last = pts[pts.length - 1];
          pen.lineTo(last[0] - ox, last[1] - oy);
        }
        pen.stroke();
      }
    }

    function drawTypedToContext(pen, w, h) {
      const text = textInput.value.trim();
      if (!text) return;
      const style = styleSelect.value;
      const fontSize = style === 'cursive' ? 68 : 54;
      pen.fillStyle = colorSelect.value;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.font = (style === 'serif' ? 'italic ' : '') + fontSize + 'px ' + core.FONT_STACKS[style];
      pen.fillText(text, w / 2, h / 2, w - 40);
    }

    function render() {
      const pen = canvas.getContext('2d');
      pen.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      if (mode === 'draw') {
        pen.save();
        pen.strokeStyle = '#e2e8f0';
        pen.lineWidth = 1;
        pen.beginPath();
        pen.moveTo(32, LOGICAL_H - 44);
        pen.lineTo(LOGICAL_W - 32, LOGICAL_H - 44);
        pen.stroke();
        pen.restore();
        drawStrokesToContext(pen, strokes, 0, 0);
        ctx.setNotice(strokes.length
          ? 'Ready to download as a transparent PNG or vector SVG.'
          : 'Draw your signature inside the box using a mouse, stylus or finger.');
      } else {
        drawTypedToContext(pen, LOGICAL_W, LOGICAL_H);
        ctx.setNotice(textInput.value.trim()
          ? 'Ready to download as a transparent PNG or vector SVG.'
          : 'Type a name to preview your signature locally.');
      }
      updateButtons();
    }

    function setMode(next) {
      mode = next;
      typeControls.hidden = mode !== 'type';
      widthWrap.hidden = mode !== 'draw';
      canvas.style.cursor = mode === 'draw' ? 'crosshair' : 'default';
      render();
    }

    function canvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return [
        Math.max(0, Math.min(LOGICAL_W, ((e.clientX - rect.left) / rect.width) * LOGICAL_W)),
        Math.max(0, Math.min(LOGICAL_H, ((e.clientY - rect.top) / rect.height) * LOGICAL_H))
      ];
    }

    function onPointerDown(e) {
      if (mode !== 'draw' || e.button > 0 || pointerId !== null) return;
      pointerId = e.pointerId;
      canvas.setPointerCapture(pointerId);
      activeStroke = [canvasPoint(e)];
      strokes.push(activeStroke);
      render();
    }

    function onPointerMove(e) {
      if (mode !== 'draw' || e.pointerId !== pointerId || !activeStroke) return;
      activeStroke.push(canvasPoint(e));
      render();
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      activeStroke = null;
    }

    function cropAlphaCanvas(srcCanvas, pad) {
      const w = srcCanvas.width;
      const h = srcCanvas.height;
      const data = srcCanvas.getContext('2d').getImageData(0, 0, w, h).data;
      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 0) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX || maxY < minY) return null;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      out.getContext('2d').drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      return out;
    }

    function exportPng() {
      try {
        const tmp = document.createElement('canvas');
        tmp.width = LOGICAL_W * 2;
        tmp.height = LOGICAL_H * 2;
        const pen = tmp.getContext('2d');
        pen.scale(2, 2);
        if (mode === 'draw') {
          if (!strokes.length) throw new Error('Draw a signature first.');
          drawStrokesToContext(pen, strokes, 0, 0);
        } else {
          if (!textInput.value.trim()) throw new Error('Type a signature name.');
          drawTypedToContext(pen, LOGICAL_W, LOGICAL_H);
        }
        const cropped = cropAlphaCanvas(tmp, 24);
        if (!cropped) throw new Error('Draw or type a signature first.');
        cropped.toBlob(blob => {
          download(blob, 'signature.png');
          ctx.setNotice('Downloaded transparent PNG (' + cropped.width + ' × ' + cropped.height + ' px).');
          tmp.width = tmp.height = cropped.width = cropped.height = 0;
        }, 'image/png');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function exportSvg() {
      try {
        const svg = mode === 'draw'
          ? core.strokesToSvg(strokes, { color: colorSelect.value, strokeWidth: Number(widthInput.value) })
          : core.typedToSvg(textInput.value, { color: colorSelect.value, style: styleSelect.value });
        download(new Blob([svg], { type: 'image/svg+xml' }), 'signature.svg');
        ctx.setNotice('Downloaded transparent SVG signature.');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('lostpointercapture', onPointerUp);
    colorSelect.onchange = render;
    widthInput.oninput = render;
    textInput.oninput = render;
    styleSelect.onchange = render;

    root.append(modeBar, optionsRow, typeControls, canvas, actions);
    setMode('draw');

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('lostpointercapture', onPointerUp);
      canvas.width = canvas.height = 0;
      strokes = [];
      activeStroke = null;
      pointerId = null;
    };
  }

  (mmt.panels ??= {})['signature-maker'] = { mount };
})();
