const MASTER_META: Record<string, { grade: string; rating: number }> = {
  Ирина: { grade: "Топ-стилист", rating: 4.9 },
  Екатерина: { grade: "Топ-стилист", rating: 4.9 },
  Марина: { grade: "Стилист", rating: 4.8 },
  Елена: { grade: "Стилист", rating: 4.7 },
  Ольга: { grade: "Топ-мастер", rating: 4.9 },
  Наталья: { grade: "Мастер", rating: 4.8 },
  Виктория: { grade: "Мастер", rating: 4.7 },
  Дмитрий: { grade: "Топ-мастер", rating: 4.9 },
  Алексей: { grade: "Мастер", rating: 4.8 },
};

export function masterMeta(name: string): { grade: string; rating: number | null } {
  const meta = MASTER_META[name];
  return meta ? { grade: meta.grade, rating: meta.rating } : { grade: "Мастер", rating: null };
}
