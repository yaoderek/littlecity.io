// (Fighting 19) Command passes: her ship at the helm sinks and she takes the helm of the next. `{from}` and `{to}` are
// the ships' names (../../ships/launch-plate.ts `nameOf`); her first boat has none, and is "your boat".
import { defineLines } from '@/i18n/content';

export default defineLines('command', {
  en: {
    'command.ships': 'The {from} sinks. You take the {to}’s helm',
    'command.from-first': 'Your boat sinks. You take the {to}’s helm',
    'command.to-first': 'The {from} sinks. You take your boat’s helm',
  },
  zh: {
    'command.ships': '{from}沉没了。你接过了{to}的舵',
    'command.from-first': '你的小船沉没了。你接过了{to}的舵',
    'command.to-first': '{from}沉没了。你接过了你的小船的舵',
  },
  es: {
    'command.ships': 'El {from} se hunde. Tomas el timón del {to}',
    'command.from-first': 'Tu barca se hunde. Tomas el timón del {to}',
    'command.to-first': 'El {from} se hunde. Tomas el timón de tu barca',
  },
  fr: {
    'command.ships': 'Le {from} coule. Vous prenez la barre du {to}',
    'command.from-first': 'Votre bateau coule. Vous prenez la barre du {to}',
    'command.to-first': 'Le {from} coule. Vous prenez la barre de votre bateau',
  },
  pt: {
    'command.ships': 'O {from} afunda. Você assume o leme do {to}',
    'command.from-first': 'Seu barco afunda. Você assume o leme do {to}',
    'command.to-first': 'O {from} afunda. Você assume o leme do seu barco',
  },
  ja: {
    'command.ships': '{from}が沈む。{to}の舵を取った',
    'command.from-first': 'あなたの船が沈む。{to}の舵を取った',
    'command.to-first': '{from}が沈む。自分の船の舵を取った',
  },
  ko: {
    'command.ships': '{from}이(가) 침몰합니다. {to}의 키를 잡았습니다',
    'command.from-first': '당신의 배가 침몰합니다. {to}의 키를 잡았습니다',
    'command.to-first': '{from}이(가) 침몰합니다. 당신의 배의 키를 잡았습니다',
  },
  de: {
    'command.ships': 'Die {from} sinkt. Du übernimmst das Ruder der {to}',
    'command.from-first': 'Dein Boot sinkt. Du übernimmst das Ruder der {to}',
    'command.to-first': 'Die {from} sinkt. Du übernimmst das Ruder deines Boots',
  },
  tr: {
    'command.ships': '{from} batıyor. {to} gemisinin dümenini aldın',
    'command.from-first': 'Teknen batıyor. {to} gemisinin dümenini aldın',
    'command.to-first': '{from} batıyor. Kendi teknenin dümenini aldın',
  },
});
