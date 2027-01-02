(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const subtle = typeof globalThis !== 'undefined' && globalThis.crypto ? globalThis.crypto.subtle : null;
    let mode = 'encrypt';
    let busy = false;

    const modeBar = element('div', '', 'panel-actions');
    const encTab = button('Encrypt', () => setMode('encrypt'), true);
    const decTab = button('Decrypt', () => setMode('decrypt'), false);
    modeBar.append(encTab, decTab);

    const passRow = element('div', '', 'fields');
    const passIn = field(passRow, 'Passphrase', { type: 'password', autocomplete: 'off', placeholder: 'Enter passphrase…' });
    const showWrap = element('label', '');
    showWrap.style.display = 'inline-flex';
    showWrap.style.alignItems = 'center';
    showWrap.style.gap = '6px';
    const showBox = Object.assign(element('input'), { type: 'checkbox', checked: false });
    showWrap.append(showBox, document.createTextNode('Show passphrase'));

    const inWrap = element('div');
    const inArea = field(inWrap, 'Plaintext', { rows: 5, spellcheck: false, placeholder: 'Enter text to encrypt…' }, 'textarea');
    const actions = element('div', '', 'panel-actions');
    const runBtn = button('Encrypt with AES-256-GCM', () => runAction(), true);
    const copyBtn = button('Copy output', () => ctx.copyResult(outArea));
    const clearBtn = button('Clear', () => clearAll());
    actions.append(runBtn, copyBtn, clearBtn);

    const outWrap = element('div');
    const outArea = field(outWrap, 'Output', { rows: 5, readOnly: true, spellcheck: false }, 'textarea');
    outArea.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    copyBtn.disabled = true;

    function updateAvailability() {
      if (!subtle) {
        runBtn.disabled = true;
        ctx.setNotice('Web Crypto AES-GCM requires HTTPS or localhost.');
      } else {
        runBtn.disabled = busy;
      }
    }

    function setMode(next) {
      mode = next;
      encTab.className = mode === 'encrypt' ? 'primary' : 'link';
      decTab.className = mode === 'decrypt' ? 'primary' : 'link';
      encTab.setAttribute('aria-pressed', String(mode === 'encrypt'));
      decTab.setAttribute('aria-pressed', String(mode === 'decrypt'));
      runBtn.textContent = mode === 'encrypt' ? 'Encrypt with AES-256-GCM' : 'Decrypt MMT1 envelope';
      const inLabel = inArea.parentElement;
      if (inLabel && inLabel.firstChild) {
        inLabel.firstChild.textContent = mode === 'encrypt' ? 'Plaintext' : 'Encrypted MMT1: envelope';
      }
      inArea.placeholder = mode === 'encrypt' ? 'Enter text to encrypt…' : 'Paste MMT1:... envelope here';
      outArea.value = '';
      copyBtn.disabled = true;
      if (subtle) {
        ctx.setNotice(mode === 'encrypt'
          ? 'Uses PBKDF2-SHA256 (200,000 iterations) + AES-256-GCM locally.'
          : 'Paste an MMT1: envelope and enter the original passphrase.');
      } else {
        updateAvailability();
      }
    }

    async function runAction() {
      if (!subtle || busy) return;
      busy = true;
      runBtn.disabled = true;
      outArea.value = '';
      copyBtn.disabled = true;
      try {
        if (mode === 'encrypt') {
          const env = await core.encryptText(inArea.value, passIn.value, subtle);
          outArea.value = env;
          copyBtn.disabled = false;
          ctx.setNotice('Encrypted locally with a fresh random 16-byte salt and 12-byte IV.');
        } else {
          const plain = await core.decryptText(inArea.value, passIn.value, subtle);
          outArea.value = plain;
          copyBtn.disabled = false;
          ctx.setNotice('Decrypted and verified GCM authentication tag locally.');
        }
      } catch (err) {
        ctx.setNotice(err.message);
      } finally {
        busy = false;
        updateAvailability();
      }
    }

    function clearAll() {
      inArea.value = '';
      outArea.value = '';
      passIn.value = '';
      copyBtn.disabled = true;
      if (subtle) ctx.setNotice('Cleared inputs and output.');
    }

    showBox.onchange = () => {
      passIn.type = showBox.checked ? 'text' : 'password';
    };

    root.append(modeBar, passRow, showWrap, inWrap, actions, outWrap);
    setMode('encrypt');
    updateAvailability();
  }

  (mmt.panels ??= {})['aes-encrypt'] = { mount };
})();
