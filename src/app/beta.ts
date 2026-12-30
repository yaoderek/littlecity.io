// The Empire beta: the build served at littlecity.io/empire/ (tools/build-empire-beta.mjs sets VITE_EMPIRE_BETA=1), beside the
// live game and never in it. There the page is always the player's own empire, "Free build" goes back to the live game at /,
// My towns is not offered (the page never sees the live towns: tools/empire-beta/head.js), and there is a feedback form.
// Any other build: false, and none of it is in the bundle. Owner: Interface.
export const EMPIRE_BETA: boolean = import.meta.env.VITE_EMPIRE_BETA === '1';
/** The live game, which the beta goes back to. */
export const LIVE_GAME = '/';
