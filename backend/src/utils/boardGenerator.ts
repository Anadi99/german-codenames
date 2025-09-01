import { VocabWord, Card, CardType } from '../types';

/**
 * Generates a 5x5 board for the Codenames game
 * Distribution: 9 red cards, 8 blue cards, 7 neutral cards, 1 assassin card
 */
export function generateBoard(vocabData: VocabWord[]): Card[] {
  if (vocabData.length < 25) {
    throw new Error('Not enough vocabulary words to generate a board');
  }

  // Randomly select 25 words
  const shuffledVocab = [...vocabData].sort(() => Math.random() - 0.5);
  const selectedWords = shuffledVocab.slice(0, 25);

  // Define card types distribution
  const cardTypes: CardType[] = [
    // 9 red cards
    ...Array(9).fill('red'),
    // 8 blue cards  
    ...Array(8).fill('blue'),
    // 7 neutral cards
    ...Array(7).fill('neutral'),
    // 1 assassin card
    'assassin'
  ];

  // Shuffle card types
  const shuffledTypes = cardTypes.sort(() => Math.random() - 0.5);

  // Create cards
  const cards: Card[] = selectedWords.map((word, index) => ({
    id: `card-${index}`,
    word,
    type: shuffledTypes[index]!,
    revealed: false,
    position: index
  }));

  return cards;
}

/**
 * Filters vocabulary by level for difficulty adjustment
 */
export function filterVocabByLevel(
  vocabData: VocabWord[], 
  levels: ('A1' | 'A2' | 'B1')[]
): VocabWord[] {
  return vocabData.filter(word => levels.includes(word.level));
}

/**
 * Gets vocabulary statistics for a set of words
 */
export function getVocabStats(words: VocabWord[]) {
  const stats = {
    total: words.length,
    byLevel: { A1: 0, A2: 0, B1: 0 },
    byCategory: {} as Record<string, number>
  };

  words.forEach(word => {
    stats.byLevel[word.level]++;
    stats.byCategory[word.category] = (stats.byCategory[word.category] || 0) + 1;
  });

  return stats;
}

/**
 * Validates that a board has the correct distribution
 */
export function validateBoard(cards: Card[]): boolean {
  if (cards.length !== 25) return false;

  const typeCounts = {
    red: 0,
    blue: 0,
    neutral: 0,
    assassin: 0
  };

  cards.forEach(card => {
    typeCounts[card.type]++;
  });

  return (
    typeCounts.red === 9 &&
    typeCounts.blue === 8 &&
    typeCounts.neutral === 7 &&
    typeCounts.assassin === 1
  );
}

/**
 * Creates a board with custom difficulty levels
 */
export function generateBoardByLevel(
  vocabData: VocabWord[],
  levels: ('A1' | 'A2' | 'B1')[] = ['A1', 'A2', 'B1']
): Card[] {
  const filteredVocab = filterVocabByLevel(vocabData, levels);
  return generateBoard(filteredVocab);
}
