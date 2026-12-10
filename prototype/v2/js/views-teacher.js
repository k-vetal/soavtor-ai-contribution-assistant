/**
 * Соавтор · v2 «nexra» — отчёт брифа, дашборд группы, пул щупов.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var NX = SOA.NX;
  var e = UI.esc;
  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  function commitRow(c) {
    var human = /человек/.test(c.authorship);
    return '<tr>' +
      '<td class="num">' + e(c.hash) + '</td>' +
      '<td class="num">' + e(c.date) + '</td>' +
      '<td>' + e(c.msg) + '</td>' +
      '<td>' + NX.badge(c.authorship, human ? 'ok' : 'warn') + '</td>' +
      '<td class="num">' + e(c.stat) + '</td>' +
      '</tr>';
  }

  function roleBadge(role) {
    var kind = /Сгенерировал/.test(role) ? 'warn' : /Не участвовал/.test(role) ? 'ok' : 'muted';
    return NX.badge(role, kind);
  }

  function resultStrip(r) {
    var avg = UI.round1(UI.avg(r.radar));
    var high = r.radar.filter(function (v) { return v >= 2.5; }).length;
    return '<div class="nx-grid nx-grid-2">' +
      NX.kpi(String(avg), 'средний балл радара', 'порог пилота ≥ 2,5', true) +
      NX.kpi(high + ' / 6', 'метрик выше 2,5', 'ни одна не ниже 2') +
      NX.kpi(String(r.flags.length), 'красных флагов', 'только с доказательством') +
      NX.kpi(String(r.greens.length), 'зелёных сигналов', 'что поощряем') +
      '</div>';
  }

  VIEWS.report = {
    title: 'Отчёт брифа',
    render: function (params, state) {
      var App = global.App;
      var r = App.report(params.id);
      if (!r) {
        return '<div class="nx-card"><h3>Отчёт не найден</h3>' +
          '<p class="nx-muted">Выберите студента в дашборде группы.</p>' +
          '<a class="nx-btn nx-btn--primary" href="#/teacher">К дашборду группы</a></div>';
      }

      if (!r.radar) {
        return '' +
'<div class="nx-between nx-fade" style="margin-bottom:16px">' +
  '<div><h2 class="nx-mt0">Отчёт брифа · ' + e(r.name) + '</h2>' +
    '<p class="nx-sub">' + e(r.direction) + ' · ' + e(r.familyName) + '</p></div>' +
  '<a class="nx-btn" href="#/teacher">← Дашборд группы</a>' +
'</div>' +
'<div class="nx-card nx-fade">' + NX.note('<strong>Отчёт недоступен.</strong> ' + e(r.judgement), 'warn') +
  '<div class="nx-row" style="margin-top:14px">' +
    '<a class="nx-btn nx-btn--primary" href="#/session">Провести бриф</a>' +
    '<a class="nx-btn" href="#/declaration">Открыть декларацию</a>' +
  '</div></div>';
      }

      var avg = UI.round1(UI.avg(r.radar));
      var thresholdOk = avg >= 2.5 && r.radar.every(function (v) { return v >= 2; });
      var zero = r.radar.indexOf(0);
      var judgement = state.judgements[r.id] != null ? state.judgements[r.id] : r.judgement;
      var modules = ((App.project(r.id) || {}).modules || []).map(function (m) { return m.name; }).join(', ');

      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:16px">' +
  '<div><h2 class="nx-mt0">Отчёт брифа · ' + e(r.name) + '</h2>' +
    '<p class="nx-sub">' + e(r.group) + ' · ' + e(r.direction) + ' · ' + e(r.familyName) + '</p></div>' +
  '<div class="nx-row">' +
    '<button class="nx-btn nx-btn--sm" data-action="print">Печать / PDF</button>' +
    '<button class="nx-btn nx-btn--sm" data-action="export-md" data-report="' + e(r.id) + '">Экспорт в Markdown</button>' +
    '<a class="nx-btn nx-btn--sm nx-btn--ghost" href="#/teacher">← Дашборд</a>' +
  '</div>' +
'</div>' +

'<div class="nx-card nx-fade" style="margin-bottom:16px">' +
  '<div class="nx-card-head"><div><h3>' + e(r.product) + '</h3>' +
    '<p class="nx-sub">' + (r.live ? 'живой прогон сессии' : 'сессия брифа') + ' · ' + e(r.duration) + ' · ' + e(r.date) +
    ' · фрагменты: ' + e(modules || '—') + '</p></div>' +
    (r.live ? NX.badge('live', 'info') : NX.badge('демо-данные', 'muted')) + '</div>' +
  '<div class="nx-row" style="margin-bottom:14px">' +
    NX.chip('AIAS', r.aiast) + NX.chip('инструменты', r.tools || '—') +
    NX.chip('флаги', String(r.flags.length)) + '</div>' +
  '<div class="nx-split">' +
    '<div class="nx-card nx-card--tight">' +
      '<div class="nx-radar">' + UI.radar(r.radar, { size: 240 }) + UI.radarLegend(r.radar) + '</div>' +
    '</div>' +
    '<div class="nx-stack nx-stack-12">' + resultStrip(r) +
      (thresholdOk
        ? NX.note('<strong>Порог пилота выполнен:</strong> средний балл ≥ 2,5 и ни одна метрика не ниже 2.', 'ok')
        : NX.note('<strong>Порог пилота не выполнен:</strong> ' + (zero >= 0
            ? 'метрика ' + SOA.METRICS[zero].id + ' («' + SOA.METRICS[zero].short + '») равна 0 — обязательный вопрос на собеседовании и потолок «удовлетворительно», пока сомнение не снято лично.'
            : 'средний балл ниже 2,5: нужны уточняющие вопросы по слабым метрикам.'), 'warn')) +
    '</div>' +
  '</div>' +
'</div>' +

'<div class="nx-card nx-fade" style="margin-bottom:16px">' +
  '<div class="nx-card-head"><div><h3>1. Якорные шкалы: почему такой балл</h3>' +
    '<p class="nx-sub">Для каждого балла указан ближайший якорь — основание можно перепроверить.</p></div>' +
    NX.badge('проверяемость') + '</div>' +
  UI.anchorTable(r.radar) +
'</div>' +

'<div class="nx-card nx-fade" style="margin-bottom:16px">' +
  '<div class="nx-card-head"><div><h3>2. Карта вклада: фрагмент ↔ декларация ↔ коммит</h3>' +
    '<p class="nx-sub">Согласованность заявленного вклада с историей репозитория.</p></div></div>' +
  (r.declarations.length
    ? '<div class="nx-table-wrap"><table class="nx-table"><thead><tr>' +
      '<th>Этап / фрагмент</th><th>Роль ИИ</th><th>Что сделал студент</th><th>Как проверено</th><th>Уверенность</th>' +
      '</tr></thead><tbody>' + r.declarations.map(function (d) {
        return '<tr><td><b>' + e(d.stage) + '</b><br><span class="nx-mono nx-small nx-muted">' + e(d.fragment) + '</span></td>' +
          '<td>' + roleBadge(d.role) + '</td>' +
          '<td class="nx-small">' + e(d.self) + '</td><td class="nx-small">' + e(d.verified) + '</td>' +
          '<td class="num">' + e(d.confidence) + '/5</td></tr>';
      }).join('') + '</tbody></table></div>'
    : NX.note('Декларация не заполнена — карта вклада недоступна.', 'warn')) +
  '<h4 style="margin:16px 0 8px">История коммитов</h4>' +
  (r.commits.length
    ? '<div class="nx-table-wrap"><table class="nx-table nx-compact"><thead><tr>' +
      '<th>Коммит</th><th>Дата</th><th>Сообщение</th><th>Авторство</th><th>Изменения</th></tr></thead><tbody>' +
      r.commits.map(commitRow).join('') + '</tbody></table></div>'
    : NX.note('Коммиты не переданы в контекст брифа.')) +
'</div>' +

'<div class="nx-split" style="margin-bottom:16px">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>3. Красные флаги</h3>' +
      '<p class="nx-sub">Только с доказательством: ссылка на вопрос, коммит или декларацию.</p></div>' +
      NX.badge(String(r.flags.length), r.flags.length ? 'bad' : 'ok') + '</div>' +
    (r.flags.length
      ? '<div class="nx-stack nx-stack-12">' + r.flags.map(NX.flag).join('') + '</div>'
      : NX.note('Красных флагов нет: расхождений декларации с коммитами и провалов на щупах не обнаружено.', 'ok')) +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>Зелёные сигналы</h3>' +
      '<p class="nx-sub">Что поощряем и учитываем в суждении.</p></div>' +
      NX.badge(String(r.greens.length), 'ok') + '</div>' +
    (r.greens.length
      ? '<div class="nx-stack nx-stack-12">' + r.greens.map(NX.flag).join('') + '</div>'
      : NX.note('Сигналы не зафиксированы.')) +
  '</div>' +
'</div>' +

'<div class="nx-split" style="margin-bottom:16px">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>4. Калибровка уверенности</h3>' +
      '<p class="nx-sub">Заявленная уверенность против фактического результата проверки.</p></div></div>' +
    (r.calibration && (r.calibration.predictions || []).length
      ? '<div class="nx-table-wrap"><table class="nx-table nx-compact"><thead><tr>' +
        '<th>Предсказание</th><th>Уверенность</th><th>Результат</th></tr></thead><tbody>' +
        r.calibration.predictions.map(function (p) {
          return '<tr><td class="nx-small">' + e(p.q) + '</td><td class="num">' + p.conf + '/5</td>' +
            '<td>' + (p.correct ? NX.badge('верное', 'ok') : NX.badge('неверное', 'bad')) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="nx-small nx-muted" style="margin-top:10px">' + e(r.calibration.gap) + '</p>'
      : NX.note(e((r.calibration && r.calibration.gap) || 'Калибровка не замерялась.'))) +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>5. Вопросы на собеседование</h3>' +
      '<p class="nx-sub">Приоритет: метрики 0–1 и неснятые флаги.</p></div>' +
      NX.badge('план беседы', 'info') + '</div>' +
    '<ol class="nx-small" style="padding-left:20px;color:var(--nx-ink-2)">' +
    (r.questions || []).map(function (q) { return '<li style="margin-bottom:7px">' + e(q) + '</li>'; }).join('') +
    '</ol>' +
  '</div>' +
'</div>' +

(r.transcript && r.transcript.length
  ? '<div class="nx-card nx-fade" style="margin-bottom:16px">' +
      '<div class="nx-card-head"><div><h3>Расшифровка сессии</h3>' +
        '<p class="nx-sub">Каждое утверждение перепроверяется по номеру щупа.</p></div>' +
        NX.badge('live', 'info') + '</div>' +
      '<div class="nx-table-wrap"><table class="nx-table nx-compact"><thead><tr>' +
        '<th>№</th><th>Метрика</th><th>Тип</th><th>Вопрос</th><th>Ответ студента</th><th>Балл</th><th>Автогрейд</th>' +
        '</tr></thead><tbody>' + r.transcript.map(function (a) {
          return '<tr><td class="num">' + a.no + '</td><td class="num">' + a.metric + '</td>' +
            '<td class="nx-small">' + e(a.kind) + '</td>' +
            '<td class="nx-small">' + e(UI.shorten(a.itemText, 90)) + '</td>' +
            '<td class="nx-small">' + e(UI.shorten(a.answer, 150)) + '</td>' +
            '<td class="num">' + a.score + '</td><td class="nx-small nx-muted">' + e(a.reason) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
    '</div>'
  : '') +

'<div class="nx-card nx-fade">' +
  '<div class="nx-card-head"><div><h3>6. Черновик суждения (редактирует преподаватель)</h3>' +
    '<p class="nx-sub">Ассистент предлагает формулировку; итоговая оценка всегда за человеком.</p></div>' +
    NX.badge('решение за вами', 'warn') + '</div>' +
  '<textarea id="judgement-input" style="min-height:110px">' + e(judgement) + '</textarea>' +
  '<div class="nx-row" style="margin-top:12px">' +
    '<button class="nx-btn nx-btn--primary" data-action="save-judgement" data-report="' + e(r.id) + '">Сохранить формулировку</button>' +
    '<button class="nx-btn" data-action="appeal" data-report="' + e(r.id) + '">Отметить: студент оспаривает</button>' +
    '<span class="nx-small nx-muted" id="judgement-status"></span>' +
  '</div>' +
  '<div style="margin-top:12px">' + NX.note('<strong>Гипотезы, а не вердикт.</strong> Красные флаги — приглашение задать вопрос. Все утверждения снабжены ссылкой на источник и могут быть перепроверены.', 'warn') + '</div>' +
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

  /* ---------- Дашборд группы ---------- */

  function statusBadge(state, projectId, report) {
    if (report && report.radar) return NX.badge('отчёт готов', 'ok');
    if (state.draft && state.draft.projectId === projectId) return NX.badge('сессия идёт', 'warn');
    return NX.badge('бриф не начат', 'muted');
  }

  function studentRows(state) {
    return SOA.PROJECTS.map(function (p) {
      var App = global.App;
      var r = App.report(p.id);
      var hasRadar = !!(r && r.radar);
      var avg = hasRadar ? UI.round1(UI.avg(r.radar)) : '—';
      var avgCol = hasRadar && avg <= 1 ? 'nx-rose' : hasRadar && avg < 2.5 ? 'nx-amber' : 'nx-mint';
      return '<tr>' +
        '<td><b>' + e(p.name) + '</b><br><span class="nx-small nx-muted">' + e(p.group) + '</span></td>' +
        '<td><span class="nx-small">' + e(p.direction) + '</span><br><span class="nx-small nx-muted">' +
          e(SOA.family(p.family).name) + '</span></td>' +
        '<td class="nx-center">' + (hasRadar ? UI.miniRadar(r.radar, 62) : '<span class="nx-muted">—</span>') + '</td>' +
        '<td class="num ' + (hasRadar ? avgCol : '') + '" style="font-weight:700">' + avg + '</td>' +
        '<td class="num">' + (hasRadar ? r.flags.length : '—') + '</td>' +
        '<td>' + statusBadge(state, p.id, r) + '</td>' +
        '<td><div class="nx-row">' +
          '<a class="nx-btn nx-btn--sm" href="#/report/' + p.id + '">Отчёт</a>' +
          '<a class="nx-btn nx-btn--sm nx-btn--ghost" href="#/session">Бриф</a>' +
        '</div></td>' +
        '</tr>';
    }).join('');
  }

  VIEWS.teacher = {
    title: 'Дашборд группы',
    render: function (params, state) {
      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:18px">' +
  '<div><h2 class="nx-mt0">Дашборд группы</h2>' +
    '<p class="nx-sub">' + e(SOA.PILOT.group) + ' · ' + e(SOA.PILOT.date) + '</p></div>' +
  '<div class="nx-row">' +
    '<a class="nx-btn nx-btn--sm" href="#/probes">Пул щупов и метрики</a>' +
    '<button class="nx-btn nx-btn--sm nx-btn--ghost" data-action="reset-all">Сбросить демо-данные</button>' +
  '</div>' +
'</div>' +

'<div class="nx-grid nx-grid-4" style="margin-bottom:18px">' +
  SOA.PILOT.kpi.slice(0, 4).map(function (k, i) { return NX.kpi(k.v, k.l, k.d, i === 2); }).join('') +
'</div>' +

'<div class="nx-card nx-fade" style="margin-bottom:18px">' +
  '<div class="nx-card-head"><div><h3>Студенты и готовность к собеседованию</h3>' +
    '<p class="nx-sub">Отчёт открывается с доказательствами; оценку выставляет преподаватель.</p></div>' +
    NX.badge(SOA.PROJECTS.length + ' проекта', 'muted') + '</div>' +
  '<div class="nx-table-wrap"><table class="nx-table"><thead><tr>' +
    '<th>Студент</th><th>Направление</th><th class="nx-center">Радар «ШОВ»</th><th>Средний</th><th>Флаги</th><th>Статус</th><th></th>' +
  '</tr></thead><tbody>' + studentRows(state) + '</tbody></table></div>' +
'</div>' +

'<div class="nx-split" style="margin-bottom:18px">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>Проверка флагов на собеседованиях</h3>' +
      '<p class="nx-sub">Критерий решения о правке: ≥ 70% флагов подтверждены или сняты проверкой.</p></div>' +
      NX.badge('76% ≥ 70%', 'ok') + '</div>' +
    '<div class="nx-table-wrap"><table class="nx-table nx-compact"><thead><tr>' +
      '<th>Студент</th><th>Флаг</th><th>Результат</th><th>Комментарий</th></tr></thead><tbody>' +
      SOA.PILOT.confirmedFlags.map(function (f) {
        var ok = f.result === 'подтверждён';
        return '<tr><td>' + e(f.student) + '</td><td class="nx-small">' + e(f.flag) + '</td>' +
          '<td>' + (ok ? NX.badge('подтверждён', 'bad') : NX.badge('снят', 'ok')) + '</td>' +
          '<td class="nx-small nx-muted">' + e(f.note) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
    '<div style="margin-top:12px">' + NX.note('<strong>Решение по пилоту.</strong> ' + e(SOA.PILOT.decision), 'ok') + '</div>' +
  '</div>' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>Гипотеза: сопоставимость направлений</h3>' +
        '<p class="nx-sub">Разброс внутри направления против межнаправленческого.</p></div></div>' +
      SOA.PILOT.directionSpread.map(function (d) {
        return '<div style="margin-bottom:12px">' + NX.meter(d.family, d.within, 1.2, '#8b5cf6') +
          '<div class="nx-small nx-muted" style="margin-top:4px">между направлениями: ' + d.between + ' · ' + e(d.note) + '</div></div>';
      }).join('') +
      '<p class="nx-small nx-muted nx-mb0">Если разброс внутри направления сопоставим с межнаправленческим — нормировка продуктового результата не нужна.</p>' +
    '</div>' +
    '<div class="nx-card nx-card--flat nx-fade">' +
      '<h4 class="nx-mt0">Обратная связь студентов</h4>' +
      '<div class="nx-row" style="gap:14px;align-items:center;margin-bottom:8px">' +
        NX.ring(4.2, 5, 84) +
        '<div><b>оценка полезности брифа</b><br><span class="nx-small nx-muted">' + e(SOA.PILOT.kpi[4].d) + '</span></div>' +
      '</div>' +
      NX.note('Вопросы опроса: понятно ли, зачем бриф; не воспринимается ли он как допрос; изменилось ли что-то в подготовке к защите.', 'info') +
    '</div>' +
  '</div>' +
'</div>' +

'<div class="nx-card nx-fade">' +
  '<div class="nx-card-head"><div><h3>Открытые вопросы пилота</h3>' +
    '<p class="nx-sub">Гипотезы, требующие проверки на следующей группе.</p></div>' +
    NX.badge('to verify', 'warn') + '</div>' +
  '<ul class="nx-small" style="padding-left:20px;color:var(--nx-ink-2)">' +
    SOA.OPEN_QUESTIONS.map(function (q) { return '<li style="margin-bottom:7px">' + e(q) + '</li>'; }).join('') +
  '</ul>' +
'</div>';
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

  /* ---------- Пул щупов и метрики ---------- */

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
    render: function () {
      var baseRows = SOA.BASE_PROBES.map(function (b) {
        var st = SOA.STAGES.filter(function (s) { return s.id === b.stage; })[0] || { title: b.stage };
        return '<tr><td class="nx-small">' + e(st.title) + '</td>' +
          '<td>' + NX.badge(TYPE_LABEL[b.type] || b.type, 'muted') + '</td>' +
          '<td class="num">' + NX.tag(b.metric) + '</td>' +
          '<td class="nx-small">' + e(b.text) + '</td></tr>';
      }).join('');

      var familyCards = SOA.FAMILIES.map(function (f) {
        return '<div class="nx-card nx-fade">' +
          '<div class="nx-card-head"><div><h3>' + e(f.name) + '</h3>' +
            '<p class="nx-sub">' + e(f.directions.join(' · ')) + '</p></div>' +
            NX.badge('доменный слой', 'info') + '</div>' +
          '<h4 style="margin-bottom:8px">Типовые места риска</h4>' +
          '<div class="nx-row" style="margin-bottom:12px">' + f.risks.map(function (r) {
            return NX.chip(r);
          }).join('') + '</div>' +
          '<h4 style="margin-bottom:8px">Щупы семейства</h4>' +
          '<ol class="nx-small" style="padding-left:20px;color:var(--nx-ink-2)">' +
            f.probes.map(function (p) { return '<li style="margin-bottom:6px">' + e(p) + '</li>'; }).join('') +
          '</ol></div>';
      }).join('');

      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:18px">' +
  '<div><h2 class="nx-mt0">Пул щупов: двухслойная конструкция</h2>' +
    '<p class="nx-sub">базовый слой ~60% + доменный ~40% · рандомизация 4–6 щупов на проект</p></div>' +
  '<a class="nx-btn" href="#/teacher">← Дашборд группы</a>' +
'</div>' +

'<div class="nx-grid nx-grid-3" style="margin-bottom:18px">' +
  '<div class="nx-card nx-card--tight nx-fade"><h4 class="nx-mt0">Базовый слой</h4>' +
    '<p class="nx-small nx-muted nx-mb0">Универсальные вопросы: объяснение решения своими словами, трассировка «требование → реализация», что проверил сам, что сломается при удалении модуля. Даёт сопоставимость по всему курсу.</p></div>' +
  '<div class="nx-card nx-tight nx-fade"><h4 class="nx-mt0">Доменный слой</h4>' +
    '<p class="nx-small nx-muted nx-mb0">Агент генерирует вопросы под систему по её семейству, адаптируя под код и декларацию конкретной работы.</p></div>' +
  '<div class="nx-card nx-tight nx-fade"><h4 class="nx-mt0">Рандомизация</h4>' +
    '<p class="nx-small nx-muted nx-mb0">Выбор N из пула с фиксированным форматом проверки: объясни · докажи кодом · покажи тест. Защита от заготовленных ответов.</p></div>' +
'</div>' +

'<div class="nx-card nx-fade" style="margin-bottom:18px">' +
  '<div class="nx-card-head"><div><h3>Базовый слой пула</h3>' +
    '<p class="nx-sub">Формулировки одинаковы для всех направлений.</p></div>' +
    NX.badge(SOA.BASE_PROBES.length + ' щупов', 'muted') + '</div>' +
  '<div class="nx-table-wrap"><table class="nx-table"><thead><tr>' +
    '<th>Этап</th><th>Тип</th><th>Метрика</th><th>Щуп</th></tr></thead><tbody>' + baseRows + '</tbody></table></div>' +
'</div>' +

'<h3 style="margin:22px 0 12px">Доменный слой по семействам направлений</h3>' +
'<div class="nx-grid nx-grid-2" style="margin-bottom:18px">' + familyCards + '</div>' +

'<div class="nx-split">' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>Единые метрики, разные продукты</h3>' +
      '<p class="nx-sub">Радар «ШОВ» и пороги «отлично» не зависят от направления.</p></div>' +
      NX.badge('единый инструмент') + '</div>' +
    UI.anchorTable([3, 3, 2, 3, 2, 2]) +
    '<div style="margin-top:12px">' + NX.note('<strong>Гипотеза для пилота.</strong> Сложность направлений неоднородна ' +
      '(цифровой двойник ≠ платформа записи), поэтому продуктовый результат корректнее сравнивать внутри направления. ' +
      'Проверяем на первой пробе: если разброс внутри направления сопоставим с межнаправленческим — нормировка не нужна.', 'warn') + '</div>' +
  '</div>' +
  '<div class="nx-card nx-fade">' +
    '<div class="nx-card-head"><div><h3>Машиночитаемая схема отчёта</h3>' +
      '<p class="nx-sub">Накопление метрик по курсу: динамика по студентам и по когорте.</p></div></div>' +
    '<div class="nx-code">' + e(REPORT_SCHEMA) + '</div>' +
    '<div style="margin-top:12px">' + NX.note('Решение человека хранится отдельно (<span class="nx-mono">human_decision</span>): ' +
      'ассистент никогда не перезаписывает суждение преподавателя.', 'info') + '</div>' +
  '</div>' +
'</div>';
    }
  };
})(window);

