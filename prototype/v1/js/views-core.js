/**
 * Соавтор — представления: лендинг, кабинет студента, декларация ИИ-вклада.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var e = UI.esc;

  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  /* ============ Лендинг ============ */

  VIEWS.landing = {
    title: 'Соавтор',
    render: function () {
      var sample = [3, 2, 1, 2, 2, 1];
      return '' +
'<section class="card-hero stack stack-16">' +
  '<div class="hero-eyebrow">Прототип продукта · защита итогового проекта курса</div>' +
  '<h1>Ассистент «Соавтор»: бриф перед защитой продукта, созданного с ИИ-агентом</h1>' +
  '<p class="hero-lead">Перед личным собеседованием студент проходит 15–20-минутный структурированный диалог по этапам жизненного цикла своего проекта. На выходе преподаватель получает радар «ШОВ», карту вклада с доказательствами, флаги и 5 вопросов для собеседования. Ассистент <strong>не выставляет оценку</strong> — он готовит суждение.</p>' +
  '<div class="hero-actions">' +
    '<a class="btn btn-primary btn-lg" href="#/student">Войти как студент →</a>' +
    '<a class="btn btn-lg" href="#/teacher">Отчёт преподавателя</a>' +
    '<a class="btn btn-lg" href="#/probes">Пул щупов и метрики</a>' +
  '</div>' +
'</section>' +

'<div class="grid grid-3" style="margin-top:20px">' +
  '<div class="card stack stack-8">' +
    '<div class="feature"><span class="ico bad">!</span><div><h3>Проблема: расщепление</h3>' +
    '<p>Продукт проработан до деталей — автор слаб в объяснении; или наоборот. Итог усредняется, хотя «отлично» требует обеих сторон.</p></div></div>' +
    '<div class="feature"><span class="ico warn">⌀</span><div><h3>Вклад ИИ не установить</h3>' +
    '<p>Агент пишет полированный код за минуты. Детекторы ненадёжны в обе стороны и не могут быть основанием решения.</p></div></div>' +
  '</div>' +
  '<div class="card stack stack-8">' +
    '<div class="feature"><span class="ico">⇄</span><div><h3>Что делает ассистент</h3>' +
    '<p>Само-отчёты, рандомизированные щупы по конкретной работе, EiPE-проверки понимания, автогрейд, сборка доказательного отчёта.</p></div></div>' +
    '<div class="feature"><span class="ico teal">✓</span><div><h3>Что делает студент</h3>' +
    '<p>Декларирует вклад ИИ, объясняет решения своими словами, проходит само-ревью, отвечает на собеседовании. Право на апелляцию сохраняется.</p></div></div>' +
  '</div>' +
  '<div class="card stack stack-8">' +
    '<h4 style="margin:0">Шкала «ШОВ» — 6 метрик, 0–3</h4>' +
    '<div class="radar-wrap">' + UI.radar(sample, { size: 170 }) + UI.radarLegend(sample) + '</div>' +
    '<p class="card-sub">Одна шкала на весь курс: и по студентам, и по этапам проекта — видно динамику личного прогресса.</p>' +
  '</div>' +
'</div>' +

'<div class="split" style="margin-top:20px">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Маршрут студента</h3><p class="card-sub">Четыре шага от декларации до личного собеседования.</p></div></div>' +
    '<div class="steps">' +
      '<div class="step done"><span class="n">ШАГ 1</span>Декларация ИИ-вклада</div>' +
      '<div class="step"><span class="n">ШАГ 2</span>Само-ревью по этапам ЖЦ</div>' +
      '<div class="step"><span class="n">ШАГ 3</span>Бриф с ассистентом</div>' +
      '<div class="step"><span class="n">ШАГ 4</span>Личное собеседование</div>' +
    '</div>' +
    '<div class="row" style="margin-top:14px">' +
      '<a class="btn btn-primary" href="#/session">Пройти демо-бриф →</a>' +
      '<a class="btn" href="#/declaration">Открыть декларацию</a>' +
    '</div>' +
    '<div class="note note-info" style="margin-top:14px"><strong>Двухполосная модель.</strong> Открытый диалог с ИИ (полоса 2, «assessment as learning») + встроенные защищённые щупы (полоса 1): предсказание поведения кода, объяснение чужого фрагмента, перенос на изменённое условие.</div>' +
  '</div>' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Основание решения</h3><p class="card-sub">Источники из брифа, на которые опирается прототип.</p></div></div>' +
    '<ul class="list-tight">' +
      '<li><strong>Bastani et al.</strong> — делегация агенту снижает учебный результат; тьютор с ограждениями вред снимает.</li>' +
      '<li><strong>Fowler et al., EiPE (SIGCSE 2021)</strong> — объяснения кода своими словами автогрейдятся с точностью 87–89%.</li>' +
      '<li><strong>AI Assessment Scale</strong> — фиксируем допустимый уровень роли ИИ на задание.</li>' +
      '<li><strong>viva voce / two-lane</strong> — возврат устных защит как основной проверки личного вклада.</li>' +
      '<li><strong>Evaluative judgement, Bearman et al. 2024</strong> — ИИ оценивает способность студента судить о качестве работы.</li>' +
    '</ul>' +
    '<div class="note note-warn" style="margin-top:12px"><strong>Ограничение пилота.</strong> Автогрейд и флаги — гипотезы для собеседования, а не вердикт: решение всегда за преподавателем.</div>' +
  '</div>' +
'</div>';
    }
  };

  /* ============ Кабинет студента ============ */

  function projectSelect(currentId, action) {
    var opts = SOA.PROJECTS.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === currentId ? ' selected' : '') + '>' +
        e(p.name) + ' — ' + e(p.direction) + '</option>';
    }).join('');
    return '<label class="field" style="min-width:280px;flex:1 1 280px">Проект студента (демо)' +
      '<select id="project-picker" data-action="' + action + '">' + opts + '</select></label>';
  }
  SOA.projectSelect = projectSelect;

  function stepState(project, state) {
    var decl = state.declarations[project.id] || project.declarations || [];
    var checks = state.checklist[project.id] || [];
    var done = checks.filter(Boolean).length;
    var report = state.sessionFor(project.id);
    return [
      { n: 'ШАГ 1', label: 'Декларация ИИ-вклада', ok: decl.length > 0 },
      { n: 'ШАГ 2', label: 'Само-ревью (' + done + '/' + SOA.SELF_CHECK.length + ')', ok: done >= 5 },
      { n: 'ШАГ 3', label: 'Бриф с ассистентом', ok: !!report },
      { n: 'ШАГ 4', label: 'Личное собеседование', ok: false }
    ];
  }

  function reportMiniCard(report) {
    return '<div class="card">' +
      '<div class="card-head"><div><h4 style="margin:0">Радар «ШОВ»</h4><p class="card-sub">итог брифа · ' + e(report.duration) + '</p></div>' +
      '<a class="btn btn-sm" href="#/report/' + report.id + '">Отчёт →</a></div>' +
      '<div class="center">' + UI.radar(report.radar, { size: 205 }) + '</div>' +
      '<div class="small muted center">Красных флагов: ' + report.flags.length + ' · зелёных сигналов: ' + report.greens.length + '</div>' +
      '</div>';
  }

  VIEWS.student = {
    title: 'Кабинет студента',
    render: function (params, state) {
      var App = global.App;
      var p = App.currentProject();
      var st = stepState(p, state);
      var fam = SOA.family(p.family);
      var report = state.sessionFor(p.id);
      var firstOpen = -1;
      for (var i = 0; i < st.length; i++) { if (!st[i].ok) { firstOpen = i; break; } }

      var stepsHtml = st.map(function (s, idx) {
        var cls = s.ok ? 'done' : (idx === firstOpen ? 'now' : '');
        return '<div class="step ' + cls + '"><span class="n">' + s.n + '</span>' + e(s.label) + '</div>';
      }).join('');

      var modulesHtml = (p.modules || []).map(function (m) {
        return '<span class="chip"><strong>' + e(m.name) + '</strong> · <span class="mono">' + e(m.path) + '</span>' +
          (m.fixed ? ' · <span style="color:#b45309">помечен в декларации</span>' : '') + '</span>';
      }).join(' ');

      return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Кабинет студента</h2><span class="hint">шаги перед защитой</span></div>' +
  projectSelect(p.id, 'switch-project') +
'</div>' +
'<div class="split">' +
  '<div class="stack stack-16">' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>' + e(p.name) + '</h3><p class="card-sub">' + e(p.group) + ' · ' + e(p.product) + '</p></div>' +
        '<span class="pill pill-teal">' + e(p.direction) + '</span></div>' +
      '<div class="row" style="margin-bottom:12px">' +
        '<span class="chip">AIAS: <strong>' + e(p.aiast) + '</strong></span>' +
        '<span class="chip">Инструменты: ' + e(p.tools || '—') + '</span>' +
        '<span class="chip">Семейство: <strong>' + e(fam.name) + '</strong></span>' +
      '</div>' +
      '<p class="small muted mb-0">Типовые места риска семейства: ' + e(fam.risks.join(' · ')) + '</p>' +
      '<div class="hr" style="margin:12px 0"></div>' +
      '<h4 style="margin-bottom:6px">Ключевые модули из репозитория</h4>' +
      '<div class="row">' + (modulesHtml || '<span class="muted small">не заданы</span>') + '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Маршрут</h3><p class="card-sub">Что уже пройдено по этому проекту</p></div></div>' +
      '<div class="steps">' + stepsHtml + '</div>' +
      '<div class="row" style="margin-top:16px">' +
        '<a class="btn btn-primary" href="#/declaration">Шаги 1–2: декларация и само-ревью</a>' +
        (report ? '<a class="btn" href="#/session">Пересдать бриф</a>'
                : '<a class="btn btn-primary" href="#/session">Шаг 3: начать бриф →</a>') +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Прозрачность: что увидит преподаватель</h3><p class="card-sub">Бриф — не детектор списывания</p></div></div>' +
      '<div class="grid grid-2">' +
        '<div class="note note-ok"><strong>Честное раскрытие всегда безопасно:</strong> ИИ-вклад не понижает оценку — она строится только на образовательном компоненте.</div>' +
        '<div class="note note-info"><strong>Отчёт открыт студенту:</strong> радар, флаги и вопросы для собеседования. Право на апелляцию зафиксировано в протоколе.</div>' +
      '</div>' +
    '</div>' +
  '</div>' +
  '<div class="stack stack-16">' +
    (report ? reportMiniCard(report)
            : '<div class="card"><h4 style="margin-top:0">Отчёт брифа</h4><p class="small muted">Отчёт появится после сессии. Сейчас по проекту «' + e(p.name) + '» бриф ' + (p.status === 'no-session' ? 'не начат' : 'в процессе') + '.</p><a class="btn btn-sm btn-primary" href="#/session">Начать бриф</a></div>') +
    '<div class="card card-flat">' +
      '<h4 style="margin-top:0">Памятка перед брифом</h4>' +
      '<ul class="list-tight">' +
        '<li>Готовьте не формулировки, а фрагменты: файл, строки, коммит.</li>' +
        '<li>Отвечайте своими словами: дословное повторение ТЗ отмечается как флаг.</li>' +
        '<li>Если не поняли — скажите. Признание пробела засчитывается как зрелость.</li>' +
        '<li>Сначала предскажите поведение кода, потом проверяйте: так работает калибровка.</li>' +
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

  /* ============ Декларация ИИ-вклада + само-ревью ============ */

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
      '<td><textarea data-decl-field="self" data-decl-idx="' + idx + '" style="min-height:62px">' + e(d.self) + '</textarea></td>' +
      '<td><textarea data-decl-field="verified" data-decl-idx="' + idx + '" style="min-height:62px">' + e(d.verified) + '</textarea></td>' +
      '<td class="num">' + selectHtml('confidence', idx, ['1', '2', '3', '4', '5'], String(d.confidence)) + '</td>' +
      '<td><button class="btn btn-sm" data-action="del-decl" data-idx="' + idx + '" title="Удалить строку">✕</button></td>' +
      '</tr>';
  }

  function renderTable(rows) {
    if (!rows.length) {
      return '<div class="note">Строк ещё нет. Добавьте первую строку — по одному фрагменту на строку.</div>';
    }
    return '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Этап</th><th>Фрагмент (модуль, файл, строки)</th><th>Роль ИИ</th>' +
      '<th>Что сделал сам</th><th>Проверено мной: что и как</th><th>Уверенность</th><th></th>' +
      '</tr></thead><tbody>' + rows.map(declRow).join('') + '</tbody></table></div>';
  }

  function renderChecklist(checks) {
    return SOA.STAGES.map(function (st) {
      var items = SOA.SELF_CHECK.map(function (c, i) { return { c: c, i: i }; })
        .filter(function (x) { return x.c.stage === st.id; });
      if (!items.length) return '';
      return '<div class="card card-flat"><h4 style="margin-top:0">' + e(st.n + '. ' + st.title) +
        ' <span class="tag-metric">' + st.metric + '</span></h4>' +
        items.map(function (x) {
          return '<label class="check" style="margin-bottom:6px"><input type="checkbox" data-action="toggle-check" data-idx="' + x.i + '"' +
            (checks[x.i] ? ' checked' : '') + '><span>' + e(x.c.text) + '</span></label>';
        }).join('') + '</div>';
    }).join('');
  }

  VIEWS.declaration = {
    title: 'Декларация ИИ-вклада',
    render: function (params, state) {
      var App = global.App;
      var p = App.currentProject();
      var rows = App.declarationFor(p.id);
      var checks = App.checklistFor(p.id);
      var aiast = state.aiast[p.id] || '3';

      var aiastHtml = SOA.AIAS_LEVELS.map(function (l) {
        var active = l.id === aiast;
        return '<label class="radio-card' + (active ? ' active' : '') + '">' +
          '<input type="radio" name="aias" data-action="set-aias" value="' + l.id + '"' + (active ? ' checked' : '') + '>' +
          '<span><strong>' + e(l.label) + '</strong><br><span class="small muted">' + e(l.note) + '</span></span></label>';
      }).join('');

      var risky = rows.filter(function (r) {
        return Number(r.confidence) >= 5 && /запустил|работает|не проверял|^—$|^$/i.test(String(r.verified || ''));
      });

      return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Шаги 1–2: декларация ИИ-вклада и само-ревью</h2><span class="hint">до брифа</span></div>' +
  projectSelect(p.id, 'switch-project') +
'</div>' +
'<div class="split-wide">' +
  '<div class="stack stack-16">' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Уровень ИИ на задание (AI Assessment Scale)</h3>' +
        '<p class="card-sub">Преподаватель объявляет допустимый уровень; ассистент подстраивает набор щупов.</p></div></div>' +
      '<div class="radio-row">' + aiastHtml + '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Карта вклада по фрагментам</h3>' +
        '<p class="card-sub">Сопоставляется с историей коммитов при сборке отчёта</p></div>' +
        '<button class="btn btn-sm" data-action="add-decl">+ строка</button></div>' +
      renderTable(rows) +
      (risky.length ? '<div class="note note-warn" style="margin-top:12px"><strong>Внимание:</strong> в ' + risky.length +
        ' строке(ах) заявлена уверенность 5/5 без описанной проверки. Это красный флаг калибровки — на брифе будет уточняющий вопрос.</div>' : '') +
    '</div>' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Само-ревью по этапам жизненного цикла</h3>' +
        '<p class="card-sub">Отметьте только то, что действительно выполнено.</p></div>' +
        '<span class="pill pill-ghost">' + checks.filter(Boolean).length + ' / ' + SOA.SELF_CHECK.length + '</span></div>' +
      '<div class="grid grid-2">' + renderChecklist(checks) + '</div>' +
    '</div>' +
  '</div>' +
  '<div class="stack stack-16">' +
    '<div class="card">' +
      '<h4 style="margin-top:0">Действия</h4>' +
      '<div class="stack stack-8">' +
        '<button class="btn btn-block" data-action="save-decl">Сохранить черновик</button>' +
        '<a class="btn btn-block btn-primary" href="#/session">К брифу →</a>' +
        '<button class="btn btn-block btn-ghost" data-action="reset-decl">Вернуть демо-декларацию</button>' +
      '</div>' +
      '<p class="small muted" id="decl-status" style="margin:10px 0 0">Изменения сохраняются локально в браузере.</p>' +
    '</div>' +
    '<div class="card card-flat">' +
      '<h4 style="margin-top:0">Зачем это студенту</h4>' +
      '<ul class="list-tight">' +
        '<li>Декларация — не самонаказание, а основа карты вклада: она сопоставляется с коммитами.</li>' +
        '<li>Уверенность 1–5 нужна для калибровки, а не для оценки.</li>' +
        '<li>Честно отмеченный пробел превращается в план обучения, а не в минус.</li>' +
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
