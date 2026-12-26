// 記事の共有。端末の共有画面が使えるときだけ「ほかのアプリ」を出す
const box = document.querySelector('.share');
const { title, url } = box.dataset;
const copy = box.querySelector('[data-copy]');
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(url); copy.textContent = 'コピーした'; }
  catch { copy.textContent = 'コピーできなかった'; }
  setTimeout(() => { copy.textContent = 'リンクをコピー'; }, 2000);
});
if (navigator.share) {
  const more = box.querySelector('[data-share]');
  more.hidden = false;
  more.addEventListener('click', () => navigator.share({ title, url }).catch(() => {}));
}
