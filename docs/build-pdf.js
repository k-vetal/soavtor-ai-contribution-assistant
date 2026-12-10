/**
 * Сборка PDF из Markdown для документов в docs/.
 * Markdown -> HTML (собственный конвертер под используемую разметку) -> PDF через headless Edge.
 *
 * Запуск: node docs/build-pdf.js
 * Зависимостей нет: используется Microsoft Edge (Chromium), установленный в системе.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DOCS_DIR = __dirname;

const DOCS = [
  {
    md: 'guide-student.md',
    pdf: 'guide-student.pdf',
    title: '«Соавтор»: руководство студента',
    subtitle: 'Инструкция по интерфейсу и методические указания · итоговый проект курса',
  },
  {
    md: 'guide-teacher.md',
    pdf: 'guide-teacher.pdf',
    title: '«Соавтор»: руководство преподавателя',
    subtitle: 'Инструкция по интерфейсу и методические указания · проведение защиты и пилота',
  },
];

/* ---------- inline-разметка ---------- */

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inline(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s;
}

/* ---------- блочный парсер ---------- */

function splitRow(line) {
  return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
}

function isSeparatorRow(line) {
  return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.indexOf('-') !== -1;
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let list = null; // { tag: 'ul'|'ol', items: [] }
  let paragraph = [];
  let quote = [];

  function flushParagraph() {
    if (paragraph.length) {
      out.push('<p>' + inline(paragraph.join(' ')) + '</p>');
      paragraph = [];
    }
  }
  function flushList() {
    if (list) {
      out.push('<' + list.tag + '>' + list.items.map((t) => '<li>' + t + '</li>').join('') + '</' + list.tag + '>');
      list = null;
    }
  }
  function flushQuote() {
    if (quote.length) {
      out.push('<blockquote>' + quote.map((t) => '<p>' + inline(t) + '</p>').join('') + '</blockquote>');
      quote = [];
    }
  }
  function flushAll() { flushParagraph(); flushList(); flushQuote(); }

  while (i < lines.length) {
    const line = lines[i];

    // код-блок
    if (/^\s*```/.test(line)) {
      flushAll();
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push('<pre>' + escapeHtml(buf.join('\n')) + '</pre>');
      continue;
    }

    // таблица
    if (/^\s*\|/.test(line)) {
      flushAll();
      const head = splitRow(line);
      i++;
      const hasSep = i < lines.length && isSeparatorRow(lines[i]);
      if (hasSep) i++;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      out.push(
        '<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') +
        '</tbody></table>'
      );
      continue;
    }

    // заголовок
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      flushAll();
      const level = h[1].length;
      out.push('<h' + level + '>' + inline(h[2]) + '</h' + level + '>');
      i++;
      continue;
    }

    // горизонтальная линия
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushAll();
      out.push('<hr>');
      i++;
      continue;
    }

    // цитата
    if (/^\s*>\s?/.test(line)) {
      flushParagraph(); flushList();
      quote.push(line.replace(/^\s*>\s?/, ''));
      i++;
      continue;
    }

    // чек-лист / маркированный список
    if (/^\s*-\s+/.test(line)) {
      flushParagraph(); flushQuote();
      const isTask = /^\s*-\s+\[( |x|X)\]\s+/.test(line);
      const text = line.replace(/^\s*-\s+(\[( |x|X)\]\s+)?/, '');
      const html = isTask ? '<span class="task">☐</span> ' + inline(text) : inline(text);
      if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; }
      list.items.push(html);
      i++;
      continue;
    }

    // нумерованный список
    if (/^\s*\d+\.\s+/.test(line)) {
      flushParagraph(); flushQuote();
      if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; }
      list.items.push(inline(line.replace(/^\s*\d+\.\s+/, '')));
      i++;
      continue;
    }

    // продолжение предыдущего пункта списка
    if (list && /^\s{2,}\S/.test(line) && line.trim() !== '') {
      list.items[list.items.length - 1] += ' ' + inline(line.trim());
      i++;
      continue;
    }

    // продолжение цитаты
    if (quote.length && /^\s{2,}\S/.test(line) && line.trim() !== '') {
      quote[quote.length - 1] += ' ' + line.trim();
      i++;
      continue;
    }

    // пустая строка
    if (line.trim() === '') {
      flushAll();
      i++;
      continue;
    }

    // обычный абзац
    flushList(); flushQuote();
    paragraph.push(line.trim());
    i++;
  }

  flushAll();
  return out.join('\n');
}

/* ---------- HTML-обёртка с печатными стилями ---------- */

const PRINT_CSS = `
  @page { size: A4; margin: 17mm 15mm 16mm 15mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: "Segoe UI", Calibri, "Helvetica Neue", Arial, sans-serif;
    font-size: 10.5pt; line-height: 1.5; color: #14181f; margin: 0;
  }
  .doc-head { border-bottom: 2px solid #4b45d6; padding-bottom: 10px; margin-bottom: 18px; }
  .doc-head h1 { font-size: 20pt; margin: 0 0 4px; color: #23204f; }
  .doc-head .sub { font-size: 9.5pt; color: #5b6478; }
  .meta { font-size: 9pt; color: #5b6478; margin-top: 8px; }
  h1 { font-size: 15pt; color: #23204f; margin: 22px 0 8px; page-break-after: avoid; }
  h2 { font-size: 13.5pt; color: #2b2a63; margin: 20px 0 8px; page-break-after: avoid;
       border-bottom: 1px solid #e2e6f0; padding-bottom: 4px; }
  h3 { font-size: 11.5pt; color: #2b2a63; margin: 15px 0 6px; page-break-after: avoid; }
  h4 { font-size: 10.5pt; color: #2b2a63; margin: 13px 0 6px; page-break-after: avoid; }
  p { margin: 0 0 8px; }
  ul, ol { margin: 0 0 9px; padding-left: 20px; }
  li { margin-bottom: 4px; page-break-inside: avoid; }
  .task { font-size: 11pt; margin-right: 2px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 9.5pt; }
  thead { display: table-header-group; }
  th { background: #f1f2f8; color: #3d4659; text-align: left; font-weight: 600; }
  th, td { border: 1px solid #d8ddec; padding: 5px 7px; vertical-align: top; }
  tr { page-break-inside: avoid; }
  code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 9.3pt;
         background: #f2f3f9; border-radius: 3px; padding: 1px 4px; }
  pre { background: #16181f; color: #e6e9f2; padding: 9px 11px; border-radius: 6px;
        font-size: 9pt; overflow-wrap: break-word; white-space: pre-wrap; page-break-inside: avoid; }
  pre code { background: none; color: inherit; padding: 0; }
  blockquote { border-left: 3px solid #4b45d6; background: #f7f7ff; margin: 10px 0;
               padding: 8px 12px; page-break-inside: avoid; }
  blockquote p { margin: 0 0 4px; }
  blockquote p:last-child { margin-bottom: 0; }
  hr { border: 0; border-top: 1px solid #e2e6f0; margin: 16px 0; }
  a { color: #4b45d6; text-decoration: none; }
  strong { font-weight: 650; }
`;

function page(title, subtitle, body) {
  const stamp = new Date().toLocaleDateString('ru-RU');
  return '<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n' +
    '<title>' + title + '</title>\n<style>' + PRINT_CSS + '</style>\n</head>\n<body>\n' +
    '<div class="doc-head"><h1>' + title + '</h1><div class="sub">' + subtitle + '</div>' +
    '<div class="meta">Документ сформирован автоматически из Markdown · ' + stamp +
    ' · прототип «Соавтор»</div></div>\n' +
    body + '\n</body>\n</html>\n';
}

/* ---------- Печать в PDF через headless Chromium (Edge) ---------- */

function findBrowser() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

function printToPdf(browser, htmlPath, pdfPath) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'soavtor-pdf-'));
  const url = 'file:///' + htmlPath.replace(/\\/g, '/');
  const variants = [
    ['--headless=new', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer'],
    ['--headless', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer'],
    ['--headless=old', '--disable-gpu', '--no-pdf-header-footer'],
  ];

  for (const extra of variants) {
    if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    const args = [...extra, '--user-data-dir=' + profile, '--print-to-pdf=' + pdfPath, url];
    spawnSync(browser, args, { timeout: 120000, windowsHide: true, stdio: 'ignore' });
    if (fs.existsSync(pdfPath) && fs.readFileSync(pdfPath).slice(0, 4).toString() === '%PDF') {
      return true;
    }
  }
  return false;
}

function pdfStats(pdfPath) {
  const buf = fs.readFileSync(pdfPath);
  const raw = buf.toString('latin1');
  const pages = (raw.match(/\/Type\s*\/Page[^s]/g) || []).length;
  return {
    size: buf.length,
    pages,
    valid: raw.slice(0, 5) === '%PDF-' && raw.trimEnd().endsWith('%%EOF'),
  };
}

function htmlStats(html) {
  const count = (re) => (html.match(re) || []).length;
  return {
    tables: count(/<table>/g),
    lists: count(/<ul>|<ol>/g),
    items: count(/<li>/g),
    headings: count(/<h[234]>/g),
    quotes: count(/<blockquote>/g),
    tasks: count(/class="task"/g),
  };
}

/* ---------- main ---------- */

function main() {
  const browser = findBrowser();
  if (!browser) {
    console.error('Не найден Edge/Chrome — PDF не собран. Откройте HTML в браузере и напечатайте вручную.');
    process.exitCode = 1;
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'soavtor-md-'));
  let failures = 0;

  DOCS.forEach((doc) => {
    const mdPath = path.join(DOCS_DIR, doc.md);
    const pdfPath = path.join(DOCS_DIR, doc.pdf);
    if (!fs.existsSync(mdPath)) {
      console.error('[нет файла] ' + doc.md);
      failures++;
      return;
    }

    const md = fs.readFileSync(mdPath, 'utf8');
    const html = page(doc.title, doc.subtitle, mdToHtml(md));
    const htmlPath = path.join(tmpDir, doc.md.replace(/\.md$/, '.html'));
    fs.writeFileSync(htmlPath, html, 'utf8');

    const ok = printToPdf(browser, htmlPath, pdfPath);
    if (!ok) {
      console.error('[ошибка печати] ' + doc.md);
      failures++;
      return;
    }
    const st = pdfStats(pdfPath);
    const hs = htmlStats(html);
    console.log(
      '[OK] ' + doc.md + ' -> ' + doc.pdf +
      ' · ' + (st.size / 1024).toFixed(1) + ' КБ · страниц: ' + st.pages +
      ' · PDF ' + (st.valid ? 'корректен' : 'ПОВРЕЖДЁН')
    );
    console.log(
      '     разметка: заголовков ' + hs.headings + ', таблиц ' + hs.tables +
      ', списков ' + hs.lists + ' (' + hs.items + ' пунктов), цитат ' + hs.quotes +
      ', чек-боксов ' + hs.tasks
    );
  });

  console.log(browser.indexOf('Edge') !== -1 ? 'Печать: Microsoft Edge (headless)' : 'Печать: Google Chrome (headless)');
  if (failures) {
    console.error('Не собрано файлов: ' + failures);
    process.exitCode = 1;
  }
}

main();

