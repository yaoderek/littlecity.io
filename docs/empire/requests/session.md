# Requests from Session

## To the interface owner

- **`InterfaceHost.empire` and `InterfaceHost.session` are getters** (main.ts `withEmpire`): they
  turn `undefined` when the player leaves Empire for Free build in the same page (My towns, a town
  file, a new island, a Global Village visit). Read them where they are used, not once at start.
  Until your branch declares the two fields, main.ts passes them through `Object.defineProperties`.
- **In Empire the welcome card grows a starter town** ("A marble city is growing") over the home
  region on a first visit. It must not: in Empire the first act is planting the Flag (design 6.4).
  Same for the tutorial hand and "Empty island instead".
- **Time, season and weather controls in Empire** (design 9.4): from the calendar unit on, main.ts
  passes no `seasons` in Empire, and `time` as `{ holding: 'run', hold() {} }` with no `phase`,
  `glide` or `scrub`. Please leave the time-of-day button off the bar when `host.empire` is there
  (it would do nothing).
