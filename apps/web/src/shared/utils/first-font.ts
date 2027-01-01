const WAIT_AT_MOST = 1000;

export const firstFont = () =>
  Promise.race([
    document.fonts.load('1em "Cabin Variable"', "Rides").catch(() => []),
    new Promise((resolve) => setTimeout(resolve, WAIT_AT_MOST)),
  ]);
