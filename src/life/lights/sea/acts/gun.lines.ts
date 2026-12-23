// The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, the gun's price at the
// pier, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without
// (10c: one short line at 1024 wide in every language; 10d: the mouse aims and looks, a click fires, Esc frees the
// mouse, still one line at 1024 × 700, the armed German widest at 494 px of 512; Sea 31: S backs her, Esc leaves).
// In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('gun', {
  en: { 'gun.fire': 'Fire', 'gun.loading': 'Loading', 'gun.none': 'No gun', 'gun.side': 'Turn her side', 'gun.price': 'Gun · {n} gold', 'gun.keys': 'Mouse steers · hold W to sail · S back · click fires · Esc leave', 'gun.keys-unarmed': 'Mouse steers · hold W to sail · S back · Esc leave' },
  zh: { 'gun.fire': '开炮', 'gun.loading': '装弹中', 'gun.none': '没有炮', 'gun.side': '侧过船身', 'gun.price': '船炮 · {n}金币', 'gun.keys': '鼠标定方向 · 按住 W 航行 · S 后退 · 点击开炮 · Esc 离开', 'gun.keys-unarmed': '鼠标定方向 · 按住 W 航行 · S 后退 · Esc 离开' },
  es: { 'gun.fire': 'Fuego', 'gun.loading': 'Cargando', 'gun.none': 'Sin cañón', 'gun.side': 'Pon el costado', 'gun.price': 'Cañón · {n} de oro', 'gun.keys': 'Ratón: rumbo · mantén W: navegar · S atrás · clic: disparar · Esc: salir', 'gun.keys-unarmed': 'Ratón: rumbo · mantén W: navegar · S atrás · Esc: salir' },
  fr: { 'gun.fire': 'Feu', 'gun.loading': 'Chargement', 'gun.none': 'Pas de canon', 'gun.side': 'Présente le flanc', 'gun.price': 'Canon · {n} or', 'gun.keys': 'Souris : cap · maintiens W : naviguer · S reculer · clic : tirer · Échap : quitter', 'gun.keys-unarmed': 'Souris : cap · maintiens W : naviguer · S reculer · Échap : quitter' },
  pt: { 'gun.fire': 'Fogo', 'gun.loading': 'Carregando', 'gun.none': 'Sem canhão', 'gun.side': 'Vire o costado', 'gun.price': 'Canhão · {n} de ouro', 'gun.keys': 'Mouse: rumo · segure W: navegar · S ré · clique: disparar · Esc: sair', 'gun.keys-unarmed': 'Mouse: rumo · segure W: navegar · S ré · Esc: sair' },
  ja: { 'gun.fire': '撃て', 'gun.loading': '装填中', 'gun.none': '大砲がない', 'gun.side': '船の横を向けて', 'gun.price': '大砲 · {n}ゴールド', 'gun.keys': 'マウスで向き · W長押しで航行 · S 後退 · クリック：撃つ · Escで舵を離れる', 'gun.keys-unarmed': 'マウスで向き · W長押しで航行 · S 後退 · Escで舵を離れる' },
  ko: { 'gun.fire': '발사', 'gun.loading': '장전 중', 'gun.none': '대포 없음', 'gun.side': '배의 옆면을 돌리세요', 'gun.price': '대포 · {n}골드', 'gun.keys': '마우스로 방향 · W를 눌러 항해 · S 후진 · 클릭: 발사 · Esc: 나가기', 'gun.keys-unarmed': '마우스로 방향 · W를 눌러 항해 · S 후진 · Esc: 나가기' },
  de: { 'gun.fire': 'Feuer', 'gun.loading': 'Wird geladen', 'gun.none': 'Keine Kanone', 'gun.side': 'Breitseite drehen', 'gun.price': 'Kanone · {n} Gold', 'gun.keys': 'Maus lenkt · W halten: segeln · S zurück · Klick: feuern · Esc: verlassen', 'gun.keys-unarmed': 'Maus lenkt · W halten: segeln · S zurück · Esc: verlassen' },
  tr: { 'gun.fire': 'Ateş', 'gun.loading': 'Dolduruluyor', 'gun.none': 'Top yok', 'gun.side': 'Bordayı çevir', 'gun.price': 'Top · {n} altın', 'gun.keys': 'Fare yön verir · W basılı: yelken · S geri · tıkla: ateş · Esc: ayrıl', 'gun.keys-unarmed': 'Fare yön verir · W basılı: yelken · S geri · Esc: ayrıl' },
});
