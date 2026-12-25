/** "1 page", "2 pages". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
