// The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, the gun's price at the
// pier, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without
// (10c: one short line at 1024 wide in every language; 10d: the mouse aims and looks, a click fires, Esc frees the
// mouse, still one line at 1024 × 700, the armed German widest at 494 px of 512; Sea 31: S backs her, Esc leaves).
// In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('gun', {
  en: { 'gun.fire': 'Fire', 'gun.loading': 'Loading', 'gun.none': 'No gun', 'gun.side': 'Turn her side', 'gun.price': 'Gun · {n} gold', 'gun.keys': 'W sail · S back · A/D steer · click fires · Esc leave', 'gun.keys-unarmed': 'W sail · S back · A/D steer · mouse looks round · Esc leave' },
  zh: { 'gun.fire': '开炮', 'gun.loading': '装弹中', 'gun.none': '没有炮', 'gun.side': '侧过船身', 'gun.price': '船炮 · {n}金币', 'gun.keys': 'W 航行 · S 后退 · A/D 转舵 · 点击开炮 · Esc 离开', 'gun.keys-unarmed': 'W 航行 · S 后退 · A/D 转舵 · 鼠标环顾 · Esc 离开' },
  es: { 'gun.fire': 'Fuego', 'gun.loading': 'Cargando', 'gun.none': 'Sin cañón', 'gun.side': 'Pon el costado', 'gun.price': 'Cañón · {n} de oro', 'gun.keys': 'W navegar · S atrás · A/D girar · clic: disparar · Esc: salir', 'gun.keys-unarmed': 'W navegar · S atrás · A/D girar · ratón: mirar · Esc: salir' },
  fr: { 'gun.fire': 'Feu', 'gun.loading': 'Chargement', 'gun.none': 'Pas de canon', 'gun.side': 'Présente le flanc', 'gun.price': 'Canon · {n} or', 'gun.keys': 'W naviguer · S reculer · A/D barrer · clic : tirer · Échap : quitter', 'gun.keys-unarmed': 'W naviguer · S reculer · A/D barrer · souris : regarder · Échap : quitter' },
  pt: { 'gun.fire': 'Fogo', 'gun.loading': 'Carregando', 'gun.none': 'Sem canhão', 'gun.side': 'Vire o costado', 'gun.price': 'Canhão · {n} de ouro', 'gun.keys': 'W navegar · S ré · A/D virar · clique: disparar · Esc: sair', 'gun.keys-unarmed': 'W navegar · S ré · A/D virar · mouse: olhar · Esc: sair' },
  ja: { 'gun.fire': '撃て', 'gun.loading': '装填中', 'gun.none': '大砲がない', 'gun.side': '船の横を向けて', 'gun.price': '大砲 · {n}ゴールド', 'gun.keys': 'W 航行 · S 後退 · A/D 舵 · クリック：撃つ · Escで舵を離れる', 'gun.keys-unarmed': 'W 航行 · S 後退 · A/D 舵 · マウス：見回す · Escで舵を離れる' },
  ko: { 'gun.fire': '발사', 'gun.loading': '장전 중', 'gun.none': '대포 없음', 'gun.side': '배의 옆면을 돌리세요', 'gun.price': '대포 · {n}골드', 'gun.keys': 'W 항해 · S 후진 · A/D 조타 · 클릭: 발사 · Esc: 나가기', 'gun.keys-unarmed': 'W 항해 · S 후진 · A/D 조타 · 마우스: 둘러보기 · Esc: 나가기' },
  de: { 'gun.fire': 'Feuer', 'gun.loading': 'Wird geladen', 'gun.none': 'Keine Kanone', 'gun.side': 'Breitseite drehen', 'gun.price': 'Kanone · {n} Gold', 'gun.keys': 'W segeln · S zurück · A/D steuern · Klick: feuern · Esc: verlassen', 'gun.keys-unarmed': 'W segeln · S zurück · A/D steuern · Maus: umsehen · Esc: verlassen' },
  tr: { 'gun.fire': 'Ateş', 'gun.loading': 'Dolduruluyor', 'gun.none': 'Top yok', 'gun.side': 'Bordayı çevir', 'gun.price': 'Top · {n} altın', 'gun.keys': 'W yelken · S geri · A/D dümen · tıkla: ateş · Esc: ayrıl', 'gun.keys-unarmed': 'W yelken · S geri · A/D dümen · fare: etrafa bak · Esc: ayrıl' },
});
