const likelyNamedPatient = /\b(?:(?:M(?:me|lle|r)|Madame|Monsieur|Patient(?:e)?)\s+)?[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'-]{2,}\s+[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'-]{2,}\b/u;

/** A gentle client-side hint only; it does not block or alter the text. */
export function mayContainFullName(value: string): boolean {
  return likelyNamedPatient.test(value);
}
