// The keys at the helm, always there (2026-12-29, Derek: "why are the controls gone when sailing like C to change or change ships").
// A small column in the bottom right over her belt, made of the helm's own line ("W sail · R next ship · Esc leave"): each key a cap.
import { keyCap } from '../ask/ask';

/** One key of the line: its cap ('' where the words name none) and what it does. */
export interface HelmKey { readonly cap: string; readonly does: string }

/** The line taken apart; leaving the helm last. */
export function helmKeys(line: string): HelmKey[] {
  const all = line.split(' · ').map((part): HelmKey => {
    const m = /^(Esc|Échap|[A-Z](?:\/[A-Z])?|click|mouse)(?![a-z])[\s:：で]*(.+)$/u.exec(part) ?? /^([^:：]{1,10}?)\s*[:：]\s*(.+)$/u.exec(part);
    return m ? { cap: m[1]!, does: m[2]! } : { cap: '', does: part };
  });
  // (Derek: "also combine wasd into one thing") W, S and A/D are one key cap: sail.
  if (all[0]?.cap === 'W' && all[1]?.cap === 'S' && all[2]?.cap === 'A/D') all.splice(0, 3, { cap: 'WASD', does: all[0].does });
  const leaves = (k: HelmKey): boolean => k.cap === 'Esc' || k.cap === 'Échap';
  return [...all.filter((k) => !leaves(k)), ...all.filter(leaves)];
}

export interface HelmKeyList {
  /** Up with this line, or away (null). */
  show(line: string | null): void;
  dispose(): void;
}

export function mountHelmKeys(layer: HTMLElement): HelmKeyList {
  const box = document.createElement('div');
  box.className = 'lc-helm-keys';
  box.dataset.ui = 'helm-keys';
  box.hidden = true;
  layer.appendChild(box);
  let said = '';
  return {
    show(line) {
      if (box.hidden !== (line === null)) box.hidden = line === null;
      if (line === null || line === said) return;
      said = line;
      box.replaceChildren(...helmKeys(line).map((k) => {
        const row = document.createElement('div');
        row.append(k.does.charAt(0).toLocaleUpperCase(document.documentElement.lang || undefined) + k.does.slice(1), ...(k.cap ? [keyCap(k.cap)] : []));
        return row;
      }));
    },
    dispose: () => box.remove(),
  };
}
