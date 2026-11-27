export const BONUS_PERCENT = 0.05;
export const BONUS_SPEND_LIMIT = 0.3;

export function calcMaxBonus(priceKopecks: number): number {
  if (priceKopecks <= 0) return 0;
  return Math.floor((priceKopecks * BONUS_SPEND_LIMIT) / 100);
}

export function calcEarned(priceKopecks: number, bonusUsed: number): number {
  const paidKopecks = Math.max(0, priceKopecks - bonusUsed * 100);
  return Math.floor((paidKopecks / 100) * BONUS_PERCENT);
}
