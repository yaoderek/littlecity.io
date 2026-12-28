// The hulk's lines (Fighting, orders 02a, 02c): her name over her, the word as she sinks (her timber floats), and
// the word as her timber is taken aboard (its Blocks). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('hulk', {
  en: { 'hulk.name': 'A burnt longship, adrift', 'hulk.sunk': 'Sunk! Sail over the wood to pick it up.', 'hulk.aboard': 'Wood aboard' },
  zh: { 'hulk.name': '一艘烧毁的长船，正在漂流', 'hulk.sunk': '击沉了！开过去把木头捞上来。', 'hulk.aboard': '木头上船了' },
  es: { 'hulk.name': 'Un barco vikingo quemado, a la deriva', 'hulk.sunk': '¡Hundido! Pasa por encima de la madera para recogerla.', 'hulk.aboard': 'Madera a bordo' },
  fr: { 'hulk.name': 'Un drakkar brûlé, à la dérive', 'hulk.sunk': 'Coulé ! Passe sur le bois pour le ramasser.', 'hulk.aboard': 'Bois à bord' },
  pt: { 'hulk.name': 'Um barco viking queimado, à deriva', 'hulk.sunk': 'Afundou! Passe por cima da madeira para apanhá-la.', 'hulk.aboard': 'Madeira a bordo' },
  ja: { 'hulk.name': '焼けた海賊船、漂流中', 'hulk.sunk': '沈めた！浮いた木材の上を通って拾おう。', 'hulk.aboard': '木材を積んだ' },
  ko: { 'hulk.name': '불탄 롱십, 표류 중', 'hulk.sunk': '가라앉혔어요! 나무 위로 지나가며 주우세요.', 'hulk.aboard': '나무를 실었어요' },
  de: { 'hulk.name': 'Ein verbranntes Drachenboot, treibend', 'hulk.sunk': 'Versenkt! Fahr über das Holz, um es einzusammeln.', 'hulk.aboard': 'Holz an Bord' },
  tr: { 'hulk.name': 'Yanmış bir uzun gemi, sürükleniyor', 'hulk.sunk': 'Battı! Keresteyi toplamak için üstünden geç.', 'hulk.aboard': 'Kereste gemide' },
});
