// いいね。数が読めたときだけボタンを出す。押したことは、この端末の中にだけ覚える
const b = document.querySelector('[data-iine]');
const url = b.dataset.iine, num = b.querySelector('span'), key = `iine:${url.split('/').pop()}`;
const mem = { get: () => { try { return localStorage.getItem(key); } catch { return null; } }, set: () => { try { localStorage.setItem(key, '1'); } catch { /* 覚えられない端末でも押せる */ } } };
const show = (n) => { num.textContent = n || ''; };
const done = () => { b.disabled = true; b.classList.add('on'); };
const ask = async (o) => { const r = await fetch(url, o); if (!r.ok) throw new Error(r.status); return (await r.json()).n; };
ask().then((n) => { show(n); if (mem.get()) done(); b.hidden = false; b.nextElementSibling.hidden = false; }).catch(() => {});
b.addEventListener('click', async () => {
  b.disabled = true;
  try { show(await ask({ method: 'POST' })); mem.set(); done(); }
  catch { b.disabled = false; b.nextElementSibling.textContent = '送れなかった。少し待って、もう一度押して。'; }
});
