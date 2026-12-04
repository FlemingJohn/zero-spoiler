export function textContainsName(text: string, name: string): boolean {
  const cleanText = normalizeForMatching(text);
  const cleanName = normalizeForMatching(name);
  if (cleanName.length === 0) {
    return false;
  }

  if (usesNonLatinScript(cleanName)) {
    return cleanText.includes(cleanName);
  }

  let searchFrom = 0;
  while (true) {
    const foundAt = cleanText.indexOf(cleanName, searchFrom);
    if (foundAt === -1) {
      return false;
    }
    const characterBefore = cleanText.charAt(foundAt - 1);
    const characterAfter = cleanText.charAt(foundAt + cleanName.length);
    if (!isWordCharacter(characterBefore) && !isWordCharacter(characterAfter)) {
      return true;
    }
    searchFrom = foundAt + 1;
  }
}

export function normalizeForMatching(text: string): string {
  const lowerText = text.toLowerCase();
  const withoutPunctuation = lowerText.replace(/[\p{P}\p{S}]/gu, (character) => {
    if (character === '#') {
      return '#';
    }
    return ' ';
  });
  return withoutPunctuation.replace(/\s+/g, ' ').trim();
}

export function usesNonLatinScript(text: string): boolean {
  for (const character of text) {
    if (character.charCodeAt(0) > 0x024f) {
      return true;
    }
  }
  return false;
}

function isWordCharacter(character: string): boolean {
  if (character === '') {
    return false;
  }
  if (character === '#') {
    return true;
  }
  const isLetter = character.toLowerCase() !== character.toUpperCase();
  const isDigit = character >= '0' && character <= '9';
  return isLetter || isDigit;
}
