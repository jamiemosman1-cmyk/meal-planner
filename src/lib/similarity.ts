import type { IngredientWithAliases } from '@/src/types/ingredients';

export function normalise(input: string): string {
  let value = input.toLowerCase().trim().replace(/\s+/g, ' ');

  if (value.length > 3 && value.endsWith('s') && !value.endsWith('ss')) {
    value = value.slice(0, -1);
  }

  return value;
}

function trigrams(value: string): Set<string> {
  const padded = `  ${value} `;
  const grams = new Set<string>();

  for (let i = 0; i < padded.length - 2; i++) {
    grams.add(padded.slice(i, i + 3));
  }

  return grams;
}

export function diceSimilarity(a: string, b: string): number {
  const first = normalise(a);
  const second = normalise(b);

  if (!first || !second) return 0;
  if (first === second) return 1;

  const minLength = Math.min(first.length, second.length);

  if (minLength >= 4 && (first.includes(second) || second.includes(first))) {
    return 1;
  }

  const firstTrigrams = trigrams(first);
  const secondTrigrams = trigrams(second);

  if (firstTrigrams.size === 0 || secondTrigrams.size === 0) return 0;

  let overlap = 0;

  for (const trigram of firstTrigrams) {
    if (secondTrigrams.has(trigram)) overlap++;
  }

  return (2 * overlap) / (firstTrigrams.size + secondTrigrams.size);
}

export interface SimilarMatch {
  ingredient: IngredientWithAliases;
  score: number;
  matchedOn: string;
}

export function findSimilarIngredients(
  candidate: string,
  ingredients: IngredientWithAliases[],
  threshold = 0.5
): SimilarMatch[] {
  const matches: SimilarMatch[] = [];

  for (const ingredient of ingredients) {
    let bestScore = 0;
    let bestMatchedText = ingredient.name;

    for (const candidateText of [ingredient.name, ...ingredient.aliases]) {
      const score = diceSimilarity(candidate, candidateText);

      if (score > bestScore) {
        bestScore = score;
        bestMatchedText = candidateText;
      }
    }

    if (bestScore >= threshold) {
      matches.push({
        ingredient,
        score: bestScore,
        matchedOn: bestMatchedText,
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}