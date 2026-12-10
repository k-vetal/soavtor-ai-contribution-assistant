/**
 * Смоук-тест прототипа «Соавтор» (без зависимостей).
 * Запуск: node smoke-test.js
 * Прогоняет все маршруты и полный цикл брифа с минимальным DOM-стбом.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

/* ---------- Минимальный DOM ---------- */

function makeEl(id) {
  return {
    id: id || '',
    innerHTML: '',
    value: '',
    textContent: '',
    style: {},
    dataset: {},
    checked: false,
    _attrs: {},
    classList: { add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    removeEventListener() {},
    setAttribute(k, v) { this._attrs[k] = v; },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; },
    appendChild() {}, removeChild() {}, focus() {}, click() {}, blur() {},
    closest() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    cloneNode() {
      const copy = makeEl(this.id);
      if (this.id) elements[this.id] = copy;   // хост-узел пересоздаётся как в браузере
      return copy;
    },
    parentNode: { replaceChild() {} },
  };
}

const elements = {};
const documentStub = {
  readyState: 'complete',
  body: makeEl('body'),
  getElementById(id) {
    if (!elements[id]) elements[id] = makeEl(id);
    return elements[id];
  },
  createElement: () => makeEl(),
  addEventListener() {},
  querySelector: () => null,
  querySelectorAll: () => [],
};

const storage = {};
const localStorageStub = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
  setItem: (k, v) => { storage[k] = String(v); },
  removeItem: (k) => { delete storage[k]; },
};

