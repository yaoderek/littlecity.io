// How a town's step is done (Neighbours 09, ./town-step.ts): the guide's note when its line in the Missions is tapped
// ashore, and the hint under it in the helm's Missions. In all nine languages. (A town's name is a proper name, never
// translated; a light's name is the chain's.)
import { defineLines } from '@/i18n/content';

export default defineLines('town-step', {
  en: {
    'town-step.hail': 'Take the helm, sail to {town}’s pier and press E to hail her.',
    'town-step.join': 'Sail to {town}’s pier with {gold} gold and press E to ask her to join.',
    'town-step.helm-pier': 'Sail to her pier and press E.',
  },
  zh: {
    'town-step.hail': '去掌舵，驶到{town}的码头，按 E 招呼她。',
    'town-step.join': '带着 {gold} 金币驶到{town}的码头，按 E 请她加入。',
    'town-step.helm-pier': '驶到她的码头，按 E。',
  },
  es: {
    'town-step.hail': 'Toma el timón, navega hasta el muelle de {town} y pulsa E para saludarla.',
    'town-step.join': 'Navega hasta el muelle de {town} con {gold} de oro y pulsa E para pedirle que se una.',
    'town-step.helm-pier': 'Navega hasta su muelle y pulsa E.',
  },
  fr: {
    'town-step.hail': 'Prends la barre, navigue jusqu’au quai de {town} et appuie sur E pour la héler.',
    'town-step.join': 'Navigue jusqu’au quai de {town} avec {gold} or et appuie sur E pour l’inviter à se joindre.',
    'town-step.helm-pier': 'Navigue jusqu’à son quai et appuie sur E.',
  },
  pt: {
    'town-step.hail': 'Pegue o leme, navegue até o cais de {town} e prima E para saudá-la.',
    'town-step.join': 'Navegue até o cais de {town} com {gold} de ouro e prima E para lhe pedir que se junte.',
    'town-step.helm-pier': 'Navegue até o cais dela e prima E.',
  },
  ja: {
    'town-step.hail': '舵を取り、{town}の桟橋まで行って E で呼びかけよう。',
    'town-step.join': '{gold}ゴールドを持って{town}の桟橋まで行き、E で仲間入りを頼もう。',
    'town-step.helm-pier': '桟橋まで行って E を押そう。',
  },
  ko: {
    'town-step.hail': '키를 잡고 {town}의 부두로 가서 E를 눌러 인사하세요.',
    'town-step.join': '{gold} 골드를 들고 {town}의 부두로 가서 E를 눌러 합류를 청하세요.',
    'town-step.helm-pier': '부두로 가서 E를 누르세요.',
  },
  de: {
    'town-step.hail': 'Nimm das Steuer, segle zum Steg von {town} und drück E, um sie anzurufen.',
    'town-step.join': 'Segle mit {gold} Gold zum Steg von {town} und drück E, um sie um Beitritt zu bitten.',
    'town-step.helm-pier': 'Segle zu ihrem Steg und drück E.',
  },
  tr: {
    'town-step.hail': 'Dümene geç, {town} iskelesine git ve seslenmek için E’ye bas.',
    'town-step.join': '{gold} altınla {town} iskelesine git ve katılmaya çağırmak için E’ye bas.',
    'town-step.helm-pier': 'İskelesine git ve E’ye bas.',
  },
});
