// Vocabulary of Empire's working yards (Stage 4, chapter 5 "The town works"; pieces owner): the sawpit and
// the quarry, recognised only in Empire (src/rules/roles/R-K01.quarry.rule.ts, R-K02.sawpit.rule.ts). Types only: see src/core/vocab.ts, "HOW TO EXTEND IT".

import '@/core/vocab';

declare module '@/core/vocab' {
  interface RoleVocab {
    // R-K01: a small house with a yard of path at the foot of a rock face: it cuts stone.
    'quarry': 'house' | 'quarry';
    // R-K02: a small house with a yard of path at the edge of the woods: it saws timber.
    'sawpit': 'house' | 'sawpit';
    // R-K05 (Home 18): a small house with a yard of path and a tower beside the yard: it bakes bricks, and its kiln.
    // R-K06 (Home 19): or the Brickworks laid whole, a piece of its own; and the Factory.
    'brickworks': 'house' | 'brickworks';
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
    'brick-kiln': 'tower';
    // R-K03: every Monument (the Empire's special piece) is a monument.
    'monument': 'monument';
  }
  interface SocketVocab {
    // R-K01, R-K02: the yard's first cell, `dir` along the yard toward its second cell (the shed's, the
    // rail's length). The yard's work is drawn from here (K10 the props, src/life/lights/pieces the people).
    'work-yard': true;
    // R-K01: the yard cell under the rock face, `dir` toward the rock.
    'quarry-face': true;
    // R-K05: the yard cell beside the kiln, `dir` toward it.
    'kiln-mouth': true;
  }
  interface PropVocab {
    // K10: the yards' fixed things. Frames: on the yard's first cell (the saw shed, the stone cart), or on the
    // face cell (the cut face), +Z as the socket's dir.
    'work-yard': true;
    'work-yard/saw-shed': true; //    an open timber shed two squares long over the saw-pit, a log on trestles
    'work-yard/cut-face': true; //    the rock cut back in squared steps, chips at its foot, shear-legs over it
    'work-yard/stone-cart': true; //  a short wooden rail with a stone sledge on it, chips and dust
    'work-yard/brick-yard': true; //  a kiln's fire mouth, the moulding bench, bricks drying in rows; +Z toward the kiln
    'work-yard.rise': number; //       cut-face: how many levels the rock stands over the yard (2–4)
  }
}
