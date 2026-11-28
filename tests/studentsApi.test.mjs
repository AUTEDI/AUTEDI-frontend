import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { AxiosError } from 'axios'
import ts from 'typescript'

function moduleUrl(source) {
  const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } })
  return `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
}
const storeUrl = moduleUrl('export const useAuthStore = { getState: () => ({accessToken: "test-access", refreshToken: "test-refresh", clearSession() {}}), setState() {} }')
const clientSource = (await readFile(new URL('../src/apis/client.ts', import.meta.url), 'utf8'))
  .replace("from 'axios'", `from '${import.meta.resolve('axios')}'`)
  .replace("from '../stores/useAuthStore'", `from '${storeUrl}'`)
  .replaceAll('import.meta.env', '{DEV: true}')
const clientUrl = moduleUrl(clientSource)
const { apiClient, ApiError } = await import(clientUrl)
const studentsSource = (await readFile(new URL('../src/apis/students.ts', import.meta.url), 'utf8')).replace("from './client'", `from '${clientUrl}'`)
const { createStudent, getStudents, getDuplicateStudentCandidates } = await import(moduleUrl(studentsSource))
const student = { studentId: 45, name: '김민서', grade: '초등 3', className: null, studentPhone: null, guardianPhone: '010-1234-5678' }

function respond(status, data, inspect = () => {}) {
  apiClient.defaults.adapter = async config => {
    inspect(config)
    const response = { status, statusText: '', data, headers: {}, config }
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response)
    return response
  }
}
const validRequest = { name: '김민서', grade: '초등 3', studentPhone: '01012345678', guardianPhone: '01098765432', confirmDuplicate: false }
const success = result => ({ isSuccess: true, code: 'COMMON_200', result })

test('학생 등록은 Bearer 인증과 요청 본문을 보내고 201 응답의 서버 ID를 사용한다', async () => {
  const body = validRequest
  respond(201, success(student), config => {
    assert.equal(config.method, 'post')
    assert.equal(config.url, '/api/v1/students')
    assert.equal(config.headers.Authorization, 'Bearer test-access')
    assert.deepEqual(JSON.parse(config.data), body)
  })
  assert.deepEqual(await createStudent(body), { id: '45', name: '김민서', grade: '초등 3', className: '', studentPhone: '', guardianPhone: '010-1234-5678' })
})

test('목록에 검색·페이지·취소 신호를 전달하고 연락처 없는 요약 응답을 지원한다', async () => {
  const params = { keyword: '민서', grade: '초등 3', unassigned: true, page: 1, size: 20 }
  const controller = new AbortController()
  const summary = { studentId: 45, name: '김민서', grade: '초등 3', className: null }
  respond(200, success({ items: [summary], total: 21, page: 1, size: 20, totalPages: 2, hasNext: false }), config => {
    assert.equal(config.method, 'get')
    assert.equal(config.url, '/api/v1/students')
    assert.deepEqual(config.params, params)
    assert.equal(config.signal, controller.signal)
    assert.equal(config.headers.Authorization, 'Bearer test-access')
  })
  const result = await getStudents(params, controller.signal)
  assert.equal(result.items[0].studentPhone, '')
  assert.equal(result.items[0].guardianPhone, '')
  assert.equal(result.total, 21)
  assert.equal(result.page, 1)
  assert.equal(result.hasNext, false)
})

test('비어 있는 목록은 정상 응답이고 잘못된 페이지·학생 응답은 성공으로 표시하지 않는다', async () => {
  const empty = { items: [], total: 0, page: 0, size: 20, totalPages: 0, hasNext: false }
  respond(200, success(empty))
  assert.deepEqual((await getStudents({ page: 0, size: 20 })).items, [])
  for (const result of [{ ...empty, size: 0 }, { ...empty, hasNext: 'false' }, { ...empty, items: [{ ...student, grade: 3 }] }]) {
    respond(200, success(result))
    await assert.rejects(() => getStudents({ page: 0, size: 20 }), ApiError)
  }
})

test('HTTP 409 상세 후보를 보존하고 등록을 자동 재시도하지 않는다', async () => {
  let requests = 0
  const details = { candidates: [student, { broken: true }] }
  respond(409, { isSuccess: false, code: 'STUDENT_002', message: '중복 학생', error: details }, () => { requests += 1 })
  await assert.rejects(() => createStudent(validRequest), error => {
    assert.equal(error.message, '중복 학생')
    assert.deepEqual(error.details, details)
    assert.deepEqual(getDuplicateStudentCandidates(error), [{ id: '45', name: '김민서', grade: '초등 3', className: '' }])
    return true
  })
  assert.equal(requests, 1)
})

test('후보가 없는 동명이인 응답도 구분하고 다른 오류에는 중복 등록을 제안하지 않는다', () => {
  assert.deepEqual(getDuplicateStudentCandidates(new ApiError('중복', { status: 409, code: 'STUDENT_002' })), [])
  assert.equal(getDuplicateStudentCandidates(new ApiError('실패', { status: 500, code: 'STUDENT_002' })), null)
  assert.equal(getDuplicateStudentCandidates(new ApiError('실패', { status: 409, code: 'OTHER' })), null)
  assert.equal(getDuplicateStudentCandidates(new Error('네트워크 오류')), null)
})

test('HTTP 성공 안의 비즈니스 실패와 네트워크 실패도 사용자에게 전달한다', async () => {
  respond(200, { isSuccess: false, code: 'BAD_REQUEST', message: '확인 필요', error: { field: 'name' } })
  await assert.rejects(() => createStudent(validRequest), error => error instanceof ApiError && error.message === '확인 필요' && error.details.field === 'name')
  apiClient.defaults.adapter = async config => { throw new AxiosError('offline', 'ERR_NETWORK', config) }
  await assert.rejects(() => getStudents({ page: 0, size: 20 }), error => error instanceof ApiError && error.message.includes('서버에 연결할 수 없어요'))
})
