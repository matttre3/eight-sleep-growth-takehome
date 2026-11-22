import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname, join, basename } from 'node:path'
export async function diagnostic(directory, reason, count = 1, file) {
  try {
    await mkdir(directory, { recursive: true })
    await appendFile(join(directory, 'analytics-diagnostics.jsonl'), JSON.stringify({ ts: new Date().toISOString(), reason, count, ...(file ? { file } : {}) }) + '\n')
  } catch { console.warn('[analytics] diagnostic_write_failed') }
}
export async function readJsonLines(path) {
  let text
  try { text = await readFile(path, 'utf8') } catch (error) { if (error.code === 'ENOENT') return []; throw error }
  const rows = []; let corrupt = 0
  for (const line of text.split('\n').filter(Boolean)) {
    try { const row = JSON.parse(line); if (!row || typeof row !== 'object' || Array.isArray(row)) corrupt++; else rows.push(row) } catch { corrupt++ }
  }
  if (corrupt) await diagnostic(dirname(path), 'corrupt_log_rows', corrupt, basename(path))
  return rows
}

/** Separate an interrupted tail from the next valid append without discarding it. */
export async function ensureJsonlBoundary(path) {
  try { const text = await readFile(path, 'utf8'); if (text && !text.endsWith('\n')) await appendFile(path, '\n') }
  catch (error) { if (error.code !== 'ENOENT') throw error }
}
