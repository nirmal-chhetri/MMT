(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  const SAMPLE_MD =
    '# Local Markdown Preview\n\n' +
    'Write **bold**, *italic*, and `inline code` offline.\n\n' +
    '- Safe AST-to-DOM rendering\n' +
    '- Zero raw HTML injection\n' +
    '- [Jump to section](#local-markdown-preview)\n\n' +
    '> Raw HTML like <b>sample</b> stays plain text.\n\n' +
    '```js\nconst offline = true;\n```';

  function renderInlines(parent, nodes) {
    for (const node of nodes) {
      if (node.type === 'text') {
        parent.append(document.createTextNode(node.value));
      } else if (node.type === 'code') {
        const el = document.createElement('code');
        el.textContent = node.value;
        parent.append(el);
      } else if (node.type === 'strong') {
        const el = document.createElement('strong');
        renderInlines(el, node.children);
        parent.append(el);
      } else if (node.type === 'em') {
        const el = document.createElement('em');
        renderInlines(el, node.children);
        parent.append(el);
      } else if (node.type === 'link') {
        if (node.href) {
          const a = document.createElement('a');
          if (node.href.startsWith('#')) {
            a.href = '#md-h-' + node.href.slice(1);
          } else {
            a.href = node.href;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          renderInlines(a, node.children);
          parent.append(a);
        } else {
          const span = document.createElement('span');
          span.className = 'md-blocked';
          renderInlines(span, node.children);
          parent.append(span, ' [blocked link]');
        }
      } else if (node.type === 'image') {
        const span = document.createElement('span');
        span.className = 'md-blocked';
        span.textContent = `[Image: ${node.alt}]`;
        parent.append(span);
      }
    }
  }

  function renderBlocks(container, blocks) {
    for (const block of blocks) {
      if (block.type === 'heading') {
        const h = document.createElement('h' + Math.min(block.level + 1, 6));
        h.className = 'md-h' + block.level;
        renderInlines(h, block.children);
        const slug = h.textContent.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
        if (slug) h.id = 'md-h-' + slug;
        container.append(h);
      } else if (block.type === 'paragraph') {
        const p = document.createElement('p');
        renderInlines(p, block.children);
        container.append(p);
      } else if (block.type === 'code_block') {
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = block.text;
        pre.append(code);
        container.append(pre);
      } else if (block.type === 'blockquote') {
        const bq = document.createElement('blockquote');
        renderBlocks(bq, block.children);
        container.append(bq);
      } else if (block.type === 'list') {
        const list = document.createElement(block.ordered ? 'ol' : 'ul');
        for (const item of block.items) {
          const li = document.createElement('li');
          renderInlines(li, item);
          list.append(li);
        }
        container.append(list);
      } else if (block.type === 'hr') {
        container.append(document.createElement('hr'));
      }
    }
  }

  window.MMT.panels['markdown-preview'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['markdown-preview']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });

      const editors = document.createElement('div');
      editors.className = 'editors';

      const inBox = document.createElement('div');
      inBox.className = 'box';
      const inTop = document.createElement('div');
      inTop.className = 'box-top';
      const inLbl = document.createElement('label');
      inLbl.htmlFor = 'input';
      inLbl.textContent = 'Markdown';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;
      inTop.append(inLbl, sampleBtn, clearBtn);

      const inCanvas = document.createElement('div');
      inCanvas.className = 'canvas';
      const input = document.createElement('textarea');
      input.id = 'input';
      input.placeholder = 'Write or paste Markdown here…';
      input.spellcheck = false;
      inCanvas.append(input);
      inBox.append(inTop, inCanvas);

      const outBox = document.createElement('div');
      outBox.className = 'box';
      const outTop = document.createElement('div');
      outTop.className = 'box-top';
      const outTitle = document.createElement('span');
      outTitle.textContent = 'Preview';
      outTitle.style.fontWeight = '570';
      outTop.append(outTitle);

      const preview = document.createElement('div');
      preview.className = 'md-preview';
      preview.setAttribute('aria-live', 'polite');

      outBox.append(outTop, preview);
      editors.append(inBox, outBox);
      workspaceEl.append(editors);

      function render() {
        const text = input.value;
        clearBtn.hidden = !text;
        sampleBtn.hidden = Boolean(text);
        setNotice('');
        try {
          const ast = core.parseMarkdown(text);
          const frag = document.createDocumentFragment();
          renderBlocks(frag, ast);
          preview.replaceChildren(frag);
        } catch (error) {
          preview.replaceChildren();
          setNotice(error.message);
        }
      }

      preview.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;
        event.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        if (!targetId) return;
        const target = preview.querySelector('#' + CSS.escape(targetId));
        if (target) target.scrollIntoView({ block: 'nearest' });
      }, { signal: ctx.signal });

      input.addEventListener('input', render, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        input.value = SAMPLE_MD;
        render();
        input.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        input.value = '';
        render();
        input.focus();
      }, { signal: ctx.signal });

      input.value = SAMPLE_MD;
      render();

      return () => {
        input.value = '';
        preview.replaceChildren();
      };
    }
  };
}());
