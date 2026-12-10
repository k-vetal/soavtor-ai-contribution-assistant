/**
 * Соавтор — отчёт преподавателю, дашборд группы, пул щупов.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var e = UI.esc;
  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  function flagCard(f) {
    var cls = f.level === 'red' ? '' : ' green';
    return '<div class="flag' + cls + '">' +
      '<div class="t">' + (f.metric ? '<span class="tag-metric">' + f.metric + '</span> ' : '') + e(f.title) + '</div>' +
      '<div class="e"><strong>Основание:</strong> ' + e(f.evidence) + '</div>' +
      '</div>';
  }

  function commitRow(c) {
    var human = /человек/.test(c.authorship);
    return '<tr>' +
      '<td class="num"><span class="mono">' + e(c.hash) + '</span></td>' +
      '<td class="num">' + e(c.date) + '</td>' +
      '<td>' + e(c.msg) + '</td>' +
      '<td><span class="pill ' + (human ? 'pill-ok' : 'pill-warn') + '">' + e(c.authorship) + '</span></td>' +
      '<td class="num">' + e(c.stat) + '</td>' +
      '</tr>';
  }

  VIEWS.report = {
    title: 'Отчёт брифа',
    render: function (params, state) {
      var App = global.App;
      var r = App.report(params.id);
      if (!r) {
        return '<div class="card"><h3>Отчёт не найден</h3><p class="muted">Выберите студента в дашборде.</p>' +
          '<a class="btn btn-primary" href="#/teacher">К дашборду группы</a></div>';
      }

      if (!r.radar) {
        return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Отчёт брифа · ' + e(r.name) + '</h2><span class="hint">' + e(r.direction) + '</span></div>' +
  '<a class="btn" href="#/teacher">← Дашборд группы</a>' +
'</div>' +
'<div class="card">' +
  '<div class="note note-warn"><strong>Отчёт недоступен.</strong> ' + e(r.judgement) + '</div>' +
  '<div class="row" style="margin-top:12px">' +
    '<a class="btn btn-primary" href="#/session">Провести бриф</a>' +
    '<a class="btn" href="#/declaration">Открыть декларацию</a>' +
  '</div>' +
'</div>';
      }

      var avg = UI.round1(UI.avg(r.radar));
      var thresholdOk = avg >= 2.5 && r.radar.every(function (v) { return v >= 2; });
      var zero = r.radar.indexOf(0);
      var judgement = state.judgements[r.id] != null ? state.judgements[r.id] : r.judgement;

      return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Отчёт брифа · ' + e(r.name) + '</h2>' +
    '<span class="hint">' + e(r.group) + ' · ' + e(r.direction) + ' · ' + e(r.familyName) + '</span></div>' +
  '<div class="row">' +
    '<button class="btn btn-sm" data-action="print">Печать / PDF</button>' +
    '<button class="btn btn-sm" data-action="export-md" data-report="' + e(r.id) + '">Экспорт в Markdown</button>' +
    '<a class="btn btn-sm" href="#/teacher">← Дашборд</a>' +
  '</div>' +
'</div>' +
'<div class="card" style="margin-bottom:16px">' +
  '<div class="card-head"><div><h3 style="margin:0">' + e(r.product) + '</h3>' +
    '<p class="card-sub">' + (r.live ? 'Живой прогон сессии' : 'Сессия брифа') + ' · ' + e(r.duration) + ' · ' + e(r.date) +
    ' · фрагменты: ' + e(((App.project(r.id) || {}).modules || []).map(function (m) { return m.name; }).join(', ') || '—') + '</p></div>' +
    '<span class="chip">AIAS: <strong>' + e(r.aiast) + '</strong></span></div>' +
  '<div class="hr" style="margin:14px 0"></div>' +
  '<div class="split">' +
    '<div class="radar-wrap">' + UI.radar(r.radar, { size: 230 }) + UI.radarLegend(r.radar) + '</div>' +
    '<div class="stack stack-8">' +
      '<div class="result-strip">' +
        '<div class="r"><div class="v">' + avg + '</div><div class="l">средний балл радара</div></div>' +
        '<div class="r"><div class="v">' + r.radar.filter(function (v) { return v >= 2.5; }).length + '/6</div><div class="l">метрик выше 2,5</div></div>' +
        '<div class="r"><div class="v">' + r.flags.length + '</div><div class="l">красных флагов</div></div>' +
        '<div class="r"><div class="v">' + r.greens.length + '</div><div class="l">зелёных сигналов</div></div>' +
      '</div>' +
      (thresholdOk
        ? '<div class="note note-ok"><strong>Порог пилота выполнен:</strong> средний балл ≥ 2,5 и ни одна метрика не ниже 2.</div>'
        : '<div class="note note-warn"><strong>Порог пилота не выполнен:</strong> ' +
          (zero >= 0
            ? 'метрика ' + SOA.METRICS[zero].id + ' («' + SOA.METRICS[zero].short + '») равна 0 — обязательный вопрос на собеседовании и потолок «удовлетворительно», пока преподаватель лично не снял сомнение.'
            : 'средний балл ниже 2,5: нужны уточняющие вопросы по слабым метрикам.') + '</div>') +
    '</div>' +
  '</div>' +
'</div>' +
'<div class="card" style="margin-bottom:16px">' +
  '<div class="card-head"><div><h3>1. Якорные шкалы: почему такой балл</h3>' +
    '<p class="card-sub">Для каждого балла указан ближайший якорь — основание можно перепроверить.</p></div></div>' +
  UI.anchorTable(r.radar) +
'</div>' +
'<div class="card" style="margin-bottom:16px">' +
  '<div class="card-head"><div><h3>2. Карта вклада: фрагмент ↔ декларация ↔ коммит</h3>' +
    '<p class="card-sub">Проверка согласованности заявленного вклада с историей репозитория.</p></div></div>' +
  (r.declarations.length
    ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Этап / фрагмент</th><th>Роль ИИ</th><th>Что сделал студент</th><th>Как проверено</th><th>Уверенность</th></tr></thead><tbody>' +
      r.declarations.map(function (d) {
        var roleCls = /Сгенерировал/.test(d.role) ? 'pill-warn' : /Не участвовал/.test(d.role) ? 'pill-ok' : 'pill-ghost';
        return '<tr><td><strong>' + e(d.stage) + '</strong><br><span class="mono small">' + e(d.fragment) + '</span></td>' +
          '<td><span class="pill ' + roleCls + '">' + e(d.role) + '</span></td>' +
          '<td class="small">' + e(d.self) + '</td><td class="small">' + e(d.verified) + '</td>' +
          '<td class="num">' + e(d.confidence) + '/5</td></tr>';
      }).join('') + '</tbody></table></div>'
    : '<div class="note">Декларация не заполнена — карта вклада недоступна.</div>') +
  '<h4 style="margin:16px 0 8px">История коммитов</h4>' +
  (r.commits.length
    ? '<div class="table-wrap"><table class="tbl tbl-compact"><thead><tr><th>Коммит</th><th>Дата</th><th>Сообщение</th><th>Авторство</th><th>Изменения</th></tr></thead><tbody>' +
      r.commits.map(commitRow).join('') + '</tbody></table></div>'
    : '<div class="note">Коммиты не переданы в контекст брифа.</div>') +
'</div>' +
'<div class="split" style="margin-bottom:16px">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>3. Красные флаги</h3>' +
      '<p class="card-sub">Только с доказательством: ссылка на вопрос, коммит или декларацию.</p></div>' +
      '<span class="pill ' + (r.flags.length ? 'pill-danger' : 'pill-ok') + '">' + r.flags.length + '</span></div>' +
    (r.flags.length ? '<div class="stack stack-8">' + r.flags.map(flagCard).join('') + '</div>'
      : '<div class="note note-ok">Красных флагов нет: расхождений декларации с коммитами и провалов на щупах не обнаружено.</div>') +
  '</div>' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Зелёные сигналы</h3>' +
      '<p class="card-sub">Что поощряем и учитываем в суждении.</p></div>' +
      '<span class="pill pill-ok">' + r.greens.length + '</span></div>' +
    (r.greens.length ? '<div class="stack stack-8">' + r.greens.map(flagCard).join('') + '</div>'
      : '<div class="note">Сигналы не зафиксированы.</div>') +
  '</div>' +
'</div>' +
'<div class="split" style="margin-bottom:16px">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>4. Калибровка уверенности</h3>' +
      '<p class="card-sub">Заявленная уверенность против фактического результата проверки.</p></div></div>' +
    (r.calibration && (r.calibration.predictions || []).length
      ? '<div class="table-wrap"><table class="tbl tbl-compact"><thead><tr><th>Предсказание</th><th>Уверенность</th><th>Результат</th></tr></thead><tbody>' +
        r.calibration.predictions.map(function (p) {
          return '<tr><td class="small">' + e(p.q) + '</td><td class="num">' + p.conf + '/5</td>' +
            '<td>' + (p.correct ? '<span class="pill pill-ok">верное</span>' : '<span class="pill pill-danger">неверное</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted" style="margin-top:10px">' + e(r.calibration.gap) + '</p>'
      : '<div class="note">' + e((r.calibration && r.calibration.gap) || 'Калибровка не замерялась.') + '</div>') +
  '</div>' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>5. Вопросы на собеседование</h3>' +
      '<p class="card-sub">Приоритет: метрики 0–1 и неснятые флаги.</p></div></div>' +
    '<ol class="list-tight">' + (r.questions || []).map(function (q) { return '<li>' + e(q) + '</li>'; }).join('') + '</ol>' +
  '</div>' +
'</div>' +
(r.transcript && r.transcript.length
  ? '<div class="card" style="margin-bottom:16px">' +
      '<div class="card-head"><div><h3>Расшифровка сессии</h3><p class="card-sub">Каждое утверждение перепроверяется по номеру щупа.</p></div></div>' +
      '<div class="table-wrap"><table class="tbl tbl-compact"><thead><tr><th>№</th><th>Метрика</th><th>Тип</th><th>Вопрос</th><th>Ответ студента</th><th>Балл</th><th>Автогрейд</th></tr></thead><tbody>' +
      r.transcript.map(function (a) {
        return '<tr><td class="num">' + a.no + '</td><td class="num">' + a.metric + '</td><td class="small">' + e(a.kind) + '</td>' +
          '<td class="small">' + e(UI.shorten(a.itemText, 90)) + '</td>' +
          '<td class="small">' + e(UI.shorten(a.answer, 150)) + '</td>' +
          '<td class="num">' + a.score + '</td><td class="small muted">' + e(a.reason) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
    '</div>'
  : '') +
'<div class="card">' +
  '<div class="card-head"><div><h3>6. Черновик суждения (редактирует преподаватель)</h3>' +
    '<p class="card-sub">Ассистент предлагает формулировку; итоговая оценка всегда за человеком.</p></div></div>' +
  '<textarea id="judgement-input" style="min-height:110px">' + e(judgement) + '</textarea>' +
  '<div class="row" style="margin-top:12px">' +
    '<button class="btn btn-primary" data-action="save-judgement" data-report="' + e(r.id) + '">Сохранить формулировку</button>' +
    '<button class="btn" data-action="appeal" data-report="' + e(r.id) + '">Отметить: студент оспаривает</button>' +
    '<span class="small muted" id="judgement-status"></span>' +
  '</div>' +
  '<div class="note note-warn" style="margin-top:12px"><strong>Гипотезы, а не вердикт.</strong> Красные флаги — приглашение задать вопрос. Все утверждения снабжены ссылкой на источник и могут быть перепроверены.</div>' +
'</div>' +

      '';
    },
    mount: mountReport
  };

  function mountReport() {
    var App = global.App;
    var app = document.getElementById('app');
    if (!app) return;

    app.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-action]') : null;
      if (!t) return;
      var action = t.getAttribute('data-action');
      var id = t.getAttribute('data-report');

      if (action === 'print') {
        global.print();
      } else if (action === 'export-md') {
        var r = App.report(id);
        if (r) SOA.download('otchet-brifa-' + r.id + '.md', SOA.reportToMarkdown(r));
      } else if (action === 'save-judgement') {
        var ta = document.getElementById('judgement-input');
        App.setJudgement(id, ta ? ta.value : '');
        var st = document.getElementById('judgement-status');
        if (st) st.textContent = 'Сохранено ' + new Date().toLocaleTimeString('ru-RU') + ' · итоговое решение остаётся за преподавателем';
      } else if (action === 'appeal') {
        var ta2 = document.getElementById('judgement-input');
        App.setJudgement(id, (ta2 ? ta2.value : '') + ' [студент оспаривает вывод — назначена встреча]');
        App.render();
      }
    });
  }

  /* ============ Дашборд группы ============ */

  VIEWS.teacher = {
    title: 'Преподаватель',
    render: function (params, state) {
      var App = global.App;
      var rows = SOA.PROJECTS.map(function (p) {
        var r = App.report(p.id);
        var hasRadar = !!(r && r.radar);
        var avg = hasRadar ? UI.round1(UI.avg(r.radar)) : '—';
        var statusPill = hasRadar
          ? '<span class="pill pill-ok">отчёт готов</span>'
          : (state.draft && state.draft.projectId === p.id
              ? '<span class="pill pill-warn">сессия не завершена</span>'
              : '<span class="pill pill-muted">бриф не начат</span>');
        return '<tr>' +
          '<td><strong>' + e(p.name) + '</strong><br><span class="small muted">' + e(p.group) + '</span></td>' +
          '<td><span class="small">' + e(p.direction) + '</span><br><span class="small muted">' + e(SOA.family(p.family).name) + '</span></td>' +
          '<td class="center">' + (hasRadar ? UI.miniRadar(r.radar, 60) : '<span class="muted small">—</span>') + '</td>' +
          '<td class="num">' + avg + '</td>' +
          '<td class="num">' + (hasRadar ? r.flags.length : '—') + '</td>' +
          '<td>' + statusPill + '</td>' +
          '<td><div class="row">' +
            '<a class="btn btn-sm" href="#/report/' + p.id + '">Отчёт</a>' +
            '<a class="btn btn-sm btn-ghost" href="#/session">Бриф</a>' +
          '</div></td>' +
          '</tr>';
      }).join('');

      return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Дашборд группы</h2><span class="hint">' + e(SOA.PILOT.group) + ' · ' + e(SOA.PILOT.date) + '</span></div>' +
  '<div class="row">' +
    '<a class="btn btn-sm" href="#/probes">Пул щупов и метрики</a>' +
    '<button class="btn btn-sm btn-ghost" data-action="reset-all">Сбросить демо-данные</button>' +
  '</div>' +
'</div>' +
'<div class="grid grid-4" style="margin-bottom:16px">' +
  SOA.PILOT.kpi.slice(0, 4).map(function (k) {
    return '<div class="card card-tight kpi"><span class="v">' + e(k.v) + '</span><span class="l">' + e(k.l) + '</span>' +
      '<span class="d">' + e(k.d) + '</span></div>';
  }).join('') +
'</div>' +
'<div class="card" style="margin-bottom:16px">' +
  '<div class="card-head"><div><h3>Студенты и готовность к собеседованию</h3>' +
    '<p class="card-sub">Отчёт открывается с доказательствами; оценку выставляет преподаватель.</p></div></div>' +
  '<div class="table-wrap"><table class="tbl"><thead><tr>' +
    '<th>Студент</th><th>Направление</th><th class="center">Радар «ШОВ»</th><th>Средний</th><th>Флаги</th><th>Статус</th><th></th>' +
  '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
'</div>' +
'<div class="split" style="margin-bottom:16px">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Проверка флагов на собеседованиях</h3>' +
      '<p class="card-sub">Критерий решения о правке: ≥ 70% флагов подтверждены или сняты проверкой.</p></div></div>' +
    '<div class="table-wrap"><table class="tbl tbl-compact"><thead><tr><th>Студент</th><th>Флаг</th><th>Результат</th><th>Комментарий</th></tr></thead><tbody>' +
    SOA.PILOT.confirmedFlags.map(function (f) {
      var ok = f.result === 'подтверждён';
      return '<tr><td>' + e(f.student) + '</td><td class="small">' + e(f.flag) + '</td>' +
        '<td>' + (ok ? '<span class="pill pill-danger">подтверждён</span>' : '<span class="pill pill-ok">снят</span>') + '</td>' +
        '<td class="small muted">' + e(f.note) + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<div class="note note-ok" style="margin-top:12px"><strong>Решение по пилоту.</strong> ' + e(SOA.PILOT.decision) + '</div>' +
  '</div>' +
  '<div class="stack stack-16">' +
    '<div class="card">' +
      '<div class="card-head"><div><h3>Гипотеза: сопоставимость направлений</h3>' +
        '<p class="card-sub">Разброс внутри направления против межнаправленческого.</p></div></div>' +
      SOA.PILOT.directionSpread.map(function (d) {
        return '<div class="stack stack-8" style="margin-bottom:12px">' +
          '<div class="row-between small"><strong>' + e(d.family) + '</strong><span class="muted">внутри ' + d.within + ' · между ' + d.between + '</span></div>' +
          '<div class="bar"><span style="width:' + Math.round(d.within * 100 / 1.2) + '%"></span></div>' +
          '<div class="small muted">' + e(d.note) + '</div>' +
          '</div>';
      }).join('') +
      '<div class="small muted">Если разброс внутри направления сопоставим с межнаправленческим — нормировка продуктового результата не нужна.</div>' +
    '</div>' +
    '<div class="card card-flat">' +
      '<h4 style="margin-top:0">Обратная связь студентов</h4>' +
      '<div class="kpi" style="margin-bottom:8px"><span class="v">' + e(SOA.PILOT.kpi[4].v) + '</span>' +
        '<span class="l">оценка полезности брифа</span><span class="d">' + e(SOA.PILOT.kpi[4].d) + '</span></div>' +
      '<div class="note note-info">Вопросы опроса: понятно ли, зачем бриф; не воспринимается ли он как допрос; изменилось ли что-то в подготовке к защите.</div>' +
    '</div>' +
  '</div>' +
'</div>' +
'<div class="card">' +
  '<div class="card-head"><div><h3>Открытые вопросы пилота</h3>' +
    '<p class="card-sub">Гипотезы, требующие проверки на следующей группе.</p></div></div>' +
  '<ul class="list-tight">' + SOA.OPEN_QUESTIONS.map(function (q) { return '<li>' + e(q) + '</li>'; }).join('') + '</ul>' +
'</div>' +

      '';
    },
    mount: function () {
      var app = document.getElementById('app');
      if (!app) return;
      app.addEventListener('click', function (ev) {
        var t = ev.target.closest ? ev.target.closest('[data-action="reset-all"]') : null;
        if (t && global.confirm('Сбросить демо-данные прототипа (декларации, сессии, суждения)?')) {
          global.App.resetAll();
        }
      });
    }
  };

  /* ============ Пул щупов и метрики ============ */

  var TYPE_LABEL = { self: 'само-отчёт', probe: 'щуп', know: 'знаниевая проверка', eipe: 'EiPE-объяснение' };

  var REPORT_SCHEMA = [
    '{',
    '  "student": { "name": "…", "direction": "ДБО", "family": "accounting", "aias_level": 3 },',
    '  "session": { "duration_min": 17, "probes_taken": 6, "randomization_seed": "…" },',
    '  "radar": { "M1": 3, "M2": 2, "M3": 1, "M4": 2, "M5": 2, "M6": 1 },',
    '  "contribution_map": [ { "fragment": "infra/retry_policy.py:1-214", "declared": "сам",',
    '                          "commits": ["4b2e11"], "agreement": false } ],',
    '  "flags": [ { "level": "red", "metric": "M3", "evidence_ref": "commit:4b2e11" } ],',
    '  "calibration": { "avg_confidence": 4.3, "verified_accuracy": 2.0 },',
    '  "interview_questions": ["…"],',
    '  "draft_judgement": "…",',
    '  "human_decision": null',
    '}'
  ].join('\n');

  VIEWS.probes = {
    title: 'Пул щупов',
    render: function (params, state) {
      var baseRows = SOA.BASE_PROBES.map(function (b) {
        var st = SOA.STAGES.filter(function (s) { return s.id === b.stage; })[0] || { title: b.stage };
        return '<tr><td class="small">' + e(st.title) + '</td>' +
          '<td><span class="pill pill-ghost">' + e(TYPE_LABEL[b.type] || b.type) + '</span></td>' +
          '<td class="num"><span class="tag-metric">' + b.metric + '</span></td>' +
          '<td class="small">' + e(b.text) + '</td></tr>';
      }).join('');

      var familyCards = SOA.FAMILIES.map(function (f) {
        return '<div class="card">' +
          '<div class="card-head"><div><h3>' + e(f.name) + '</h3>' +
            '<p class="card-sub">' + e(f.directions.join(' · ')) + '</p></div>' +
            '<span class="pill pill-teal">доменный слой</span></div>' +
          '<h4 style="margin-bottom:6px">Типовые места риска</h4>' +
          '<div class="row" style="margin-bottom:12px">' + f.risks.map(function (r) {
            return '<span class="chip">' + e(r) + '</span>';
          }).join('') + '</div>' +
          '<h4 style="margin-bottom:6px">Щупы семейства</h4>' +
          '<ol class="list-tight">' + f.probes.map(function (p) { return '<li>' + e(p) + '</li>'; }).join('') + '</ol>' +
          '</div>';
      }).join('');

      return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Пул щупов: двухслойная конструкция</h2>' +
    '<span class="hint">базовый слой ~60% + доменный ~40%</span></div>' +
  '<a class="btn" href="#/teacher">← Дашборд группы</a>' +
'</div>' +
'<div class="grid grid-3" style="margin-bottom:16px">' +
  '<div class="card card-tight"><h4 style="margin-top:0">Базовый слой</h4>' +
    '<p class="small muted mb-0">Универсальные вопросы: объяснение решения, трассировка «требование → реализация», что проверил сам, что сломается при удалении модуля. Обеспечивает сопоставимость по всему курсу.</p></div>' +
  '<div class="card card-tight"><h4 style="margin-top:0">Доменный слой</h4>' +
    '<p class="small muted mb-0">Агент генерирует вопросы под систему по её семейству, адаптируя под код и декларацию конкретной работы.</p></div>' +
  '<div class="card card-tight"><h4 style="margin-top:0">Рандомизация</h4>' +
    '<p class="small muted mb-0">На проект берётся 4–6 щупов из пула: выбор N из базового и доменного наборов. Защита от заготовленных ответов — при фиксированном формате проверки.</p></div>' +
'</div>' +
'<div class="card" style="margin-bottom:16px">' +
  '<div class="card-head"><div><h3>Базовый слой пула</h3>' +
    '<p class="card-sub">Формат проверки одинаков для всех направлений: объясни · докажи кодом · покажи тест.</p></div></div>' +
  '<div class="table-wrap"><table class="tbl"><thead><tr><th>Этап</th><th>Тип</th><th>Метрика</th><th>Щуп</th></tr></thead><tbody>' +
  baseRows + '</tbody></table></div>' +
'</div>' +
'<h3 style="margin:20px 0 12px">Доменный слой по семействам направлений</h3>' +
'<div class="grid grid-2" style="margin-bottom:16px">' + familyCards + '</div>' +
'<div class="split">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Единые метрики, разные продукты</h3>' +
      '<p class="card-sub">Радар «ШОВ» и пороги «отлично» не зависят от направления.</p></div></div>' +
    UI.anchorTable([3, 3, 2, 3, 2, 2]) +
    '<div class="note note-warn" style="margin-top:12px"><strong>Гипотеза для пилота.</strong> Сложность направлений неоднородна (цифровой двойник ≠ платформа записи), поэтому продуктовый результат корректнее сравнивать внутри направления. Проверяем на первой пробе: если разброс внутри направления сопоставим с межнаправленческим — нормировка не нужна.</div>' +
  '</div>' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Машиночитаемая схема отчёта</h3>' +
      '<p class="card-sub">Накопление метрик по курсу: динамика по студентам и по когорте.</p></div></div>' +
    '<div class="code">' + e(REPORT_SCHEMA) + '</div>' +
    '<div class="note note-info" style="margin-top:12px">Решение человека хранится отдельно (<span class="mono">human_decision</span>): ассистент никогда не перезаписывает суждение преподавателя.</div>' +
  '</div>' +
'</div>';
    }
  };

})(window);
