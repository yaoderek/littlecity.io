// Her fleet's target (Fighting 17): the one line that teaches T, said once in a game the first time her ships fight
// beside her, and the helm's keys line with her fleet out (the gun's own line, ../../sea/acts/gun.lines.ts, with
// "T target" in it and "mouse aims" left out: the crosshair shows it; one line at 1024 × 700). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('target', {
  en: { 'target.teach': 'Press T over a ship: your fleet fires on it', 'target.keys': 'Mouse steers · hold W to sail · S back · click fires · T target · Esc leave' },
  zh: { 'target.teach': '把准星移到一艘船上按 T：你的船队会集中炮击它', 'target.keys': '鼠标定方向 · 按住 W 航行 · S 后退 · 点击开炮 · T 选定目标 · Esc 离开' },
  es: { 'target.teach': 'Pulsa T sobre un barco: tu flota dispara contra él', 'target.keys': 'Ratón: rumbo · mantén W: navegar · S atrás · clic: disparar · T: objetivo · Esc: salir' },
  fr: { 'target.teach': 'Appuie sur T sur un navire : ta flotte tire dessus', 'target.keys': 'Souris : cap · maintiens W : naviguer · S reculer · clic : tirer · T : cible · Échap : quitter' },
  pt: { 'target.teach': 'Aperte T sobre um navio: sua frota atira nele', 'target.keys': 'Mouse: rumo · segure W: navegar · S ré · clique: disparar · T: alvo · Esc: sair' },
  ja: { 'target.teach': '船に照準を合わせてTを押すと、艦隊がその船を撃つ', 'target.keys': 'マウスで向き · W長押しで航行 · S 後退 · クリック：撃つ · T：標的 · Escで舵を離れる' },
  ko: { 'target.teach': '배에 조준하고 T를 누르면 함대가 그 배를 공격합니다', 'target.keys': '마우스로 방향 · W를 눌러 항해 · S 후진 · 클릭: 발사 · T: 표적 · Esc: 나가기' },
  de: { 'target.teach': 'Drück T über einem Schiff: deine Flotte feuert darauf', 'target.keys': 'Maus lenkt · W halten: segeln · S zurück · Klick: feuern · T: Ziel · Esc: verlassen' },
  tr: { 'target.teach': 'Bir geminin üzerinde T’ye bas: filon ona ateş eder', 'target.keys': 'Fare yön verir · W basılı: yelken · S geri · tıkla: ateş · T: hedef · Esc: ayrıl' },
});
