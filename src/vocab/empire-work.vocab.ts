// Vocabulary of Empire's works, harbour and earners, laid whole (src/rules/roles/R-K06.whole-works.rule.ts), and its Monument. Types only: see src/core/vocab.ts, "HOW TO EXTEND IT".

import '@/core/vocab';

declare module '@/core/vocab' {
  interface RoleVocab {
    // R-K06 (Home 19): the block works, each laid whole.
    'quarry': 'quarry';
    'sawpit': 'sawpit';
    'brickworks': 'brickworks';
    'factory': 'factory';
    // R-K06 (Home 30): what her harbour is given, laid whole.
    'marketpost': 'marketpost';
    'greatmarket': 'greatmarket';
    'drydock': 'drydock';
    'seafort': 'seafort';
    // R-K06 (Home 38): the five that earn, laid whole.
    'fishmarket': 'fishmarket';
    'countinghouse': 'countinghouse';
    'glassworks': 'glassworks';
    'exchange': 'exchange';
    'mint': 'mint';
    'rocketworks': 'rocketworks';
    'charthouse': 'charthouse';
    // R-K03: every Monument (the Empire's special piece) is a monument.
    'monument': 'monument';
  }
}
