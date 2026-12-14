// The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, the gun's price at the
// pier, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without
// (10c: one short line at 1024 wide in every language).
// In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('gun', {
  en: { 'gun.fire': 'Fire', 'gun.loading': 'Loading', 'gun.none': 'No gun', 'gun.side': 'Turn her side', 'gun.price': 'Gun · {n} gold', 'gun.hit': 'A hit!', 'gun.short': 'Short', 'gun.keys': 'W/S sail · A/D steer · cursor at an edge looks round · click fires', 'gun.keys-unarmed': 'W/S sail · A/D steer · cursor at an edge looks round' },
  zh: { 'gun.fire': '开炮', 'gun.loading': '装弹中', 'gun.none': '没有炮', 'gun.side': '侧过船身', 'gun.price': '船炮 · {n}金币', 'gun.hit': '命中！', 'gun.short': '落空', 'gun.keys': 'W/S 航行 · A/D 转舵 · 光标移到边缘环顾 · 点击开炮', 'gun.keys-unarmed': 'W/S 航行 · A/D 转舵 · 光标移到边缘环顾' },
  es: { 'gun.fire': 'Fuego', 'gun.loading': 'Cargando', 'gun.none': 'Sin cañón', 'gun.side': 'Pon el costado', 'gun.price': 'Cañón · {n} de oro', 'gun.hit': '¡Impacto!', 'gun.short': 'Corto', 'gun.keys': 'W/S navegar · A/D girar · cursor en un borde: mirar · clic: disparar', 'gun.keys-unarmed': 'W/S navegar · A/D girar · cursor en un borde: mirar' },
  fr: { 'gun.fire': 'Feu', 'gun.loading': 'Chargement', 'gun.none': 'Pas de canon', 'gun.side': 'Présente le flanc', 'gun.price': 'Canon · {n} or', 'gun.hit': 'Touché !', 'gun.short': 'Trop court', 'gun.keys': 'W/S naviguer · A/D barrer · curseur au bord : regarder · clic : tirer', 'gun.keys-unarmed': 'W/S naviguer · A/D barrer · curseur au bord : regarder' },
  pt: { 'gun.fire': 'Fogo', 'gun.loading': 'Carregando', 'gun.none': 'Sem canhão', 'gun.side': 'Vire o costado', 'gun.price': 'Canhão · {n} de ouro', 'gun.hit': 'Acertou!', 'gun.short': 'Curto', 'gun.keys': 'W/S navegar · A/D virar · cursor na borda: olhar · clique: disparar', 'gun.keys-unarmed': 'W/S navegar · A/D virar · cursor na borda: olhar' },
  ja: { 'gun.fire': '撃て', 'gun.loading': '装填中', 'gun.none': '大砲がない', 'gun.side': '船の横を向けて', 'gun.price': '大砲 · {n}ゴールド', 'gun.hit': '命中！', 'gun.short': '届かず', 'gun.keys': 'W/S 航行 · A/D 舵 · カーソルを端へ：見回す · クリック：撃つ', 'gun.keys-unarmed': 'W/S 航行 · A/D 舵 · カーソルを端へ：見回す' },
  ko: { 'gun.fire': '발사', 'gun.loading': '장전 중', 'gun.none': '대포 없음', 'gun.side': '배의 옆면을 돌리세요', 'gun.price': '대포 · {n}골드', 'gun.hit': '명중!', 'gun.short': '빗나감', 'gun.keys': 'W/S 항해 · A/D 조타 · 커서를 가장자리로: 둘러보기 · 클릭: 발사', 'gun.keys-unarmed': 'W/S 항해 · A/D 조타 · 커서를 가장자리로: 둘러보기' },
  de: { 'gun.fire': 'Feuer', 'gun.loading': 'Wird geladen', 'gun.none': 'Keine Kanone', 'gun.side': 'Breitseite drehen', 'gun.price': 'Kanone · {n} Gold', 'gun.hit': 'Treffer!', 'gun.short': 'Zu kurz', 'gun.keys': 'W/S segeln · A/D steuern · Zeiger am Rand: umsehen · Klick: feuern', 'gun.keys-unarmed': 'W/S segeln · A/D steuern · Zeiger am Rand: umsehen' },
  tr: { 'gun.fire': 'Ateş', 'gun.loading': 'Dolduruluyor', 'gun.none': 'Top yok', 'gun.side': 'Bordayı çevir', 'gun.price': 'Top · {n} altın', 'gun.hit': 'İsabet!', 'gun.short': 'Kısa', 'gun.keys': 'W/S yelken · A/D dümen · imleç kenarda: etrafa bak · tıkla: ateş', 'gun.keys-unarmed': 'W/S yelken · A/D dümen · imleç kenarda: etrafa bak' },
});
