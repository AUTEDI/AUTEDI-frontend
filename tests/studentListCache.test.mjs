import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../src/pages/students/studentListCache.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } })
const { createStudentListCache } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
const list = { items: [], total: 0, page: 0, size: 20, totalPages: 0, hasNext: false }

test('같은 로그인으로 재진입할 때 검색 조건별 목록을 다시 사용할 수 있다', () => {
  const cache = createStudentListCache()
  const session = { userId: 1 }
  const filtered = { ...list, total: 3 }
  cache.set(session, 'all', list)
  cache.set(session, 'grade:초등 3', filtered)
  assert.equal(cache.get(session, 'all'), list)
  assert.equal(cache.get(session, 'grade:초등 3'), filtered)
  assert.equal(cache.get(session, 'unknown'), undefined)
})

test('같은 ID로 다시 로그인해도 이전 세션의 학생 목록을 공유하지 않는다', () => {
  const cache = createStudentListCache()
  const oldSession = { userId: 1 }, newSession = { userId: 1 }, otherUser = { userId: 2 }
  cache.set(oldSession, 'all', list)
  assert.equal(cache.get(newSession, 'all'), undefined)
  assert.equal(cache.get(otherUser, 'all'), undefined)
  cache.set(null, 'all', list)
  assert.equal(cache.get(null, 'all'), undefined)
})

test('등록 후 현재 사용자의 모든 검색 캐시를 무효화하고 다른 사용자는 유지한다', () => {
  const cache = createStudentListCache()
  const session = {}, otherSession = {}
  cache.set(session, 'all', list)
  cache.set(session, 'keyword:김', list)
  cache.set(otherSession, 'all', list)
  cache.invalidate(session)
  assert.equal(cache.get(session, 'all'), undefined)
  assert.equal(cache.get(session, 'keyword:김'), undefined)
  assert.equal(cache.get(otherSession, 'all'), list)
})

test('검색을 반복해도 캐시 크기를 제한하고 최근 갱신한 결과는 유지한다', () => {
  const cache = createStudentListCache(2), session = {}
  cache.set(session, 'a', list)
  cache.set(session, 'b', list)
  const updated = { ...list, total: 1 }
  cache.set(session, 'a', updated)
  cache.set(session, 'c', list)
  assert.equal(cache.get(session, 'b'), undefined)
  assert.equal(cache.get(session, 'a'), updated)
  assert.equal(cache.get(session, 'c'), list)
})
