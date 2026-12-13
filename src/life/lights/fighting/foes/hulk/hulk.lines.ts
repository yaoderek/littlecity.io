// The hulk's lines (Fighting, order 02a): her name over her, and the pill as she sinks. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('hulk', {
  en: { 'hulk.name': 'A burnt longship, adrift', 'hulk.sunk': { one: 'Sunk: {n} block of her timber', other: 'Sunk: {n} blocks of her timber' } },
  zh: { 'hulk.name': '一艘烧毁的长船，正在漂流', 'hulk.sunk': { other: '击沉：她的木料{n}个方块' } },
  es: { 'hulk.name': 'Un barco vikingo quemado, a la deriva', 'hulk.sunk': { one: 'Hundido: {n} bloque de su madera', other: 'Hundido: {n} bloques de su madera' } },
  fr: { 'hulk.name': 'Un drakkar brûlé, à la dérive', 'hulk.sunk': { one: 'Coulé : {n} bloc de son bois', other: 'Coulé : {n} blocs de son bois' } },
  pt: { 'hulk.name': 'Um barco viking queimado, à deriva', 'hulk.sunk': { one: 'Afundado: {n} bloco da sua madeira', other: 'Afundado: {n} blocos da sua madeira' } },
  ja: { 'hulk.name': '焼けた海賊船、漂流中', 'hulk.sunk': { other: '撃沈：船材のブロック{n}個' } },
  ko: { 'hulk.name': '불탄 롱십, 표류 중', 'hulk.sunk': { other: '격침: 배의 목재 블록 {n}개' } },
  de: { 'hulk.name': 'Ein verbranntes Drachenboot, treibend', 'hulk.sunk': { one: 'Versenkt: {n} Block aus ihrem Holz', other: 'Versenkt: {n} Blöcke aus ihrem Holz' } },
  tr: { 'hulk.name': 'Yanmış bir uzun gemi, sürükleniyor', 'hulk.sunk': { other: 'Batırıldı: kerestesinden {n} blok' } },
});
