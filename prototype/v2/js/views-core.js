/**
 * Соавтор · v2 «nexra» — представления: обзор, кабинет студента, декларация ИИ-вклада.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var NX = SOA.NX;
  var e = UI.esc;
  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  /* ---------- Общие элементы v2 ---------- */

  SOA.projectSelect = function (currentId, action) {
    var opts = SOA.PROJECTS.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === currentId ? ' selected' : '') + '>' +
        e(p.name) + ' — ' + e(p.direction) + '</option>';
    }).join('');
    return '<label class="nx-field" style="min-width:300px;flex:1 1 300px">Проект студента (демо)' +
      '<select id="project-picker" data-action="' + action + '">' + opts + '</select></label>';
  };

  function stepState(project, state) {
    var decl = state.declarations[project.id] || project.declarations || [];
    var checks = state.checklist[project.id] || [];
    var done = checks.filter(Boolean).length;
    var report = state.sessionFor(project.id);
    return [
      { n: '01', label: 'Декларация ИИ-вклада', ok: decl.length > 0 },
      { n: '02', label: 'Само-ревью по этапам (' + done + '/' + SOA.SELF_CHECK.length + ')', ok: done >= 5 },
      { n: '03', label: 'Бриф с ассистентом', ok: !!report },
      { n: '04', label: 'Личное собеседование', ok: false }
    ];
  }

  function stepsHtml(st) {
    var firstOpen = -1;
    for (var i = 0; i < st.length; i++) { if (!st[i].ok) { firstOpen = i; break; } }
    return '<div class="nx-steps">' + st.map(function (s, idx) {
      var cls = s.ok ? 'done' : (idx === firstOpen ? 'now' : '');
      return '<div class="nx-step ' + cls + '"><span class="nx-step-orb">' + s.n + '</span>' +
        '<span>' + e(s.label) + '</span></div>';
    }).join('') + '</div>';
  }

  function reportCard(report) {
    return '<div class="nx-card">' +
      '<div class="nx-card-head"><div><h4 class="nx-mt0">Радар «ШОВ»</h4>' +
      '<p class="nx-sub">итог брифа · ' + e(report.duration) + '</p></div>' +
      '<a class="nx-btn nx-btn--sm" href="#/report/' + report.id + '">Отчёт →</a></div>' +
      '<div class="nx-center">' + UI.radar(report.radar, { size: 210 }) + '</div>' +
      '<div class="nx-row nx-small nx-muted" style="justify-content:center;margin-top:8px">' +
      NX.badge('флагов: ' + report.flags.length, report.flags.length ? 'bad' : 'ok') +
      NX.badge('сигналов: ' + report.greens.length, 'ok') + '</div></div>';
  }

  /* ---------- Обзор ---------- */

  VIEWS.landing = {
    title: 'Обзор',
    render: function () {
      var sample = [3, 2, 1, 2, 2, 1];
      var stubs = { declarations: {}, checklist: {}, sessionFor: function () { return null; } };

      return '' +
'<section class="nx-card nx-card--hero nx-fade">' +
  '<div class="nx-between" style="align-items:flex-start">' +
    '<div style="max-width:700px">' +
      NX.eyebrow('prototype · защита итогового проекта') +
      '<h1 class="nx-hero-title">Ассистент <span class="nx-grad-text">«Соавтор»</span>: бриф перед защитой продукта, созданного с ИИ-агентом</h1>' +
      '<p class="nx-lead">15–20 минут структурированного диалога по этапам жизненного цикла проекта. ' +
      'Ассистент проводит само-отчёты, щупы по вашему коду и EiPE-проверки, а затем собирает для ' +
      'преподавателя доказательный отчёт: радар «ШОВ», карту вклада, флаги и вопросы для собеседования.</p>' +
      '<div class="nx-row" style="margin-top:22px">' +
        '<a class="nx-btn nx-btn--primary nx-btn--lg" href="#/session">Начать бриф →</a>' +
        '<a class="nx-btn nx-btn--lg" href="#/teacher">Дашборд группы</a>' +
        '<a class="nx-btn nx-btn--lg nx-btn--ghost" href="#/probes">Пул щупов</a>' +
      '</div>' +
      '<div class="nx-row" style="margin-top:18px">' +
        NX.badge('две версии интерфейса', 'info') +
        '<span class="nx-small nx-muted">текущая — v2 «nexra»; светлая классика доступна в v1</span>' +
      '</div>' +
    '</div>' +
    '<div class="nx-card nx-card--tight" style="min-width:280px">' +
      '<div class="nx-row" style="gap:16px;align-items:center">' +
        '<div class="nx-orbit"><span class="ring"></span><span class="core">С</span></div>' +
        '<div class="nx-stack nx-stack-8" style="flex:1 1 auto">' +
          '<span class="nx-live"><span class="nx-dot"></span>агент в работе</span>' +
          NX.meter('понимание кода', 2, 3) +
          NX.meter('верификация', 2, 3) +
          NX.meter('прослеживаемость', 1, 3) +
          '<span class="nx-small nx-muted">пример профиля студента</span>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>' +
'</section>' +

'<div class="nx-grid nx-grid-3" style="margin-top:18px">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><h3>Что делает ассистент</h3><span class="nx-tag">агент</span></div>' +
    '<ul class="nx-small nx-muted" style="padding-left:18px">' +
      '<li>Само-отчёты и рандомизированные щупы по конкретной работе</li>' +
      '<li>EiPE-объяснения кода с автогрейдом смысловых единиц</li>' +
      '<li>Калибровка «уверенность → проверка»</li>' +
      '<li>Отчёт со ссылками на вопросы, коммиты и декларации</li>' +
    '</ul>' +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><h3>Что делает студент</h3><span class="nx-tag">вы</span></div>' +
    '<ul class="nx-small nx-muted" style="padding-left:18px">' +
      '<li>Декларирует вклад ИИ по фрагментам</li>' +
      '<li>Объясняет решения своими словами</li>' +
      '<li>Проходит само-ревью по этапам ЖЦ</li>' +
      '<li>Отвечает на собеседовании, имеет право на апелляцию</li>' +
    '</ul>' +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><h3>Чего инструмент не делает</h3>' +
      NX.badge('границы', 'warn') + '</div>' +
    '<ul class="nx-small nx-muted" style="padding-left:18px">' +
      '<li>Не выставляет оценку — готовит суждение преподавателя</li>' +
      '<li>Не является детектором списывания</li>' +
      '<li>Не заменяет личное собеседование</li>' +
      '<li>Честное раскрытие ИИ не понижает результат</li>' +
    '</ul>' +
  '</div>' +
'</div>' +

'<div class="nx-split" style="margin-top:18px">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>Шкала «ШОВ» — 6 метрик, 0–3</h3>' +
      '<p class="nx-sub">Одна шкала на весь курс: и по студентам, и по этапам проекта.</p></div>' +
      NX.badge('пример') + '</div>' +
    '<div class="nx-radar">' + UI.radar(sample, { size: 230 }) + UI.radarLegend(sample) + '</div>' +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><h3>Маршрут студента</h3>' + NX.badge('4 шага', 'info') + '</div>' +
    stepsHtml(stepState(SOA.PROJECTS[0], stubs)) +
    '<hr class="nx-hr">' +
    NX.note('<strong>Две версии интерфейса.</strong> Доменное ядро общее — метрики, семейства направлений, ' +
      'пул щупов, сценарий сессии и сборка отчёта лежат в shared/. Отличается только слой оформления.', 'info') +
    '<div class="nx-row" style="margin-top:12px">' +
      '<a class="nx-btn nx-btn--sm" href="#/student">Кабинет студента</a>' +
      '<a class="nx-btn nx-btn--sm nx-btn--ghost" href="#/declaration">Декларация</a>' +
    '</div>' +
  '</div>' +
'</div>';
    }
  };

  /* ---------- Кабинет студента ---------- */

  VIEWS.student = {
    title: 'Кабинет студента',
    render: function (params, state) {
      var App = global.App;
      var p = App.currentProject();
      var fam = SOA.family(p.family);
      var report = state.sessionFor(p.id);

      var modules = (p.modules || []).map(function (m) {
        return '<span class="nx-chip"><b>' + e(m.name) + '</b> · <span class="nx-mono nx-muted">' + e(m.path) +
          '</span>' + (m.fixed ? ' · <span class="nx-amber">в декларации</span>' : '') + '</span>';
      }).join(' ');

      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:18px">' +
  '<div><h2 class="nx-mt0">' + e(p.name) + '</h2>' +
    '<p class="nx-sub">' + e(p.group) + ' · шаги перед защитой итогового проекта</p></div>' +
  SOA.projectSelect(p.id, 'switch-project') +
'</div>' +

'<div class="nx-split">' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>' + e(p.product) + '</h3>' +
        '<p class="nx-sub">' + e(p.direction) + ' · семейство ' + e(fam.name) + '</p></div>' +
        NX.badge(e(p.direction), 'info') + '</div>' +
      '<div class="nx-row" style="margin-bottom:12px">' +
        NX.chip('уровень AIAS', p.aiast) +
        NX.chip('инструменты', p.tools || '—') +
        NX.chip('фрагментов в разборе', String((p.modules || []).length)) +
      '</div>' +
      NX.note('<strong>Типовые места риска этого семейства:</strong> ' + e(fam.risks.join(' · ')) + '. ' +
        'Доменные щупы брифа строятся именно вокруг них.') +
      '<h4 style="margin:16px 0 8px">Ключевые модули</h4>' +
      '<div class="nx-row">' + (modules || '<span class="nx-small nx-muted">не заданы</span>') + '</div>' +
    '</div>' +

    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><h3>Маршрут</h3>' + NX.badge('4 шага', 'muted') + '</div>' +
      stepsHtml(stepState(p, state)) +
      '<div class="nx-row" style="margin-top:16px">' +
        '<a class="nx-btn" href="#/declaration">Шаги 1–2: декларация и само-ревью</a>' +
        '<a class="nx-btn ' + (report ? '' : 'nx-btn--primary') + '" href="#/session">' +
          (report ? 'Пересдать бриф' : 'Шаг 3: начать бриф →') + '</a>' +
      '</div>' +
    '</div>' +

    '<div class="nx-grid nx-grid-2 nx-fade">' +
      NX.note('<strong>Честное раскрытие безопасно.</strong> Указанный ИИ-вклад не понижает оценку: ' +
        'она строится только на образовательном компоненте.', 'ok') +
      NX.note('<strong>Отчёт открыт студенту.</strong> Радар, флаги и вопросы для собеседования доступны вам, ' +
        'как и право на апелляцию.', 'info') +
    '</div>' +
  '</div>' +

  '<div class="nx-stack nx-stack-16">' +
    (report ? reportCard(report)
            : '<div class="nx-card nx-fade"><h4 class="nx-mt0">Отчёт брифа</h4>' +
              '<p class="nx-small nx-muted">Отчёт появится после сессии. По проекту «' + e(p.name) + '» бриф ' +
              (p.status === 'no-session' ? 'не начат' : 'в процессе') + '.</p>' +
              '<a class="nx-btn nx-btn--primary nx-btn--sm" href="#/session">Начать бриф</a></div>') +
    '<div class="nx-card nx-card--flat nx-fade">' +
      '<h4 class="nx-mt0">Памятка перед брифом</h4>' +
      '<ul class="nx-small nx-muted" style="padding-left:18px">' +
        '<li>Готовьте не формулировки, а фрагменты: файл, строки, коммит.</li>' +
        '<li>Отвечайте своими словами — дословное повторение ТЗ отмечается флагом.</li>' +
        '<li>Не поняли — скажите прямо: это засчитывается как зрелость.</li>' +
        '<li>Сначала предскажите поведение кода, потом проверяйте.</li>' +
      '</ul>' +
    '</div>' +
  '</div>' +
'</div>';
    },
    mount: function () {
      var sel = document.getElementById('project-picker');
      if (sel) sel.addEventListener('change', function () { global.App.switchProject(sel.value); });
    }
  };

  /* ---------- Декларация ИИ-вклада + само-ревью ---------- */

  var ROLES = ['Не участвовал', 'Помог уточнить', 'Предложил', 'Помог отладить', 'Сгенерировал'];
  var DECL_STAGES = ['Требования', 'Проектирование', 'Реализация', 'Верификация', 'Рефлексия'];

  function selectHtml(field, idx, options, current) {
    return '<select data-decl-field="' + field + '" data-decl-idx="' + idx + '">' +
      options.map(function (o) {
        return '<option' + (o === current ? ' selected' : '') + '>' + e(o) + '</option>';
      }).join('') + '</select>';
  }

  function declRow(d, idx) {
    return '<tr>' +
      '<td>' + selectHtml('stage', idx, DECL_STAGES, d.stage) + '</td>' +
      '<td><input type="text" data-decl-field="fragment" data-decl-idx="' + idx + '" value="' + e(d.fragment) + '"></td>' +
      '<td>' + selectHtml('role', idx, ROLES, d.role) + '</td>' +
      '<td><textarea data-decl-field="self" data-decl-idx="' + idx + '" style="min-height:64px">' + e(d.self) + '</textarea></td>' +
      '<td><textarea data-decl-field="verified" data-decl-idx="' + idx + '" style="min-height:64px">' + e(d.verified) + '</textarea></td>' +
      '<td class="num">' + selectHtml('confidence', idx, ['1', '2', '3', '4', '5'], String(d.confidence)) + '</td>' +
      '<td><button class="nx-btn nx-btn--sm nx-btn--ghost" data-action="del-decl" data-idx="' + idx + '" title="Удалить строку">✕</button></td>' +
      '</tr>';
  }

  function declTable(rows) {
    if (!rows.length) return NX.note('Строк ещё нет. Добавьте первую — по одному фрагменту на строку.');
    return '<div class="nx-table-wrap"><table class="nx-table"><thead><tr>' +
      '<th>Этап</th><th>Фрагмент (модуль, файл, строки)</th><th>Роль ИИ</th>' +
      '<th>Что сделал сам</th><th>Проверено мной</th><th>Уверенность</th><th></th>' +
      '</tr></thead><tbody>' + rows.map(declRow).join('') + '</tbody></table></div>';
  }

  function checklist(checks) {
    return SOA.STAGES.map(function (st) {
      var items = SOA.SELF_CHECK.map(function (c, i) { return { c: c, i: i }; })
        .filter(function (x) { return x.c.stage === st.id; });
      if (!items.length) return '';
      return '<div class="nx-card nx-card--flat"><div class="nx-card-head" style="margin-bottom:10px">' +
        '<h4 class="nx-mt0">' + e(st.n + '. ' + st.title) + '</h4>' + NX.tag(st.metric) + '</div>' +
        items.map(function (x) {
          return '<label class="nx-check" style="margin-bottom:7px"><input type="checkbox" data-action="toggle-check" ' +
            'data-idx="' + x.i + '"' + (checks[x.i] ? ' checked' : '') + '><span>' + e(x.c.text) + '</span></label>';
        }).join('') + '</div>';
    }).join('');
  }

  VIEWS.declaration = {
    title: 'Декларация ИИ',
    render: function (params, state) {
      var App = global.App;
      var p = App.currentProject();
      var rows = App.declarationFor(p.id);
      var checks = App.checklistFor(p.id);
      var aiast = state.aiast[p.id] || '3';

      var aiastHtml = SOA.AIAS_LEVELS.map(function (l) {
        var active = l.id === aiast;
        return '<label class="nx-radio-card' + (active ? ' active' : '') + '">' +
          '<input type="radio" name="aias" data-action="set-aias" value="' + l.id + '"' + (active ? ' checked' : '') + '>' +
          '<span><b>' + e(l.label) + '</b><br><span class="nx-small nx-muted">' + e(l.note) + '</span></span></label>';
      }).join('');

      var risky = rows.filter(function (r) {
        return Number(r.confidence) >= 5 && /запустил|работает|не проверял|^—$|^$/i.test(String(r.verified || ''));
      });

      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:18px">' +
  '<div><h2 class="nx-mt0">Декларация ИИ-вклада и само-ревью</h2>' +
    '<p class="nx-sub">Шаги 1–2 · заполняется до брифа · ' + e(p.name) + '</p></div>' +
  SOA.projectSelect(p.id, 'switch-project') +
'</div>' +
'<div class="nx-split-wide">' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>Уровень ИИ на задание (AIAS)</h3>' +
        '<p class="nx-sub">Преподаватель объявляет допустимый уровень; ассистент подстраивает набор щупов.</p></div>' +
        NX.badge('уровень ' + e(aiast), 'info') + '</div>' +
      '<div class="nx-radio-row">' + aiastHtml + '</div>' +
    '</div>' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>Карта вклада по фрагментам</h3>' +
        '<p class="nx-sub">Сопоставляется с историей коммитов при сборке отчёта.</p></div>' +
        '<button class="nx-btn nx-btn--sm" data-action="add-decl">+ строка</button></div>' +
      declTable(rows) +
      (risky.length ? '<div style="margin-top:12px">' + NX.note('<strong>Внимание:</strong> в ' + risky.length +
        ' строке(ах) заявлена уверенность 5/5 без описанной проверки. Это флаг калибровки — на брифе будет вопрос.',
        'warn') + '</div>' : '') +
    '</div>' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>Само-ревью по этапам жизненного цикла</h3>' +
        '<p class="nx-sub">Отметьте только то, что действительно выполнено.</p></div>' +
        NX.badge(checks.filter(Boolean).length + ' / ' + SOA.SELF_CHECK.length, 'muted') + '</div>' +
      '<div class="nx-grid nx-grid-2">' + checklist(checks) + '</div>' +
    '</div>' +
  '</div>' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-fade">' +
      '<h4 class="nx-mt0">Действия</h4>' +
      '<div class="nx-stack nx-stack-8">' +
        '<button class="nx-btn nx-btn--block" data-action="save-decl">Сохранить черновик</button>' +
        '<a class="nx-btn nx-btn--block nx-btn--primary" href="#/session">К брифу →</a>' +
        '<button class="nx-btn nx-btn--block nx-btn--ghost" data-action="reset-decl">Вернуть демо-декларацию</button>' +
      '</div>' +
      '<p class="nx-small nx-muted" id="decl-status" style="margin:12px 0 0">Изменения сохраняются локально в браузере.</p>' +
    '</div>' +
    '<div class="nx-card nx-card--flat nx-fade">' +
      '<h4 class="nx-mt0">Зачем это студенту</h4>' +
      '<ul class="nx-small nx-muted" style="padding-left:18px">' +
        '<li>Декларация — основа карты вклада, а не самонаказание.</li>' +
        '<li>Уверенность 1–5 нужна для калибровки, не для оценки.</li>' +
        '<li>Честно отмеченный пробел превращается в план обучения.</li>' +
      '</ul>' +
    '</div>' +
  '</div>' +
'</div>';
    },
    mount: mountDeclaration
  };

  function mountDeclaration() {
    var App = global.App;
    var app = document.getElementById('app');
    if (!app) return;

    app.addEventListener('change', function (ev) {
      var t = ev.target;
      var action = t.getAttribute ? t.getAttribute('data-action') : null;
      if (action === 'set-aias') { App.setAiast(t.value); return; }
      if (t.id === 'project-picker') { App.switchProject(t.value); return; }
      if (action === 'toggle-check') { App.toggleCheck(Number(t.getAttribute('data-idx')), t.checked); return; }
      if (t.getAttribute('data-decl-field')) {
        App.updateDeclRow(Number(t.getAttribute('data-decl-idx')), t.getAttribute('data-decl-field'), t.value);
      }
    });

    app.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-action]') : null;
      if (!t) return;
      var action = t.getAttribute('data-action');
      if (action === 'add-decl') { App.addDeclRow(); }
      else if (action === 'del-decl') { App.delDeclRow(Number(t.getAttribute('data-idx'))); }
      else if (action === 'save-decl') {
        App.save();
        var st = document.getElementById('decl-status');
        if (st) st.textContent = 'Черновик сохранён локально в ' + new Date().toLocaleTimeString('ru-RU') + '.';
      } else if (action === 'reset-decl') { App.resetDeclaration(); }
    });

    app.addEventListener('keyup', function (ev) {
      var t = ev.target;
      var field = t.getAttribute ? t.getAttribute('data-decl-field') : null;
      if (field === 'self' || field === 'verified' || field === 'fragment') {
        App.updateDeclRow(Number(t.getAttribute('data-decl-idx')), field, t.value, true);
      }
    });
  }
})(window);
