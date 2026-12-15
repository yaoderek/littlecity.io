// The ground fight's lines (Fighting 09a): what the drawing tells (`told`: a gate down, a squad falling back, a fort
// taken). In all nine languages. (The two picked orders' words went with the picking, order 11: squads storm by themselves.)
import { defineLines } from '@/i18n/content';

export default defineLines('ground', {
  en: { 'ground.gate': 'The gate is down.', 'ground.back': 'They fall back to the boats.', 'ground.won': 'The fort is yours.' },
  zh: { 'ground.gate': '城门破了。', 'ground.back': '他们退回船上。', 'ground.won': '堡垒归你了。' },
  es: { 'ground.gate': 'La puerta ha caído.', 'ground.back': 'Se retiran a los botes.', 'ground.won': 'El fuerte es tuyo.' },
  fr: { 'ground.gate': 'La porte est tombée.', 'ground.back': 'Ils se replient vers les bateaux.', 'ground.won': 'Le fort est à toi.' },
  pt: { 'ground.gate': 'O portão caiu.', 'ground.back': 'Eles recuam para os barcos.', 'ground.won': 'O forte é seu.' },
  ja: { 'ground.gate': '門が破れた。', 'ground.back': '彼らは船へ退いた。', 'ground.won': '砦はあなたのものだ。' },
  ko: { 'ground.gate': '성문이 무너졌다.', 'ground.back': '그들이 배로 물러난다.', 'ground.won': '요새는 당신의 것이다.' },
  de: { 'ground.gate': 'Das Tor ist gefallen.', 'ground.back': 'Sie ziehen sich zu den Booten zurück.', 'ground.won': 'Die Festung gehört dir.' },
  tr: { 'ground.gate': 'Kapı düştü.', 'ground.back': 'Teknelere geri çekiliyorlar.', 'ground.won': 'Kale artık senin.' },
});
