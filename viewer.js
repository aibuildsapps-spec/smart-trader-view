// Smart Trader phone page: decrypts the encrypted snapshot in the browser with the access code.
// The code never leaves this device. It is remembered here so it only has to be typed once.
(() => {
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const KEY = 'st_code';

  async function decrypt(pack, code) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64(pack.salt), iterations: pack.iter, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(pack.iv) }, key, b64(pack.ct));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function ask(message) {
    return new Promise(resolve => {
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:var(--bg,#0e1116);color:var(--text,#e8ebf0);font:15px system-ui,sans-serif';
      box.innerHTML = `<form style="display:grid;gap:12px;width:min(320px,90vw)"><h1 style="font-size:21px;margin:0">Smart Trader</h1>
        <label>Access code<br><input id="stc" autocomplete="off" autocapitalize="none" style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border-radius:8px;border:1px solid #98a2b3"></label>
        <button style="font:inherit;padding:10px;border-radius:8px;border:0;background:#1f4fd1;color:#fff">Open the dashboard</button>
        <div style="color:#ff7b6e;min-height:1.4em">${message || ''}</div></form>`;
      document.body.appendChild(box);
      const input = box.querySelector('#stc');
      input.focus();
      box.querySelector('form').onsubmit = ev => { ev.preventDefault(); box.remove(); resolve(input.value); };
    });
  }

  let shown = false;
  window.loadSnapshot = async () => {
    const res = await fetch('data.enc.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No snapshot has been published yet.');
    const pack = await res.json();
    let code = localStorage.getItem(KEY), message = '';
    for (;;) {
      if (!code) code = await ask(message);
      try {
        const state = await decrypt(pack, code);
        localStorage.setItem(KEY, code);
        if (!shown) {
          shown = true;
          const link = document.createElement('p');
          link.style.cssText = 'text-align:center;font-size:12px;margin:0 0 30px';
          link.innerHTML = '<a href="#" style="color:var(--muted,#98a2b3)">Forget the access code on this device</a>';
          link.firstChild.onclick = ev => { ev.preventDefault(); localStorage.removeItem(KEY); location.reload(); };
          document.body.appendChild(link);
        }
        return state;
      } catch (err) {
        localStorage.removeItem(KEY);
        code = null;
        message = 'That code is not right.';
      }
    }
  };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
