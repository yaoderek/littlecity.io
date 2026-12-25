// A race's time as it is written (Sea 44). Owner: Sea.
export const clock = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** With its tenth: a best, a medal's. */
export const clockTenth = (t: number): string => {
  const n = Math.round(t * 10);
  return `${Math.floor(n / 600)}:${String(Math.floor(n / 10) % 60).padStart(2, '0')}.${n % 10}`;
};
