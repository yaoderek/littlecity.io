// The hulk's lines (Fighting, orders 02a, 02c): her name over her, the word as she sinks (her timber floats), and
// the word as her timber is taken aboard (its Blocks). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('hulk', {
  en: { 'hulk.name': 'A burnt longship, adrift', 'hulk.sunk': 'Sunk. Her timber floats.', 'hulk.aboard': { one: 'Her timber aboard: {n} Block', other: 'Her timber aboard: {n} Blocks' } },
  zh: { 'hulk.name': '一艘烧毁的长船，正在漂流', 'hulk.sunk': '击沉。她的木料漂在水上。', 'hulk.aboard': { other: '她的木料已上船：{n}个方块' } },
  es: { 'hulk.name': 'Un barco vikingo quemado, a la deriva', 'hulk.sunk': 'Hundido. Su madera flota.', 'hulk.aboard': { one: 'Su madera a bordo: {n} Bloque', other: 'Su madera a bordo: {n} Bloques' } },
  fr: { 'hulk.name': 'Un drakkar brûlé, à la dérive', 'hulk.sunk': 'Coulé. Son bois flotte.', 'hulk.aboard': { one: 'Son bois à bord : {n} Bloc', other: 'Son bois à bord : {n} Blocs' } },
  pt: { 'hulk.name': 'Um barco viking queimado, à deriva', 'hulk.sunk': 'Afundado. A sua madeira flutua.', 'hulk.aboard': { one: 'A sua madeira a bordo: {n} Bloco', other: 'A sua madeira a bordo: {n} Blocos' } },
  ja: { 'hulk.name': '焼けた海賊船、漂流中', 'hulk.sunk': '撃沈。船材が浮かんでいる。', 'hulk.aboard': { other: '船材を積んだ：ブロック{n}個' } },
  ko: { 'hulk.name': '불탄 롱십, 표류 중', 'hulk.sunk': '격침. 배의 목재가 떠 있다.', 'hulk.aboard': { other: '배의 목재를 실었다: 블록 {n}개' } },
  de: { 'hulk.name': 'Ein verbranntes Drachenboot, treibend', 'hulk.sunk': 'Versenkt. Ihr Holz treibt.', 'hulk.aboard': { one: 'Ihr Holz an Bord: {n} Block', other: 'Ihr Holz an Bord: {n} Blöcke' } },
  tr: { 'hulk.name': 'Yanmış bir uzun gemi, sürükleniyor', 'hulk.sunk': 'Batırıldı. Kerestesi yüzüyor.', 'hulk.aboard': { other: 'Kerestesi gemide: {n} Blok' } },
});
