import { Memory } from '@mastra/memory';
import { PgVector, PostgresStore } from '@mastra/pg';

export function makeMemory(connectionString: string) {
  return new Memory({
    storage: new PostgresStore({ id: 'tickets-store', connectionString }),
    vector: new PgVector({ id: 'tickets-vector', connectionString }),
    embedder: 'openai/text-embedding-3-small',
    embeddingDimension: 1536,
    options: {
      lastMessages: 2,
      semanticRecall: { scope: 'thread', topK: 1, messageRange: 0 },
    },
  });
}
