// The Empire beta's feedback form: what was fun, what was confusing or broken. Opened from Empire's menu, and offered once
// after half an hour of play (src/ui/interface.ts). What is written stays in the boxes until it has really gone. Owner: Interface.
import './form.css';
import { sendFeedback } from '@/app/analytics';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';

/** The longest answer sent, letters. */
const MOST = 4000;
/** What was written and not sent: there again when the form is opened again. */
const draft = { fun: '', confusing: '' };

export function openFeedback(root: HTMLElement, from: 'menu' | 'asked', say: (text: string) => void): void {
  root.querySelector('.lc-beta-form')?.remove();
  const box = (id: 'fun' | 'confusing'): HTMLTextAreaElement => {
    const b = el('textarea', { attrs: { id: `lc-beta-${id}`, rows: '3', maxlength: String(MOST), 'data-ui': `beta-${id}` } });
    b.value = draft[id];
    b.addEventListener('input', () => {
      draft[id] = b.value;
      ready();
    });
    return b;
  };
  const fun = box('fun'), confusing = box('confusing');
  const said = el('small', { text: t('Sent with how far you have played and what computer you use, so problems can be found.'), attrs: { role: 'status' } });
  const send = el('button', { class: 'lc-text-btn lc-primary', text: t('Send'), attrs: { type: 'button', 'data-ui': 'beta-send' } });
  const ready = (): void => void (send.disabled = !(fun.value.trim() || confusing.value.trim()));
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close', attrs: { 'data-ui': 'beta-close' }, on: { click: () => card.remove() } });
  const title = t('How is the Empire beta?');
  const card = el('div', { class: 'lc-card lc-welcome lc-beta-form', attrs: { role: 'dialog', 'aria-label': title, 'data-ui': 'beta-form' } }, [
    shut,
    el('strong', { text: title }),
    el('label', { text: t('What was fun?'), attrs: { for: 'lc-beta-fun' } }),
    fun,
    el('label', { text: t('What was confusing or broken?'), attrs: { for: 'lc-beta-confusing' } }),
    confusing,
    said,
    send,
  ]);
  send.addEventListener('click', () => {
    send.disabled = true;
    void sendFeedback({ fun: fun.value.trim(), confusing: confusing.value.trim(), from }).then((gone) => {
      if (!gone) {
        said.textContent = t('That did not send. An ad blocker may be in the way. Your words are still here.');
        return ready();
      }
      draft.fun = draft.confusing = '';
      card.remove();
      say(t('Thank you! Your feedback was sent.'));
    });
  });
  // (The keys written with never reach the game, and Escape puts the card away: tools/empire-beta/head.js.)
  ready();
  root.append(card);
  fun.focus();
}
