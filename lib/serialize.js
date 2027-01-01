export function serializeQuestion(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    code: doc.code || "",
    gameSlug: doc.gameSlug,
    stage: Number(doc.stage),
    topic: doc.topic,
    prompt: doc.prompt,
    options: doc.options,
    correctIndex: Number(doc.correctIndex),
    explanation: doc.explanation,
    difficulty: doc.difficulty || "medium",
    isSeed: Boolean(doc.isSeed),
    isActive: doc.isActive !== false,
    order: Number(doc.order) || 0,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}
