// How a town's step is done (Neighbours 09, ./town-step.ts): the guide's note when its line in the Missions is tapped
// ashore, and the hint under it in the helm's Missions. In all nine languages. (A town's name is a proper name, never
// translated; a light's name is the chain's.)
import { defineLines } from '@/i18n/content';

export default defineLines('town-step', {
  en: {
    'town-step.hail': 'Take the helm, sail to {town}’s pier and press E to talk.',
    'town-step.join': 'Sail to {town}’s pier with {gold} gold and press E.',
    'town-step.helm-pier': 'Sail to the pier and press E.',
    'town-step.sorry': 'Sail to {town}’s pier with {gold} gold and press E. They’ll forgive you.',
  },
  zh: {
    'town-step.hail': '去掌舵，驶到{town}的码头，按 E 聊聊。',
    'town-step.join': '带着 {gold} 金币驶到{town}的码头，按 E。',
    'town-step.helm-pier': '驶到码头，按 E。',
    'town-step.sorry': '带着 {gold} 金币驶到{town}的码头，按 E。他们会原谅你的。',
  },
  es: {
    'town-step.hail': 'Toma el timón, navega hasta el muelle de {town} y pulsa E para hablar.',
    'town-step.join': 'Navega hasta el muelle de {town} con {gold} de oro y pulsa E.',
    'town-step.helm-pier': 'Navega hasta el muelle y pulsa E.',
    'town-step.sorry': 'Navega hasta el muelle de {town} con {gold} de oro y pulsa E. Te perdonarán.',
  },
  fr: {
    'town-step.hail': 'Prends la barre, va jusqu’au quai de {town} et appuie sur E pour parler.',
    'town-step.join': 'Va jusqu’au quai de {town} avec {gold} or et appuie sur E.',
    'town-step.helm-pier': 'Va jusqu’au quai et appuie sur E.',
    'town-step.sorry': 'Va jusqu’au quai de {town} avec {gold} or et appuie sur E. On te pardonnera.',
  },
  pt: {
    'town-step.hail': 'Pegue o leme, navegue até o cais de {town} e prima E para conversar.',
    'town-step.join': 'Navegue até o cais de {town} com {gold} de ouro e prima E.',
    'town-step.helm-pier': 'Navegue até o cais e prima E.',
    'town-step.sorry': 'Navegue até o cais de {town} com {gold} de ouro e prima E. Eles vão perdoar.',
  },
  ja: {
    'town-step.hail': '舵を取り、{town}の桟橋まで行って E で話そう。',
    'town-step.join': '{gold}ゴールドを持って{town}の桟橋まで行き、E を押そう。',
    'town-step.helm-pier': '桟橋まで行って E を押そう。',
    'town-step.sorry': '{gold}ゴールドを持って{town}の桟橋まで行き、E を押そう。許してくれるよ。',
  },
  ko: {
    'town-step.hail': '키를 잡고 {town}의 부두로 가서 E를 눌러 이야기하세요.',
    'town-step.join': '{gold} 골드를 들고 {town}의 부두로 가서 E를 누르세요.',
    'town-step.helm-pier': '부두로 가서 E를 누르세요.',
    'town-step.sorry': '{gold} 골드를 들고 {town}의 부두로 가서 E를 누르세요. 용서해 줄 거예요.',
  },
  de: {
    'town-step.hail': 'Nimm das Steuer, segle zum Steg von {town} und drück E zum Reden.',
    'town-step.join': 'Segle mit {gold} Gold zum Steg von {town} und drück E.',
    'town-step.helm-pier': 'Segle zum Steg und drück E.',
    'town-step.sorry': 'Segle mit {gold} Gold zum Steg von {town} und drück E. Sie verzeihen dir.',
  },
  tr: {
    'town-step.hail': 'Dümene geç, {town} iskelesine git ve konuşmak için E’ye bas.',
    'town-step.join': '{gold} altınla {town} iskelesine git ve E’ye bas.',
    'town-step.helm-pier': 'İskeleye git ve E’ye bas.',
    'town-step.sorry': '{gold} altınla {town} iskelesine git ve E’ye bas. Seni affederler.',
  },
});
