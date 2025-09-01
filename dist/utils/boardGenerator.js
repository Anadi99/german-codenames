"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateBoard = generateBoard;
exports.filterVocabByLevel = filterVocabByLevel;
exports.getVocabStats = getVocabStats;
exports.validateBoard = validateBoard;
exports.generateBoardByLevel = generateBoardByLevel;
function generateBoard(vocabData) {
    if (vocabData.length < 25) {
        throw new Error('Not enough vocabulary words to generate a board');
    }
    const shuffledVocab = [...vocabData].sort(() => Math.random() - 0.5);
    const selectedWords = shuffledVocab.slice(0, 25);
    const cardTypes = [
        ...Array(9).fill('red'),
        ...Array(8).fill('blue'),
        ...Array(7).fill('neutral'),
        'assassin'
    ];
    const shuffledTypes = cardTypes.sort(() => Math.random() - 0.5);
    const cards = selectedWords.map((word, index) => ({
        id: `card-${index}`,
        word,
        type: shuffledTypes[index],
        revealed: false,
        position: index
    }));
    return cards;
}
function filterVocabByLevel(vocabData, levels) {
    return vocabData.filter(word => levels.includes(word.level));
}
function getVocabStats(words) {
    const stats = {
        total: words.length,
        byLevel: { A1: 0, A2: 0, B1: 0 },
        byCategory: {}
    };
    words.forEach(word => {
        stats.byLevel[word.level]++;
        stats.byCategory[word.category] = (stats.byCategory[word.category] || 0) + 1;
    });
    return stats;
}
function validateBoard(cards) {
    if (cards.length !== 25)
        return false;
    const typeCounts = {
        red: 0,
        blue: 0,
        neutral: 0,
        assassin: 0
    };
    cards.forEach(card => {
        typeCounts[card.type]++;
    });
    return (typeCounts.red === 9 &&
        typeCounts.blue === 8 &&
        typeCounts.neutral === 7 &&
        typeCounts.assassin === 1);
}
function generateBoardByLevel(vocabData, levels = ['A1', 'A2', 'B1']) {
    const filteredVocab = filterVocabByLevel(vocabData, levels);
    return generateBoard(filteredVocab);
}
//# sourceMappingURL=boardGenerator.js.map