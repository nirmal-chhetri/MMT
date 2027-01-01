window.MMT.pdfPreview('pdf-straighten', api => {
  'use strict';
  const {
    ctx, add, group, button, input, adjust, options, side, paper, photo, hint, dpi, discard, state
  } = api;
  const line = group(paper, 'scan-line');
  let tilt = 0, angles = [], tracing = false, origin;
  const selected = () => separate.checked ? angles[state.page-1] ?? 0 : tilt;
  const pressed = (el, value) => el.setAttribute('aria-pressed', value);
  const grid = button(adjust, 'Grid', () => pressed(grid, paper.classList.toggle('grid')));
  const original = button(adjust, 'Original', () => {
    if (tracing) trace(false);
    pressed(original, paper.classList.toggle('original'));
    grid.disabled = paper.classList.contains('original');
    hint.textContent = grid.disabled ? 'Original page. Select Original again to see the correction.' : scanHint;
  });
  const traceBtn = button(adjust, 'Draw a line', () => trace(!tracing));
  const angleLabel = add(adjust, 'div', 'Clockwise angle (°)', 'angle-label');
  const row = group(angleLabel, 'angle-row');
  const down = button(row, '−', () => setTilt(selected()-1), 'Decrease angle');
  const angle = input(row, 'Clockwise angle in degrees', {type:'number', min:-15, max:15, step:0.1, required:true});
  const up = button(row, '+', () => setTilt(selected()+1), 'Increase angle');
  const slider = input(adjust, 'Adjust angle', {type:'range', name:'tilt', min:-150, max:150});
  const zero = button(adjust, 'Reset angle', () => setTilt(0));
  const scope = add(adjust, 'label', '', 'check-row');
  const separate = input(scope, 'Adjust pages separately', {type:'checkbox'});
  scope.append('Adjust pages separately');
  const scopeHint = add(adjust, 'small');
  const rangeLabel = add(adjust, 'label', 'Pages to export');
  const range = input(rangeLabel, 'Pages to export', {name:'pages', placeholder:'All pages', maxLength:500});
  add(rangeLabel, 'small', 'For example, 1, 3–5. Only listed pages are saved.');

  const qualityLabel = add(options, 'label', 'JPEG quality (%)');
  const quality = input(qualityLabel, 'JPEG quality (%)', {type:'number', name:'quality', min:10, max:100, required:true});
  add(side, 'small', 'Image-only PDF. Text and links become pixels. Check corners for clipping.');
  const scanHint = 'Align a row of text with the grid. Zoom in for detail.';

  function trace(on) {
    tracing = on;
    origin = null;
    line.hidden = true;
    paper.classList.toggle('tracing', on);
    paper.classList.remove('original');
    pressed(original, false);
    grid.disabled = false;
    pressed(traceBtn, on);
    traceBtn.textContent = on ? 'Cancel line' : 'Draw a line';
    hint.textContent = on ? 'Drag along a tilted line of text, or tap its two ends.' :
      scanHint;
  }
  function showTilt(value) {
    trace(false);
    photo.style.transform = 'rotate('+value/10+'deg)';
    slider.value = value;
    slider.setAttribute('aria-valuetext', value/10+' degrees');
    down.disabled = value <= -150;
    up.disabled = value >= 150;
    zero.disabled = !value;
    scopeHint.textContent = separate.checked ? 'Editing page '+state.page+'. Other pages keep their angles.' : 'One angle applies to all exported pages.';
  }
  function setTilt(value, typing = false,source) {
    discard();
    value = Math.min(150, Math.max(-150, value));
    if (separate.checked) angles[state.page-1] = value;
    else tilt = value;
    if (!typing) angle.value = (value/10).toFixed(1);
    showTilt(value);
    api.record(source);
  }
  slider.oninput = () => setTilt(+slider.value,false,slider);
  angle.oninput = () => {
    discard();
    if (angle.validity.valid) setTilt(Math.round(+angle.value*10), true, angle);
  };
  angle.onchange = () => { if (angle.validity.valid) angle.value = (selected()/10).toFixed(1); };
  separate.onchange = () => {
    if (separate.checked && !angles.length) angles = Array(state.count).fill(tilt);
    setTilt(selected());
  };
  quality.oninput = discard;
  range.oninput = ()=>{discard();api.record(range)};

  function point(e) {
    const b = paper.getBoundingClientRect();
    return {x:e.clientX-b.left, y:e.clientY-b.top};
  }
  function mark(e) {
    const p = point(e), dx = p.x-origin.x, dy = p.y-origin.y;
    Object.assign(line.style, {left:origin.x+'px', top:origin.y+'px',
      width:Math.hypot(dx,dy)+'px', transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
    line.hidden = false;
    return {dx,dy};
  }

  return {
    label:'Straighten scans',
    id:'straighten',
    reset() {
      tilt = 0;
      angles = [];
      separate.checked = false;
      range.value = '';
      quality.value = '70';
      trace(false);
      paper.classList.add('grid');
      pressed(grid, true);
    },
    snapshot:()=>({tilt,angles:angles.slice(),separate:separate.checked,range:range.value}),
    restore(value) {
      tilt=value.tilt;
      angles=value.angles.slice();
      separate.checked=value.separate;
      range.value=value.range;
      this.show();
    },
    show() {
      angle.value = (selected()/10).toFixed(1);
      showTilt(selected());
    },
    cancel() { trace(false); },
    zoom() { if (tracing) trace(false); },
    down(e) {
      if (!tracing) return false;
      if (!origin) origin = point(e);
      mark(e);
      return true;
    },
    move(e) { if (origin) mark(e); },
    up(e) {
      if (!origin || !e.isPrimary) return;
      const {dx,dy} = mark(e);
      if (Math.hypot(dx,dy)<6) {
        hint.textContent = 'Tap the other end of the same row.';
        return;
      }
      try { setTilt(ctx.core.correction(selected(),dx,dy)); }
      catch (err) { trace(false); hint.textContent = err.message; }
    },
    exportOptions() {
      if (!angle.reportValidity() || !quality.reportValidity()) return;
      return {
        pages:range.value.replaceAll('–','-'), dpi:dpi.value, quality:quality.value, tilt,
        angles:separate.checked ? angles : undefined
      };
    }
  };
});
