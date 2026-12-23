function searchable(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
}

export function matchesLearningQuery(query: string, fields: string[]) {
  const tokens = query.normalize("NFKC").trim().split(/\s+/).map(searchable).filter(Boolean);
  const text = fields.map(searchable);
  return tokens.every((token) => text.some((field) => field.includes(token)));
}
