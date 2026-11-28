import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

async function loadTypeScript(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

const { toStudentSearchParams, UNASSIGNED_CLASS, formatStudentGrade, studentGradeOptions } = await loadTypeScript('../src/pages/students/studentFilters.ts')
const { validateStudentDraft, toStudentCreateRequest } = await loadTypeScript('../src/pages/students/studentRegistration.ts')
const all = { query: '', grade: '', className: '' }
const valid = { name: '김민서', grade: '초등 3', className: '', studentPhone: '01012345678', guardianPhone: '01098765432' }

test('빈 검색 조건을 생략하고 서버의 첫 페이지를 20명 단위로 조회한다', () => {
  assert.deepEqual(toStudentSearchParams(all), { page: 0, size: 20 })
  assert.deepEqual(toStudentSearchParams({ query: '  민서  ', grade: '초등 3', className: '심화반' }, 2), { keyword: '민서', grade: '초등 3', className: '심화반', page: 2, size: 20 })
})

test('반 미배정 조회에 className을 함께 보내지 않는다', () => {
  assert.deepEqual(toStudentSearchParams({ ...all, className: UNASSIGNED_CLASS }), { unassigned: true, page: 0, size: 20 })
})

test('학년을 문자열로 유지하고 이미 포함된 학년 접미사를 중복하지 않는다', () => {
  assert.equal(studentGradeOptions.length, 9)
  assert.equal(studentGradeOptions[0].value, '초등 1')
  assert.equal(formatStudentGrade('초등 3'), '초등 3학년')
  assert.equal(formatStudentGrade('초등 3학년'), '초등 3학년')
  assert.equal(formatStudentGrade('졸업생'), '졸업생')
})

test('이름과 학년은 공백을 제외하고 필수이며 서버 길이 제한을 지킨다', () => {
  assert.deepEqual(Object.keys(validateStudentDraft({ ...valid, name: ' ', grade: ' ' })), ['name', 'grade'])
  assert.ok(validateStudentDraft({ ...valid, name: '가'.repeat(51) }).name)
  assert.ok(validateStudentDraft({ ...valid, grade: '가'.repeat(51) }).grade)
  assert.ok(validateStudentDraft({ ...valid, className: '가'.repeat(101) }).className)
  assert.deepEqual(validateStudentDraft(valid), {})
})

test('학생·학부모 연락처는 각각 필수이며 공백도 빈 값으로 처리한다', () => {
  for (const phone of ['', '   ']) {
    assert.deepEqual(validateStudentDraft({ ...valid, studentPhone: phone }), { studentPhone: '학생 연락처를 입력해주세요.' })
    assert.deepEqual(validateStudentDraft({ ...valid, guardianPhone: phone }), { guardianPhone: '학부모 연락처를 입력해주세요.' })
  }
  assert.equal(Object.keys(validateStudentDraft({ ...valid, studentPhone: '', guardianPhone: '' })).length, 2)
})

test('연락처는 서버 계약의 국내 번호 형식만 허용한다', () => {
  for (const phone of ['01012345678', '010-1234-5678', '02-123-4567', '031-1234-5678']) {
    assert.deepEqual(validateStudentDraft({ ...valid, studentPhone: phone, guardianPhone: phone }), {})
  }
  for (const phone of ['123', '+82-10-1234-5678', '010 abc 1234', '010123456789', '010--1234-5678']) {
    const errors = validateStudentDraft({ ...valid, studentPhone: phone, guardianPhone: phone })
    assert.ok(errors.studentPhone)
    assert.ok(errors.guardianPhone)
  }
})

test('등록 요청은 문자열을 정리하고 선택 빈 값·academyId·옛 전화번호 필드를 제외한다', () => {
  assert.deepEqual(toStudentCreateRequest({ ...valid, name: ' 김민서 ', grade: ' 초등 3 ', className: ' ' }), { name: '김민서', grade: '초등 3', studentPhone: valid.studentPhone, guardianPhone: valid.guardianPhone, confirmDuplicate: false })
  assert.deepEqual(toStudentCreateRequest({ ...valid, className: ' 심화반 ', studentPhone: ' 010-1234-5678 ', guardianPhone: ' 02-123-4567 ' }, true), {
    name: '김민서', grade: '초등 3', className: '심화반', studentPhone: '010-1234-5678', guardianPhone: '02-123-4567', confirmDuplicate: true,
  })
})
