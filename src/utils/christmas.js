/** Christmas theme is shown automatically every December (month index 11). */
export const isChristmas = (date = new Date()) => date.getMonth() === 11;
