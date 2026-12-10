/**
 * Смоук-тест прототипа «Соавтор» — обе версии интерфейса.
 * Запуск: node prototype/smoke-test.js
 *
 * Каждая версия загружается в собственном VM-контексте с минимальным DOM-стбом:
 * проверяются доменное ядро, все маршруты, полный цикл брифа, отчёт, флаги,
 * декларация, хранилище и версия оформления.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;

/* ---------- Минимальный DOM ---------- */

function makeEl(id, elements) {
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
      const copy = makeEl(this.id, elements);
      if (this.id) elements[this.id] = copy;   // host-узел пересоздаётся, как в браузере
      return copy;
    },
    parentNode: { replaceChild() {} },
  };
}

function makeSandbox() {
  const elements = {};
  const storage = {};
  const documentStub = {
    readyState: 'complete',
    body: makeEl('body', elements),
    getElementById(id) {
      if (!elements[id]) elements[id] = makeEl(id, elements);
      return elements[id];
    },
    createElement: () => makeEl('', elements),
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  };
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
  return { sandbox, documentStub, storage, elements };
}

/* ---------- Версии интерфейса ---------- */

const VERSIONS = [
  {
    id: 'v1',
    label: 'v1 «классика»',
    files: [
      'shared/domain.js', 'shared/core.js',
      'v1/js/shell.js', 'v1/js/views-core.js', 'v1/js/views-session.js', 'v1/js/views-teacher.js',
      'shared/app-core.js',
    ],
    storeKey: 'soavtor.prototype.v1',
    css: 'v1/css/styles.css',
    cssRef: 'css/styles.css',
  },
  {
    id: 'v2',
    label: 'v2 «nexra»',
    files: [
      'shared/domain.js', 'shared/core.js', 'v2/js/theme.js',
      'v2/js/shell.js', 'v2/js/views-core.js', 'v2/js/views-session.js', 'v2/js/views-teacher.js',
      'shared/app-core.js',
    ],
    storeKey: 'soavtor.prototype.v2',
    css: 'v2/css/theme.css',
    cssRef: 'css/theme.css',
  },
];

const ROUTES = ['', 'student', 'declaration', 'session', 'report', 'report/anna', 'teacher', 'probes', 'unknown-route'];

/* ---------- Запуск одной версии ---------- */

function runVersion(version) {
  const env = makeSandbox();
  const ctx = vm.createContext(env.sandbox);

  version.files.forEach((f) => {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInContext(code, ctx, { filename: version.id + '/' + f });
  });

  return {
    version,
    env,
    App: env.sandbox.App,
    SOA: env.sandbox.SOA,
    host: () => env.documentStub.getElementById('app').innerHTML,
  };
}

/* ---------- Проверки ---------- */

const results = [];
let currentVersion = null;

