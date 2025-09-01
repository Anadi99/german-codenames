import { VocabWord, Card } from '../types';
export declare function generateBoard(vocabData: VocabWord[]): Card[];
export declare function filterVocabByLevel(vocabData: VocabWord[], levels: ('A1' | 'A2' | 'B1')[]): VocabWord[];
export declare function getVocabStats(words: VocabWord[]): {
    total: number;
    byLevel: {
        A1: number;
        A2: number;
        B1: number;
    };
    byCategory: Record<string, number>;
};
export declare function validateBoard(cards: Card[]): boolean;
export declare function generateBoardByLevel(vocabData: VocabWord[], levels?: ('A1' | 'A2' | 'B1')[]): Card[];
//# sourceMappingURL=boardGenerator.d.ts.map