// The Missions' goal line's hints (./next-light.ts), in all nine languages: how a light is lit once nothing holds it, at the
// helm and ashore. The line itself and a light's name are the lights' (../../../life/lights/lighthouses/chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('next-light', {
  en: {
    'next-light.sail': 'Follow its mark on the chart, press E.',
    'next-light.how': 'Take the helm, sail to {name} and press E to light it.',
  },
  zh: {
    'next-light.sail': '跟着海图上的标记走，按 E。',
    'next-light.how': '去掌舵，驶到{name}，按 E 把它点亮。',
  },
  es: {
    'next-light.sail': 'Sigue su marca en la carta y pulsa E.',
    'next-light.how': 'Toma el timón, navega hasta {name} y pulsa E para reencenderlo.',
  },
  fr: {
    'next-light.sail': 'Suis sa marque sur la carte, puis E.',
    'next-light.how': 'Prends la barre, navigue jusqu’à {name} et appuie sur E pour le rallumer.',
  },
  pt: {
    'next-light.sail': 'Siga a marca dele na carta e prima E.',
    'next-light.how': 'Pegue o leme, navegue até {name} e prima E para o reacender.',
  },
  ja: {
    'next-light.sail': '海図の印をたどり、E を押す。',
    'next-light.how': '舵をとって{name}まで行き、E を押して灯そう。',
  },
  ko: {
    'next-light.sail': '해도의 표시를 따라가 E를 누르세요.',
    'next-light.how': '키를 잡고 {name}까지 가서 E를 눌러 다시 밝히세요.',
  },
  de: {
    'next-light.sail': 'Folge der Marke auf der Karte, dann E.',
    'next-light.how': 'Übernimm das Steuer, segle zu {name} und drück E, um ihn wieder zu entzünden.',
  },
  tr: {
    'next-light.sail': 'Haritadaki işaretini izle, E’ye bas.',
    'next-light.how': 'Dümene geç, {name} yanına yelken aç ve yeniden yakmak için E’ye bas.',
  },
});
