// The drawing in index.html that shows while the town loads. Fade it, then take it out of the page.
/** The page whose loader is gone (asked every frame; the page is not searched again, Platform 33). */
let gone: Document | null = null;
export function dismissLoader(doc: Document = document): void {
  if (gone === doc) return;
  const el = doc.querySelector<HTMLElement>('.lc-loading');
  if (!el || el.dataset.state === 'done') return;
  gone = doc;
  el.dataset.state = 'done';
  // (Slice 07) A new Empire's opening keeps the drawing up until its first picture can follow it, and takes it away itself.
  if (el.dataset.kept) return;
  if (doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches) return el.remove();
  el.addEventListener('transitionend', (e) => {
    if (e.target === el) el.remove();
  });
  setTimeout(() => el.remove(), 600);
}
