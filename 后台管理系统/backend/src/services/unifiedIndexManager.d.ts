/**
 * Unified Index Manager - 类型声明
 */

export interface DocumentChunk {
  id: string
  documentId: string
  content: string
  embedding?: number[]
  metadata?: Record<string, any>
}

export interface IndexStats {
  totalDocuments: number
  totalChunks: number
  lastUpdated: Date
}

export declare class UnifiedIndexManager {
  initialize(): Promise<void>
  addDocument(documentId: string, chunks: any[], documentMeta: any, skipRegenerateEmbeddings?: boolean): Promise<void>
  removeDocument(documentId: string): Promise<void>
  search(query: string, limit?: number): Promise<any[]>
  searchWithThreshold(query: string, threshold?: number, limit?: number): Promise<any[]>
  getStats(): IndexStats
  rebuildIndex(): Promise<void>
  clearIndex(): Promise<void>
}

declare const unifiedIndexManager: UnifiedIndexManager

export default unifiedIndexManager


