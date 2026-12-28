/** For the scenes (Home 31): presses a button beside the helm's chart once it is there (the glide down to her over). */
export function pressAtHelm(ui: string): void {
  let left = 2400;
  const look = (): void => {
    const b = document.querySelector<HTMLButtonElement>(`[data-ui="${ui}"]`);
    if (b && !b.closest('[hidden]')) b.click();
    else if (left-- > 0) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
