/**
 * 文档管理控制器
 * 处理文档的CRUD、状态管理
 * @author 哈雷酱 (￣▽￣)／
 */

import { Request, Response } from 'express'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'
import documentRegistry from '../services/documentRegistry.js'
import indexManager from '../services/unifiedIndexManager.js'
import UnifiedIndexManager from '../services/unifiedIndexManager.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 文档根目录
const UPLOAD_DIR = path.resolve(__dirname, '../../../../相关文档')

// 初始化上传目录
fs.mkdir(UPLOAD_DIR, { recursive: true })

/**
 * 获取所有文档列表
 */
export async function getDocuments(req: Request, res: Response) {
  try {
    await documentRegistry.initialize()
    const documents = await documentRegistry.getAllDocuments()
    const stats = await documentRegistry.getStatistics()

    res.json({
      success: true,
      data: {
        documents,
        total: documents.length,
        statistics: stats
      }
    })
  } catch (error: any) {
    console.error('获取文档列表失败:', error)
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 获取单个文档详情
 */
export async function getDocument(req: Request, res: Response) {
  try {
    const { documentId } = req.params
    const document = await documentRegistry.getDocument(documentId)

    if (!document) {
      return res.status(404).json({ success: false, error: '文档不存在' })
    }

    res.json({ success: true, data: document })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 上传并注册文档
 */
export async function uploadDocument(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '请上传文件' })
    }

    const { name, description, tags } = req.body

    // 使用UUID文件名
    const ext = path.extname(req.file.originalname)
    const uniqueName = `${uuidv4()}${ext}`

    // 注册文档
    const document = await documentRegistry.registerDocument({
      name: name || path.basename(req.file.originalname, ext),
      displayName: name,
      description: description || '',
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map((t: string) => t.trim())) : [],
      sourceFiles: [{
        fileName: uniqueName,
        originalName: req.file.originalname,
        fileType: ext,
        fileSize: req.file.size,
        uploadedAt: new Date().toISOString()
      }]
    })

    // 将上传的文件移动到文档目录
    const sourceDir = path.join(UPLOAD_DIR, document.directory, 'source')
    const destPath = path.join(sourceDir, uniqueName)

    try {
      await fs.mkdir(sourceDir, { recursive: true })
      await fs.rename(req.file.path, destPath)
      console.log(`✓ 文件已移动到: ${destPath}`)
    } catch (error: any) {
      console.warn(`⚠ 移动文件失败: ${error.message}，文件保留在原位置`)
      // 仍然移动到上传目录的根目录
      const rootDest = path.join(UPLOAD_DIR, uniqueName)
      try {
        await fs.rename(req.file.path, rootDest)
      } catch {}
    }

    res.json({
      success: true,
      data: document,
      message: '文档上传成功，请开始处理'
    })
  } catch (error: any) {
    if (req.file?.path) {
      try { await fs.unlink(req.file.path) } catch {}
    }
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 删除文档（删除整个相关文件夹）
 */
export async function deleteDocument(req: Request, res: Response) {
  try {
    const { documentId } = req.params
    const document = await documentRegistry.getDocument(documentId)

    if (!document) {
      return res.status(404).json({ success: false, error: '文档不存在' })
    }

    console.log(`\n========== 删除文档: ${document.displayName} ==========`)

    // 1. 删除文档目录（doc_doc_xxx 格式）
    if (document.directory) {
      const docDir = path.join(UPLOAD_DIR, document.directory)
      try {
        await fs.rm(docDir, { recursive: true, force: true })
        console.log(`✓ 已删除文档目录: ${docDir}`)
      } catch {}
    }

    // 2. 删除源文件（直接放在 UPLOAD_DIR 中的文件）
    if (document.sourceFiles?.[0]?.fileName) {
      const fileName = document.sourceFiles[0].fileName
      const filePath = path.join(UPLOAD_DIR, fileName)
      try {
        await fs.unlink(filePath)
        console.log(`✓ 已删除源文件: ${filePath}`)
      } catch {}
    }

    // 3. 删除文档提取目录（可能在上级目录的文档提取文件夹中）
    const extractDir = path.join(UPLOAD_DIR, '..', '文档提取', document.directory || document.name)
    try {
      await fs.rm(extractDir, { recursive: true, force: true })
      console.log(`✓ 已删除提取目录: ${extractDir}`)
    } catch {}

    // 4. 删除文档库中的相关目录
    const docLibDir = path.join(UPLOAD_DIR, '..', '文档库', document.directory || document.name)
    try {
      await fs.rm(docLibDir, { recursive: true, force: true })
      console.log(`✓ 已删除文档库目录: ${docLibDir}`)
    } catch {}

    // 5. 从统一索引中删除（供主系统使用）
    console.log('\n--- 步骤5: 从统一索引删除 ---')
    try {
      await UnifiedIndexManager.removeDocument(documentId)
      console.log(`✓ 已从统一索引删除: ${documentId}`)
    } catch (error: any) {
      console.log(`  ⚠️ 统一索引删除失败: ${error.message}，继续...`)
    }

    // 从注册表删除
    await documentRegistry.deleteDocument(documentId)

    console.log(`✓ 文档已从注册表删除: ${documentId}`)
    console.log(`========== 删除完成 ==========\n`)

    res.json({ success: true, message: '文档及相关文件已全部删除' })
  } catch (error: any) {
    console.error('删除文档失败:', error)
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 获取文档处理状态
 */
export async function getDocumentStatus(req: Request, res: Response) {
  try {
    const { documentId } = req.params
    const document = await documentRegistry.getDocument(documentId)

    if (!document) {
      return res.status(404).json({ success: false, error: '文档不存在' })
    }

    // 检查实际处理状态
    const actualStatus = await documentRegistry.checkProcessedStatus(document.name, document.directory)

    res.json({
      success: true,
      data: {
        documentId,
        name: document.name,
        displayName: document.displayName,
        status: actualStatus.status,
        statistics: actualStatus.statistics,
        indexedAt: actualStatus.indexedAt,
        updatedAt: document.updatedAt
      }
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 开始处理文档（完整流程：提取→分块→向量化→索引）
 */
export async function startProcessing(req: Request, res: Response) {
  try {
    const { documentId } = req.params

    const document = await documentRegistry.getDocument(documentId)
    if (!document) {
      return res.status(404).json({ success: false, error: '文档不存在' })
    }

    // 如果已经在处理中或已索引，直接返回
    if (document.status === 'processing') {
      return res.json({
        success: true,
        data: {
          documentId,
          status: 'processing',
          message: '文档正在处理中，请稍后刷新查看状态'
        }
      })
    }

    if (document.status === 'indexed') {
      return res.json({
        success: true,
        data: {
          documentId,
          status: 'indexed',
          message: '文档已处理完成'
        }
      })
    }

    // 异步处理文档（不阻塞响应）
    processDocumentAsync(documentId).catch(error => {
      console.error(`异步处理文档失败 [${documentId}]:`, error)
    })

    // 立即返回，让客户端知道处理已开始
    res.json({
      success: true,
      data: {
        documentId,
        status: 'processing',
        message: '文档处理已启动（提取→分块→向量化→索引），请稍后刷新查看状态'
      }
    })
  } catch (error: any) {
    console.error('启动处理失败:', error)
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 异步处理文档（在后台执行完整流程）
 */
async function processDocumentAsync(documentId: string): Promise<void> {
  console.log(`[处理服务] 开始异步处理文档: ${documentId}`)

  try {
    // 使用文档处理管道
    const { DocumentPipeline } = await import('../services/documentPipeline.js')
    const pipeline = new DocumentPipeline()
    await pipeline.initialize()

    const result = await pipeline.processDocument(documentId)

    console.log(`[处理服务] ✓ 文档处理完成: ${documentId}`)
    console.log(`  - 总页数: ${result.statistics.totalPages}`)
    console.log(`  - 总chunks: ${result.statistics.totalChunks}`)
    console.log(`  - 已索引: ${result.statistics.indexedChunks}`)
  } catch (error: any) {
    console.error(`[处理服务] ✗ 文档处理失败: ${documentId}`)
    console.error(`  错误: ${error.message}`)
    throw error
  }
}

/**
 * 获取统计信息
 */
export async function getStatistics(req: Request, res: Response) {
  try {
    const stats = await documentRegistry.getStatistics()
    res.json({ success: true, data: stats })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 获取统一索引状态
 */
export async function getIndexStatus(req: Request, res: Response) {
  try {
    const documents = await documentRegistry.getAllDocuments()
    const indexedDocs = documents.filter((d: any) => d.status === 'indexed')

    const totalChunks = indexedDocs.reduce((sum: number, d: any) => {
      return sum + (d.statistics?.totalChunks || 0)
    }, 0)

    res.json({
      success: true,
      data: {
        totalDocuments: indexedDocs.length,
        totalChunks: totalChunks,
        documents: indexedDocs.map((d: any) => ({
          documentId: d.documentId,
          name: d.displayName || d.name,
          indexedAt: d.indexedAt || d.updatedAt
        }))
      }
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 获取文档分块内容
 */
export async function getDocumentChunks(req: Request, res: Response) {
  try {
    const { documentId } = req.params
    const document = await documentRegistry.getDocument(documentId)

    if (!document) {
      return res.status(404).json({ success: false, error: '文档不存在' })
    }

    // 优先从文档提取目录读取（兼容新旧格式）
    // 新格式: 相关文档/doc_doc_xxx/chunks/chunks.json
    // 旧格式: 文档提取/文档名/retrieval_index.json

    const docName = document.name || document.displayName || ''

    // 尝试多种路径
    // 使用目录名（优先）或文档名
    const docDir = document.directory || `doc_${documentId}`
    const possiblePaths = [
      // 文档提取目录 - 使用目录名
      path.join(UPLOAD_DIR, '..', '文档提取', docDir, 'document_chunks.json'),
      // 文档提取目录 - 使用目录名 (retrieval_index格式)
      path.join(UPLOAD_DIR, '..', '文档提取', docDir, 'retrieval_index.json'),
      // 新格式 - 相关文档下的chunks目录
      path.join(UPLOAD_DIR, document.directory || '', 'chunks', 'chunks.json'),
      // 旧格式 - 从相关文档下的 doc_doc_* 目录找
      ...(await findChunksInDocDirs(UPLOAD_DIR, docName)),
      // 文档提取目录 - 使用文档名称（兼容旧代码）
      path.join(UPLOAD_DIR, '..', '文档提取', docName, 'retrieval_index.json'),
      // 直接在文档提取目录
      path.join(UPLOAD_DIR, '..', '文档提取', docName + '.json'),
    ]

    for (const chunksPath of possiblePaths) {
      try {
        await fs.access(chunksPath)
        const content = await fs.readFile(chunksPath, 'utf-8')
        const data = JSON.parse(content)

        let chunks: any[] = []
        if (data.chunks) {
          // 新格式: chunks/chunks.json
          chunks = data.chunks
        } else if (data.metadata?.total_chunks && data.chunks) {
          // 旧格式: retrieval_index.json
          chunks = data.chunks
        }

        return res.json({
          success: true,
          data: {
            documentId,
            documentName: document.displayName || document.name,
            totalChunks: chunks.length,
            source: chunksPath.includes('retrieval_index') ? 'retrieval_index' : 'chunks',
            chunks: chunks.map((chunk: any, index: number) => ({
              chunkId: chunk.chunk_id || index + 1,
              text: chunk.text || chunk.full_context || '',
              preview: ((chunk.text || chunk.full_context || '').substring(0, 200) + '...').replace(/\n/g, ' '),
              metadata: {
                page: chunk.page_num || chunk.metadata?.page,
                charCount: chunk.char_count
              }
            }))
          }
        })
      } catch {}
    }

    // 没有找到chunks
    return res.json({
      success: true,
      data: {
        documentId,
        documentName: document.displayName || document.name,
        totalChunks: 0,
        chunks: [],
        message: '文档尚未处理或分块文件不存在'
      }
    })
  } catch (error: any) {
    console.error('获取chunks失败:', error)
    res.status(500).json({ success: false, error: error.message })
  }
}

/**
 * 在 doc_doc_* 目录中查找与文档名匹配的 chunks
 */
async function findChunksInDocDirs(baseDir: string, docName: string): Promise<string[]> {
  const results: string[] = []
  try {
    const entries = await fs.readdir(baseDir)
    for (const entry of entries) {
      if (entry.startsWith('doc_doc_')) {
        // 检查这个目录是否是匹配的文档
        const metaPath = path.join(baseDir, entry, 'meta.json')
        try {
          const metaContent = await fs.readFile(metaPath, 'utf-8')
          const meta = JSON.parse(metaContent)
          if (meta.name === docName || meta.displayName === docName) {
            results.push(path.join(baseDir, entry, 'chunks', 'chunks.json'))
          }
        } catch {}
      }
    }
  } catch {}
  return results
}
