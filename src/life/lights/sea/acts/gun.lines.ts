// The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, the gun's price at the
// pier, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without
// (10c: one short line at 1024 wide in every language; 10d: the mouse aims and looks, a click fires, Esc frees the
// mouse, still one line at 1024 × 700, the armed German widest at 494 px of 512).
// In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('gun', {
  en: { 'gun.fire': 'Fire', 'gun.loading': 'Loading', 'gun.none': 'No gun', 'gun.side': 'Turn her side', 'gun.price': 'Gun · {n} gold', 'gun.keys': 'W sail · A/D steer · S leave · click fires · Esc frees mouse', 'gun.keys-unarmed': 'W sail · A/D steer · S leave · mouse looks round · Esc frees mouse' },
  zh: { 'gun.fire': '开炮', 'gun.loading': '装弹中', 'gun.none': '没有炮', 'gun.side': '侧过船身', 'gun.price': '船炮 · {n}金币', 'gun.keys': 'W 航行 · A/D 转舵 · S 离开 · 点击开炮 · Esc 释放鼠标', 'gun.keys-unarmed': 'W 航行 · A/D 转舵 · S 离开 · 鼠标环顾 · Esc 释放鼠标' },
  es: { 'gun.fire': 'Fuego', 'gun.loading': 'Cargando', 'gun.none': 'Sin cañón', 'gun.side': 'Pon el costado', 'gun.price': 'Cañón · {n} de oro', 'gun.keys': 'W navegar · A/D girar · S salir · clic: disparar · Esc: soltar', 'gun.keys-unarmed': 'W navegar · A/D girar · S salir · ratón: mirar · Esc suelta el ratón' },
  fr: { 'gun.fire': 'Feu', 'gun.loading': 'Chargement', 'gun.none': 'Pas de canon', 'gun.side': 'Présente le flanc', 'gun.price': 'Canon · {n} or', 'gun.keys': 'W naviguer · A/D barrer · S quitter · clic : tirer · Échap : libérer', 'gun.keys-unarmed': 'W naviguer · A/D barrer · S quitter · souris : regarder · Échap libère la souris' },
  pt: { 'gun.fire': 'Fogo', 'gun.loading': 'Carregando', 'gun.none': 'Sem canhão', 'gun.side': 'Vire o costado', 'gun.price': 'Canhão · {n} de ouro', 'gun.keys': 'W navegar · A/D virar · S sair · clique: disparar · Esc: soltar', 'gun.keys-unarmed': 'W navegar · A/D virar · S sair · mouse: olhar · Esc solta o mouse' },
  ja: { 'gun.fire': '撃て', 'gun.loading': '装填中', 'gun.none': '大砲がない', 'gun.side': '船の横を向けて', 'gun.price': '大砲 · {n}ゴールド', 'gun.keys': 'W 航行 · A/D 舵 · S 舵を離れる · クリック：撃つ · Escでマウス解放', 'gun.keys-unarmed': 'W 航行 · A/D 舵 · S 舵を離れる · マウス：見回す · Escでマウス解放' },
  ko: { 'gun.fire': '발사', 'gun.loading': '장전 중', 'gun.none': '대포 없음', 'gun.side': '배의 옆면을 돌리세요', 'gun.price': '대포 · {n}골드', 'gun.keys': 'W 항해 · A/D 조타 · S 나가기 · 클릭: 발사 · Esc: 마우스 해제', 'gun.keys-unarmed': 'W 항해 · A/D 조타 · S 나가기 · 마우스: 둘러보기 · Esc: 마우스 해제' },
  de: { 'gun.fire': 'Feuer', 'gun.loading': 'Wird geladen', 'gun.none': 'Keine Kanone', 'gun.side': 'Breitseite drehen', 'gun.price': 'Kanone · {n} Gold', 'gun.keys': 'W segeln · A/D steuern · S verlassen · Klick: feuern · Esc: Maus frei', 'gun.keys-unarmed': 'W segeln · A/D steuern · S verlassen · Maus: umsehen · Esc gibt die Maus frei' },
  tr: { 'gun.fire': 'Ateş', 'gun.loading': 'Dolduruluyor', 'gun.none': 'Top yok', 'gun.side': 'Bordayı çevir', 'gun.price': 'Top · {n} altın', 'gun.keys': 'W yelken · A/D dümen · S ayrıl · tıkla: ateş · Esc fareyi bırakır', 'gun.keys-unarmed': 'W yelken · A/D dümen · S ayrıl · fare: etrafa bak · Esc fareyi bırakır' },
});
