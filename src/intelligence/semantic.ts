export interface SemanticCandidate<T> {
  item: T;
  vector: number[];
}

export interface RankedSemanticMatch<T> {
  item: T;
  cosineScore: number;
  similarityPercent: number;
}

/**
 * Computes cosine similarity in [-1, 1] between two numeric embedding vectors.
 * Returns 0 for empty, mismatched, or zero-norm vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Ranks candidate items by cosine similarity against a query embedding vector.
 */
export function rankSemanticCandidates<T>(
  queryVector: number[],
  candidates: Array<SemanticCandidate<T>>,
  topK = 8
): Array<RankedSemanticMatch<T>> {
  return candidates
    .map((candidate) => {
      const score = cosineSimilarity(queryVector, candidate.vector);
      const clamped = Math.max(0, Math.min(1, score));
      return {
        item: candidate.item,
        cosineScore: Number(score.toFixed(4)),
        similarityPercent: Math.round(clamped * 100),
      };
    })
    .sort((a, b) => b.cosineScore - a.cosineScore)
    .slice(0, topK);
}
