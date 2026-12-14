// The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, the gun's price at the
// pier, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without
// (10c: one short line at 1024 wide in every language; 10d: the mouse aims and looks, a click fires, Esc frees the
// mouse, still one line at 1024 × 700, the armed German widest at 494 px of 512).
// In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('gun', {
  en: { 'gun.fire': 'Fire', 'gun.loading': 'Loading', 'gun.none': 'No gun', 'gun.side': 'Turn her side', 'gun.price': 'Gun · {n} gold', 'gun.hit': 'A hit!', 'gun.short': 'Short', 'gun.keys': 'W/S sail · A/D steer · mouse aims · click fires · Esc frees mouse', 'gun.keys-unarmed': 'W/S sail · A/D steer · mouse looks round · Esc frees mouse' },
  zh: { 'gun.fire': '开炮', 'gun.loading': '装弹中', 'gun.none': '没有炮', 'gun.side': '侧过船身', 'gun.price': '船炮 · {n}金币', 'gun.hit': '命中！', 'gun.short': '落空', 'gun.keys': 'W/S 航行 · A/D 转舵 · 鼠标瞄准 · 点击开炮 · Esc 释放鼠标', 'gun.keys-unarmed': 'W/S 航行 · A/D 转舵 · 鼠标环顾 · Esc 释放鼠标' },
  es: { 'gun.fire': 'Fuego', 'gun.loading': 'Cargando', 'gun.none': 'Sin cañón', 'gun.side': 'Pon el costado', 'gun.price': 'Cañón · {n} de oro', 'gun.hit': '¡Impacto!', 'gun.short': 'Corto', 'gun.keys': 'W/S navegar · A/D girar · ratón: apuntar · clic: disparar · Esc: soltar', 'gun.keys-unarmed': 'W/S navegar · A/D girar · ratón: mirar · Esc suelta el ratón' },
  fr: { 'gun.fire': 'Feu', 'gun.loading': 'Chargement', 'gun.none': 'Pas de canon', 'gun.side': 'Présente le flanc', 'gun.price': 'Canon · {n} or', 'gun.hit': 'Touché !', 'gun.short': 'Trop court', 'gun.keys': 'W/S naviguer · A/D barrer · souris : viser · clic : tirer · Échap : libérer', 'gun.keys-unarmed': 'W/S naviguer · A/D barrer · souris : regarder · Échap libère la souris' },
  pt: { 'gun.fire': 'Fogo', 'gun.loading': 'Carregando', 'gun.none': 'Sem canhão', 'gun.side': 'Vire o costado', 'gun.price': 'Canhão · {n} de ouro', 'gun.hit': 'Acertou!', 'gun.short': 'Curto', 'gun.keys': 'W/S navegar · A/D virar · mouse: mirar · clique: disparar · Esc: soltar', 'gun.keys-unarmed': 'W/S navegar · A/D virar · mouse: olhar · Esc solta o mouse' },
  ja: { 'gun.fire': '撃て', 'gun.loading': '装填中', 'gun.none': '大砲がない', 'gun.side': '船の横を向けて', 'gun.price': '大砲 · {n}ゴールド', 'gun.hit': '命中！', 'gun.short': '届かず', 'gun.keys': 'W/S 航行 · A/D 舵 · マウス：狙う · クリック：撃つ · Escでマウス解放', 'gun.keys-unarmed': 'W/S 航行 · A/D 舵 · マウス：見回す · Escでマウス解放' },
  ko: { 'gun.fire': '발사', 'gun.loading': '장전 중', 'gun.none': '대포 없음', 'gun.side': '배의 옆면을 돌리세요', 'gun.price': '대포 · {n}골드', 'gun.hit': '명중!', 'gun.short': '빗나감', 'gun.keys': 'W/S 항해 · A/D 조타 · 마우스: 조준 · 클릭: 발사 · Esc: 마우스 해제', 'gun.keys-unarmed': 'W/S 항해 · A/D 조타 · 마우스: 둘러보기 · Esc: 마우스 해제' },
  de: { 'gun.fire': 'Feuer', 'gun.loading': 'Wird geladen', 'gun.none': 'Keine Kanone', 'gun.side': 'Breitseite drehen', 'gun.price': 'Kanone · {n} Gold', 'gun.hit': 'Treffer!', 'gun.short': 'Zu kurz', 'gun.keys': 'W/S segeln · A/D steuern · Maus: zielen · Klick: feuern · Esc: Maus frei', 'gun.keys-unarmed': 'W/S segeln · A/D steuern · Maus: umsehen · Esc gibt die Maus frei' },
  tr: { 'gun.fire': 'Ateş', 'gun.loading': 'Dolduruluyor', 'gun.none': 'Top yok', 'gun.side': 'Bordayı çevir', 'gun.price': 'Top · {n} altın', 'gun.hit': 'İsabet!', 'gun.short': 'Kısa', 'gun.keys': 'W/S yelken · A/D dümen · fare: nişan · tıkla: ateş · Esc fareyi bırakır', 'gun.keys-unarmed': 'W/S yelken · A/D dümen · fare: etrafa bak · Esc fareyi bırakır' },
});