function check(name, fn) {
  const prefix = currentVersion ? currentVersion.id + ' · ' : '';
  try {
    fn();
    results.push('  [OK]   ' + prefix + name);
  } catch (err) {
    results.push('  [FAIL] ' + prefix + name + ' -> ' + err.message);
    process.exitCode = 1;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function checkDomain(rt) {
  const SOA = rt.SOA;
  check('домен: метрики, семейства, проекты, пул щупов', () => {
    assert(SOA.METRICS.length === 6, 'метрик не 6: ' + SOA.METRICS.length);
    assert(SOA.FAMILIES.length === 5, 'семейств не 5: ' + SOA.FAMILIES.length);
    assert(SOA.PROJECTS.length >= 5, 'проектов меньше 5');
    assert(SOA.BASE_PROBES.length >= 10, 'базовый пул короткий');
    SOA.METRICS.forEach((m) => assert(m.anchors.length === 4, 'у метрики ' + m.id + ' не 4 якоря'));
    SOA.FAMILIES.forEach((f) => {
      assert(f.probes.length === 3, 'у семейства ' + f.id + ' не 3 щупа');
      assert(f.directions.length > 0, 'у семейства ' + f.id + ' нет направлений');
    });
  });

  check('направление каждого проекта сопоставлено семейству', () => {
    SOA.PROJECTS.forEach((p) => {
      const fam = SOA.familyByDirection(p.direction);
      assert(fam, 'нет семейства для ' + p.direction);
      assert(fam.id === p.family, 'несовпадение семейства у ' + p.id);
    });
  });

  check('сценарий сессии покрывает все 6 метрик', () => {
    SOA.PROJECTS.forEach((p) => {
      const items = SOA.buildSessionItems(p);
      SOA.METRICS.forEach((m) => {
        assert(items.some((i) => i.metric === m.id), 'в сценарии ' + p.id + ' нет метрики ' + m.id);
      });
      items.forEach((i) => {
        assert(i.text && i.hint && i.expect.length && i.demo, 'щуп ' + i.id + ' неполный');
      });
    });
  });

  check('доменный щуп подставляется по семейству', () => {
    SOA.PROJECTS.forEach((p) => {
      const dom = SOA.buildSessionItems(p).filter((i) => i.id === 'dom')[0];
      assert(dom && dom.text === SOA.family(p.family).probes[0], 'доменный щуп не из семейства ' + p.family);
    });
  });

  check('автогрейд: демо-ответ высокий, отказ и пустой — 0', () => {
    SOA.buildSessionItems(SOA.PROJECTS[0]).forEach((i) => {
      assert(SOA.autograde(i, i.demo).score >= 2, 'демо-ответ по ' + i.id + ' не засчитан');
      assert(SOA.autograde(i, 'не знаю').score === 0, 'отказ по ' + i.id + ' не обнулён');
      assert(SOA.autograde(i, '').score === 0, 'пустой ответ по ' + i.id + ' не обнулён');
    });
  });
}

function checkRouting(rt) {
  ROUTES.forEach((route) => {
    check('маршрут #/' + route + ' рендерится', () => {
      rt.env.sandbox.location.hash = '#/' + route;
      rt.App.render();
      const html = rt.host();
      assert(html && html.length > 400, 'пустой рендер');
      assert(html.indexOf('undefined') === -1, 'в разметке есть undefined');
      assert(html.indexOf('NaN') === -1, 'в разметке есть NaN');
      assert(html.indexOf('[object Object]') === -1, 'в разметке есть [object Object]');
    });
  });
}

function checkReports(rt) {
  const App = rt.App;
  const SOA = rt.SOA;

  check('отчёты демо-проектов согласованы с радарами', () => {
    SOA.PROJECTS.forEach((p) => {
      const r = App.report(p.id);
      assert(r, 'нет отчёта для ' + p.id);
      if (p.radar) {
        assert(r.radar && r.radar.length === 6, 'нет радара у ' + p.id);
        assert(r.flags, 'нет флагов у ' + p.id);
        assert(r.questions.length > 0, 'нет вопросов у ' + p.id);
      }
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
    assert(session, 'сессия не сохранена');
    assert(session.answers.length === items.length, 'сохранены не все ответы');

    const r = App.report(p.id);
    assert(r.live, 'отчёт не помечен как живой прогон');
    assert(SOA.UI.avg(r.radar) >= 2.5, 'демо-прогон дал средний балл ' + SOA.UI.avg(r.radar).toFixed(2));
    assert(r.judgement, 'нет черновика суждения');

    const md = SOA.reportToMarkdown(r);
    ['## 1. Радар', '## 2. Карта вклада', '## 3. Красные флаги', '## 5. Вопросы', '## 6. Черновик суждения']
      .forEach((marker) => assert(md.indexOf(marker) !== -1, 'в Markdown нет блока ' + marker));
    assert(md.length > 800, 'Markdown слишком короткий');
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
    assert(r.flags.some((f) => /калибровк/i.test(f.title)), 'нет флага калибровки');
    assert(r.flags.some((f) => /отказ от объяснения/i.test(f.title)), 'нет флага отказа');
    assert(r.flags.every((f) => !!f.evidence), 'флаг без основания');
    assert(r.radar[3] <= 1, 'M4 не просела при двух отказах: ' + r.radar[3]);
    App.state.sessions = [];
    App.save();
  });

  check('декларация: добавление, правка, удаление', () => {
    App.state.currentProjectId = 'nikita';
    assert(App.declarationFor('nikita').length === 0, 'у Никиты не должно быть строк');
    App.addDeclRow();
    App.updateDeclRow(0, 'fragment', 'checkout/flow.py:1-210', true);
    App.updateDeclRow(0, 'confidence', '5', true);
    const rows = App.declarationFor('nikita');
    assert(rows.length === 1 && rows[0].confidence === 5, 'строка не обновилась');
    App.delDeclRow(0);
    assert(App.declarationFor('nikita').length === 0, 'строка не удалилась');
    App.resetDeclaration();
  });

  check('само-ревью и уровень AIAS сохраняются', () => {
    App.state.currentProjectId = 'anna';
    const before = App.checklistFor('anna')[0];
    App.toggleCheck(0, !before);
    assert(App.checklistFor('anna')[0] !== before, 'чек-лист не обновился');
    App.setAiast('4');
    assert(App.state.aiast['anna'] === '4', 'уровень AIAS не сохранён');
    App.setAiast('3');
    assert(App.checklistFor('anna').length === SOA.SELF_CHECK.length, 'неверная длина чек-листа');
  });

  check('состояние сохраняется под ключом версии', () => {
    App.save();
    const raw = rt.env.storage[rt.version.storeKey];
    assert(raw, 'нет записи в хранилище по ключу ' + rt.version.storeKey);
    const parsed = JSON.parse(raw);
    assert(parsed.currentProjectId, 'состояние пустое');
    assert(Array.isArray(parsed.sessions), 'сессии не сохранены');
  });
}

function checkShell(rt) {
  check('оболочка версии: навигация и маршруты', () => {
    const S = rt.SOA.SHELL;
    assert(S && S.nav && S.nav.length === 7, 'навигация не 7 пунктов');
    assert(S.hostId === 'app', 'hostId не app');
    const routes = S.nav.map((n) => n.route);
    ['', 'student', 'declaration', 'session', 'report', 'teacher', 'probes'].forEach((r) => {
      assert(routes.indexOf(r) !== -1, 'в навигации нет маршрута «' + r + '»');
    });
  });

  check('разметка оболочки заполняется (nav + контекст)', () => {
    rt.env.sandbox.location.hash = '#/report/anna';
    rt.App.render();
    const nav = rt.env.documentStub.getElementById(rt.SOA.SHELL.navId);
    assert(nav.innerHTML.length > 100, 'навигация не отрисована');
    const active = (nav.innerHTML.match(/active/g) || []).length;
    assert(active >= 1, 'нет активного пункта навигации');
  });
}

function checkIndexHtml(version) {
  check('index.html версии подключает свой набор скриптов по порядку', () => {
    const html = fs.readFileSync(path.join(ROOT, version.id, 'index.html'), 'utf8');
    assert(html.indexOf('id="app"') !== -1, 'нет host-узла #app');
    assert(html.indexOf(version.cssRef) !== -1, 'не подключён css ' + version.cssRef);
    let cursor = -1;
    version.files.forEach((f) => {
      const name = f.replace(/^.*\//, '');
      const at = html.indexOf(name);
      assert(at !== -1, 'не подключён скрипт ' + f);
      assert(at > cursor, 'нарушен порядок подключения у ' + f);
      cursor = at;
    });
    assert(fs.existsSync(path.join(ROOT, version.css)), 'css-файл отсутствует: ' + version.css);
  });
}

function checkVersionLook(rt) {
  const id = rt.version.id;

  check('оформление версии применяется', () => {
    rt.env.sandbox.location.hash = '#/teacher';
    rt.App.render();
    const html = rt.host();
    const radar = rt.SOA.UI.radar([1, 2, 3, 2, 1, 2], { size: 80 });
    assert(radar.indexOf('<svg') !== -1, 'радар не рендерится');

    if (id === 'v1') {
      assert(html.indexOf('class="card') !== -1, 'нет светлых карточек v1');
      assert(html.indexOf('nx-card') === -1, 'в v1 попали классы v2');
      assert(rt.SOA.NX === undefined || !rt.SOA.NX, 'в v1 не должно быть компонентов NX');
    } else {
      assert(html.indexOf('nx-card') !== -1, 'нет панелей v2');
      assert(rt.SOA.NX && rt.SOA.NX.badge, 'нет компонентов NX');
      assert(radar.indexOf('linearGradient') !== -1, 'радар v2 без градиента');
      assert(rt.env.sandbox.SOA.STORE_KEY === 'soavtor.prototype.v2', 'не задан ключ хранилища v2');
      assert(rt.SOA.SHELL.nav.some((n) => n.label === 'Дашборд группы'), 'в навигации v2 нет новых подписей');
    }
  });

  check('студент видит: декларация и сессия не ломают оформление', () => {
    rt.env.sandbox.location.hash = '#/declaration';
    rt.App.render();
    assert(rt.host().indexOf('data-decl-field') !== -1, 'таблица декларации не отрисована');
    rt.env.sandbox.location.hash = '#/session';
    rt.App.render();
    const html = rt.host();
    assert(html.indexOf('data-action="start-session"') !== -1 || html.indexOf('data-action="answer"') !== -1,
      'экран сессии не отрисован');
  });
}

/* ---------- Прогон ---------- */

const runtimes = {};

console.log('Смоук-тест прототипа «Соавтор» — обе версии интерфейса');
console.log('');

VERSIONS.forEach((v) => {
  currentVersion = v;
  const rt = runVersion(v);
  runtimes[v.id] = rt;

  checkDomain(rt);
  checkShell(rt);
  checkRouting(rt);
  checkReports(rt);
  checkVersionLook(rt);
  checkIndexHtml(v);
});

currentVersion = null;

check('обе версии используют общее доменное ядро', () => {
  const a = runtimes.v1.SOA;
  const b = runtimes.v2.SOA;
  assert(a.METRICS.length === b.METRICS.length, 'метрики расходятся');
  assert(a.FAMILIES.length === b.FAMILIES.length, 'семейства расходятся');
  assert(JSON.stringify(a.PROJECTS.map((p) => p.id)) === JSON.stringify(b.PROJECTS.map((p) => p.id)),
    'состав проектов расходится');
  assert(a.SELF_CHECK.length === b.SELF_CHECK.length, 'чек-лист расходится');
});

check('страница выбора версий ссылается на обе', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(html.indexOf('href="v1/"') !== -1, 'нет ссылки на v1');
  assert(html.indexOf('href="v2/"') !== -1, 'нет ссылки на v2');
  assert(html.indexOf('shared/') !== -1, 'нет упоминания общего ядра');
});

check('сервер раздаёт обе версии и понимает каталоги', () => {
  const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert(srv.indexOf('isDirectory') !== -1, 'нет обработки каталогов (directory index)');
  assert(/\/v1\//.test(srv) && /\/v2\//.test(srv), 'в логе сервера нет обеих версий');
  ['shared/domain.js', 'shared/core.js', 'shared/app-core.js', 'v1/index.html', 'v2/index.html'].forEach((p) => {
    assert(fs.existsSync(path.join(ROOT, p)), 'нет файла ' + p);
  });
});

console.log(results.join('\n'));

const failed = results.filter((r) => r.indexOf('[FAIL]') !== -1).length;
const perVersion = VERSIONS.map((v) => {
  const all = results.filter((r) => r.indexOf('[OK]   ' + v.id + ' ') !== -1 || r.indexOf('[FAIL] ' + v.id + ' ') !== -1);
  const bad = all.filter((r) => r.indexOf('[FAIL]') !== -1).length;
  return v.label + ': ' + (all.length - bad) + '/' + all.length;
});

console.log('');
console.log('Проверок всего: ' + results.length + ', провалов: ' + failed);
console.log(perVersion.join(' · '));
console.log('Общие проверки ядра и инфраструктуры: ' +
  results.filter((r) => r.indexOf(' · ') === -1).length);