const sandbox = {
  document: documentStub,
  localStorage: localStorageStub,
  location: { hash: '' },
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error,
  setTimeout, clearTimeout,
  addEventListener() {},
  removeEventListener() {},
  scrollTo() {},
  print() {},
  confirm: () => true,
  Blob: function () {},
  URL: { createObjectURL: () => 'blob:', revokeObjectURL() {} },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

const ctx = vm.createContext(sandbox);

/* ---------- Загрузка файлов прототипа ---------- */

['js/data.js', 'js/ui.js', 'js/views-core.js', 'js/views-session.js', 'js/views-teacher.js', 'js/app.js']
  .forEach((f) => {
    const code = fs.readFileSync(path.join(__dirname, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  });

const results = [];
function check(name, fn) {
  try {
    fn();
    results.push('  [OK]   ' + name);
  } catch (err) {
    results.push('  [FAIL] ' + name + ' -> ' + err.message);
    process.exitCode = 1;
  }
}

const App = sandbox.App;
const SOA = sandbox.SOA;

check('данные загружены (метрики, семейства, проекты)', () => {
  if (SOA.METRICS.length !== 6) throw new Error('метрик не 6: ' + SOA.METRICS.length);
  if (SOA.FAMILIES.length !== 5) throw new Error('семейств не 5: ' + SOA.FAMILIES.length);
  if (SOA.PROJECTS.length < 5) throw new Error('проектов меньше 5');
  if (SOA.BASE_PROBES.length < 10) throw new Error('базовый пул короткий');
  SOA.FAMILIES.forEach((f) => {
    if (f.probes.length !== 3) throw new Error('у семейства ' + f.id + ' не 3 щупа');
    if (!f.directions.length) throw new Error('у семейства ' + f.id + ' нет направлений');
  });
  SOA.METRICS.forEach((m) => {
    if (m.anchors.length !== 4) throw new Error('у метрики ' + m.id + ' не 4 якоря');
  });
});

check('направление каждого проекта сопоставлено семейству', () => {
  SOA.PROJECTS.forEach((p) => {
    const fam = SOA.familyByDirection(p.direction);
    if (!fam) throw new Error('нет семейства для ' + p.direction);
    if (fam.id !== p.family) throw new Error('несовпадение семейства у ' + p.id + ': ' + p.direction);
  });
});

check('сценарий сессии покрывает все 6 метрик и полон', () => {
  const items = SOA.buildSessionItems(App.project('anna'));
  const metrics = items.map((i) => i.metric);
  SOA.METRICS.forEach((m) => {
    if (metrics.indexOf(m.id) === -1) throw new Error('в сценарии нет метрики ' + m.id);
  });
  items.forEach((i) => {
    if (!i.text || !i.hint || !i.expect || !i.expect.length) throw new Error('щуп ' + i.id + ' неполный');
    if (!i.demo) throw new Error('щуп ' + i.id + ' без демо-ответа');
  });
});

check('доменный щуп подставляется по семейству проекта', () => {
  SOA.PROJECTS.forEach((p) => {
    const dom = SOA.buildSessionItems(p).filter((i) => i.id === 'dom')[0];
    const fam = SOA.family(p.family);
    if (!dom || dom.text !== fam.probes[0]) throw new Error('доменный щуп не из семейства ' + p.family);
  });
});

check('автогрейд: демо-ответ высокий, отказ и пустой — 0', () => {
  SOA.buildSessionItems(App.project('anna')).forEach((i) => {
    if (SOA.autograde(i, i.demo).score < 2) throw new Error('демо-ответ по ' + i.id + ' не засчитан');
    if (SOA.autograde(i, 'не знаю').score !== 0) throw new Error('отказ по ' + i.id + ' не обнулён');
    if (SOA.autograde(i, '').score !== 0) throw new Error('пустой ответ по ' + i.id + ' не обнулён');
  });
});

['', 'student', 'declaration', 'session', 'report', 'report/anna', 'teacher', 'probes', 'unknown-route']
  .forEach((route) => {
    check('маршрут #/' + route + ' рендерится', () => {
      sandbox.location.hash = '#/' + route;
      App.render();
      const html = documentStub.getElementById('app').innerHTML;
      if (!html || html.length < 200) throw new Error('пустой рендер');
      if (html.indexOf('undefined') !== -1) throw new Error('в разметке есть undefined');
      if (html.indexOf('NaN') !== -1) throw new Error('в разметке есть NaN');
    });
  });

check('отчёты демо-проектов согласованы с их радарами', () => {
  SOA.PROJECTS.forEach((p) => {
    const r = App.report(p.id);
    if (!r) throw new Error('нет отчёта для ' + p.id);
    if (p.radar && (!r.radar || r.radar.length !== 6)) throw new Error('нет радара у ' + p.id);
    if (p.radar && !r.flags) throw new Error('нет флагов у ' + p.id);
    if (p.radar && (!r.questions || !r.questions.length)) throw new Error('нет вопросов у ' + p.id);
  });
});

check('полный цикл брифа: старт, ответы, отчёт, Markdown', () => {
  const p = App.project('anna');
  const items = SOA.buildSessionItems(p);
  App.state.currentProjectId = p.id;
  App.state.sessions = [];
  App.startSession(0);
  items.forEach((i) => {
    if (i.confidence) App.setConfidence(4);
    App.answerCurrent(i.demo);
  });
  App.finishSession();

  const session = App.state.sessionFor(p.id);
  if (!session) throw new Error('сессия не сохранена');
  if (session.answers.length !== items.length) throw new Error('сохранены не все ответы');

  const r = App.report(p.id);
  if (!r.live) throw new Error('отчёт не помечен как живой прогон');
  const avg = SOA.UI.avg(r.radar);
  if (avg < 2.5) throw new Error('демо-прогон дал средний балл ' + avg.toFixed(2));
  if (!r.questions.length) throw new Error('нет вопросов для собеседования');
  if (!r.judgement) throw new Error('нет черновика суждения');

  const md = SOA.reportToMarkdown(r);
  ['## 1. Радар', '## 2. Карта вклада', '## 3. Красные флаги', '## 5. Вопросы', '## 6. Черновик суждения']
    .forEach((marker) => {
      if (md.indexOf(marker) === -1) throw new Error('в Markdown нет блока ' + marker);
    });
  if (md.length < 800) throw new Error('Markdown отчёта слишком короткий');
});

check('правила флагов: калибровка и отказ обнуляют метрику', () => {
  const p = App.project('anna');
  const items = SOA.buildSessionItems(p);
  App.state.currentProjectId = p.id;
  App.state.sessions = [];
  App.startSession(0);
  items.forEach((i) => {
    if (i.confidence) App.setConfidence(5);
    const refuse = !!i.confidence || i.id === 'i2';
    App.answerCurrent(refuse ? 'не знаю' : i.demo);
  });
  App.finishSession();

  const r = App.report(p.id);
  if (!r.flags.some((f) => /калибровк/i.test(f.title))) throw new Error('нет флага калибровки');
  if (!r.flags.some((f) => /отказ от объяснения/i.test(f.title))) throw new Error('нет флага отказа');
  if (!r.flags.every((f) => !!f.evidence)) throw new Error('флаг без основания');
  if (r.radar[3] > 1) throw new Error('M4 не просела при двух отказах: ' + r.radar[3]);
  if (r.transcript.filter((a) => a.conf != null).length !== 1) {
    throw new Error('калибровка замерена не на одном щупе');
  }
  App.state.sessions = [];
  App.save();
});

check('декларация: добавление, правка, удаление', () => {
  App.state.currentProjectId = 'nikita';
  if (App.declarationFor('nikita').length !== 0) throw new Error('у Никиты не должно быть строк');
  App.addDeclRow();
  App.updateDeclRow(0, 'fragment', 'checkout/flow.py:1-210', true);
  App.updateDeclRow(0, 'confidence', '5', true);
  const rows = App.declarationFor('nikita');
  if (rows.length !== 1 || rows[0].confidence !== 5) throw new Error('строка не обновилась');
  if (rows[0].fragment !== 'checkout/flow.py:1-210') throw new Error('поле fragment не сохранено');
  App.delDeclRow(0);
  if (App.declarationFor('nikita').length !== 0) throw new Error('строка не удалилась');
  App.resetDeclaration();
});

check('само-ревью и уровень AIAS сохраняются', () => {
  App.state.currentProjectId = 'anna';
  const before = App.checklistFor('anna')[0];
  App.toggleCheck(0, !before);
  if (App.checklistFor('anna')[0] === before) throw new Error('чек-лист не обновился');
  App.setAiast('4');
  if (App.state.aiast['anna'] !== '4') throw new Error('уровень AIAS не сохранён');
  App.setAiast('3');
  if (App.checklistFor('anna').length !== SOA.SELF_CHECK.length) throw new Error('неверная длина чек-листа');
});

check('состояние сохраняется в localStorage', () => {
  App.save();
  const raw = storage['soavtor.prototype.v1'];
  if (!raw) throw new Error('нет записи в хранилище');
  const parsed = JSON.parse(raw);
  if (!parsed.currentProjectId) throw new Error('состояние пустое');
  if (!Array.isArray(parsed.sessions)) throw new Error('сессии не сохранены');
});


console.log('Смоук-тест прототипа «Соавтор»');
console.log(results.join('\n'));
const failed = results.filter((r) => r.indexOf('[FAIL]') !== -1).length;
console.log('\nВсего проверок: ' + results.length + ', провалов: ' + failed);
