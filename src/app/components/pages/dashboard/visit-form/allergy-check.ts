// Allergy matching for the visit form warning. Pure and dependency-free:
// it only compares text, so it can be checked by reading it, with no server
// or form involved. It never changes, fills in, or infers any clinical
// field; the doctor always decides what to do about a match.

/** Lowercase, trim, and collapse runs of whitespace, so spelling of spaces cannot hide a match. */
function normalize(value: string): string {
  return value.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Medicine names whose name matches a recorded allergy text, by
 * case-insensitive substring match in either direction: the medicine name
 * contains the allergy term, or the allergy term contains the medicine
 * name. Either direction is needed because a recorded allergy may name an
 * ingredient while the prescription names a product containing it (or the
 * other way round), and a prescription name may carry a dose suffix.
 * Empty strings and terms shorter than 3 characters are ignored, so a
 * stray letter cannot match everything. Matched names are deduped
 * (case-insensitively, keeping the first spelling) and returned as typed,
 * trimmed. Null/undefined inputs and non-string entries are treated as
 * no medicines / no allergy texts.
 */
export function findAllergyMatches(
  medicines: readonly (string | null | undefined)[] | null | undefined,
  allergyTexts: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  const terms: string[] = [];
  for (const text of allergyTexts ?? []) {
    if (typeof text !== 'string') {
      continue;
    }
    const term = normalize(text);
    if (term.length >= 3) {
      terms.push(term);
    }
  }
  if (!terms.length) {
    return [];
  }

  const matched: string[] = [];
  const seen = new Set<string>();
  for (const medicine of medicines ?? []) {
    if (typeof medicine !== 'string') {
      continue;
    }
    const name = normalize(medicine);
    if (name.length < 3) {
      continue;
    }
    const isMatch = terms.some((term) => name.includes(term) || term.includes(name));
    if (isMatch && !seen.has(name)) {
      seen.add(name);
      matched.push(medicine.trim());
    }
  }
  return matched;
}
