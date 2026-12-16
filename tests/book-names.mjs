#!/usr/bin/env node
/* 같은 이름 등록 막기 시험 — index.html 의 진짜 sheetNameClash 를 꺼내 돌려 본다.
   실행: node tests/book-names.mjs

   시트는 '[분류] 제목' 한 줄로 재고를 센다. 앱에 같은 이름의 책이 둘이면 시트 재고는 둘의 합인데
   앱 대조는 한 권씩 비교해 '다름' 으로 잡힌다 (2026-11-09 굿모닝 바이블 지퍼 소 (올리브) 를 다시 등록해 생겼다). */
import vm from 'vm';
import { grabFrom, indexSrc } from './grab-index.mjs';

const src = indexSrc();
const NAMES = ['CATS', 'BIBLE_SUBS', 'SHEET_CATS', 'bibleSub', 'catOf', 'sheetCat', 'sheetTitle', 'sheetNameClash'];
const ctx = vm.createContext({ console });
vm.runInContext(NAMES.map(n => grabFrom(src, n)).join('\n') +
  `\n;globalThis.__api = { sheetNameClash, sheetCat };`, ctx);
const { sheetNameClash, sheetCat } = ctx.__api;

let fails = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? '통과' : '실패'}  ${name}${ok ? '' : `\n      받은 값: ${JSON.stringify(got)}\n      바란 값: ${JSON.stringify(want)}`}`);
};

const books = [
  { id: 'A', title: '개역개정 굿모닝 바이블 지퍼 소 단본 (올리브)', category: '성경 - 개역개정', stock: 15 },
  { id: 'B', title: '개역개정 굿모닝 바이블 지퍼 중 단본 (올리브)', category: '성경 - 개역개정', stock: 0, discontinued: true },
  { id: 'C', title: '톨스토이 단편선', category: '일반', stock: 3 },
];
const name = (cat, title) => `[${sheetCat(cat)}] ${title}`;
const idOf = r => r ? (r.id || (r.sheetOnly ? 'sheetOnly' : '?')) : null;

eq('같은 이름 새 등록 → 기존 책', idOf(sheetNameClash(name('성경 - 개역개정', books[0].title), books)), 'A');
eq('절판 책과 같은 이름도 막는다', idOf(sheetNameClash(name('성경 - 개역개정', books[1].title), books)), 'B');
eq('성경 갈래만 다르면 시트 이름이 같다 ([성경]) → 막는다',
   idOf(sheetNameClash(name('성경 - 개역한글', books[0].title), books)), 'A');
eq('띄어쓰기만 다른 이름도 막는다',
   idOf(sheetNameClash(name('성경 - 개역개정', '개역개정  굿모닝 바이블 지퍼 소 단본 (올리브) '), books)), 'A');
eq('분류가 달라 시트 이름이 다르면 허용 ([일반] vs [기타])',
   idOf(sheetNameClash(name('기타', '톨스토이 단편선'), books)), null);
eq('새 이름 → 허용', idOf(sheetNameClash(name('일반', '새 책'), books)), null);
eq('수정할 때 자기 자신은 빼고 본다', idOf(sheetNameClash(name('일반', '톨스토이 단편선'), books, null, 'C')), null);
eq('시트에만 재고가 남은 이름 → 막는다',
   idOf(sheetNameClash('[성경] 개역개정 훼밀리 특대 자석 절개 단본 (자주)', books,
                       [{ name: '[성경] 개역개정 훼밀리 특대 자석 절개 단본 (자주)', stock: 1 }])), 'sheetOnly');
eq('대조 전(sheetOnly 없음)이어도 앱 책은 막는다', idOf(sheetNameClash(name('일반', '톨스토이 단편선'), books, undefined)), 'C');

console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
