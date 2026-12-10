/**
 * Соавтор — сессия брифа: секции 0–5, щупы, EiPE, калибровка, сборка отчёта.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var e = UI.esc;
  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  /* ---------- Секция 0: настройка сессии ---------- */

  function setupScreen(state) {
    var App = global.App;
    var p = App.currentProject();
    var fam = SOA.family(p.family);
    var items = SOA.buildSessionItems(p);
    var fragments = (p.modules || []).map(function (m, i) {
      return '<label class="radio-card"><input type="radio" name="frag" value="' + i + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><strong>' + e(m.name) + '</strong> · <span class="mono">' + e(m.path) + ', ' + e(m.lines) + '</span>' +
        (m.fixed ? ' · <span class="pill pill-warn">помечен в декларации</span>' : '') + '</span></label>';
    }).join('');

    return '' +
'<div class="row-between" style="margin-bottom:16px">' +
  '<div class="section-title"><h2>Секция 0 · настройка сессии</h2><span class="hint">≈ 2 минуты</span></div>' +
  SOA.projectSelect(p.id, 'switch-project') +
'</div>' +
'<div class="split">' +
  '<div class="card">' +
    '<div class="card-head"><div><h3>Что разбираем сегодня</h3>' +
      '<p class="card-sub">Ассистент берёт щупы по выбранному фрагменту и коду проекта, а не по общим вопросам.</p></div></div>' +
    '<div class="stack stack-8">' + fragments + '</div>' +
    '<div class="hr" style="margin:14px 0"></div>' +
    '<div class="grid grid-3">' +
      '<div class="kpi"><span class="v">' + e(p.aiast) + '</span><span class="l">уровень AIAS на задание</span></div>' +
      '<div class="kpi"><span class="v">' + items.length + '</span><span class="l">щупов в демо-сессии</span></div>' +
      '<div class="kpi"><span class="v">~17</span><span class="l">минут на прохождение</span></div>' +
    '</div>' +
    '<div class="note note-info" style="margin-top:14px">В проде агент выбирает 4–6 щупов из пула: базовый слой (~60%) + доменный по семейству «' +
      e(fam.name) + '» (~40%). Здесь для демонстрации проходится полный сценарий.</div>' +
    '<div class="row" style="margin-top:14px">' +
      '<button class="btn btn-primary btn-lg" data-action="start-session">Начать бриф →</button>' +
      '<a class="btn btn-lg" href="#/declaration">Сначала декларация</a>' +
    '</div>' +
  '</div>' +
  '<div class="card card-flat">' +
    '<h4 style="margin-top:0">Как устроена сессия</h4>' +
    '<ol class="list-tight">' +
      '<li><strong>Само-отчёт</strong> — что и зачем делал студент.</li>' +
      '<li><strong>Щуп</strong> — вопрос по конкретному фрагменту работы.</li>' +
      '<li><strong>Знаниевая проверка</strong> — предсказание поведения кода + калибровка уверенности.</li>' +
      '<li><strong>EiPE</strong> — объяснение фрагмента своими словами с автогрейдом.</li>' +
    '</ol>' +
    '<div class="note note-warn" style="margin-top:10px">Один вопрос за раз, без подвоха: ассистент не судит, а готовит суждение преподавателя.</div>' +
  '</div>' +
'</div>';
  }

  function stageBar(items, current, answers) {
    var stages = [];
    items.forEach(function (it) { if (stages.indexOf(it.stage) === -1) stages.push(it.stage); });
    var answeredStages = {};
    answers.forEach(function (a) { answeredStages[a.stage] = true; });
    return '<div class="session-stage-bar">' + stages.map(function (s) {
      var st = SOA.STAGES.filter(function (x) { return x.id === s; })[0];
      var cls = s === current ? 'now' : (answeredStages[s] && s !== current ? 'done' : '');
      return '<span class="s ' + cls + '">' + e(st ? st.title : s) + '</span>';
    }).join('') + '</div>';
  }

  function bubbleQuestion(a) {
    return '<div class="msg">' +
      '<span class="avatar">С</span>' +
      '<div class="bubble"><span class="small muted">щуп №' + a.no + ' · ' + e(a.kind) + ' · ' + a.metric + '</span><br>' +
      e(a.itemText) +
      (a.code ? '<div class="code" style="margin-top:8px">' + e(a.code) + '</div>' : '') +
      '</div></div>';
  }

  function bubbleAnswer(a) {
    var cls = UI.scoreClass(a.score);
    var pill = '<span class="pill ' + (cls === 'ok' ? 'pill-ok' : cls === 'warn' ? 'pill-warn' : 'pill-danger') + '">балл ' + a.score + '</span>';
    return '<div class="msg student">' +
      '<span class="avatar">Я</span>' +
      '<div class="bubble">' + e(a.answer) +
        '<span class="meta">' + pill + ' · автогрейд: ' + e(a.reason) +
        (a.conf != null ? ' · уверенность до ответа: ' + a.conf + '/5' : '') + '</span>' +
        (a.scenario ? '<div class="quote"><strong>Эталонное поведение:</strong> ' + e(a.scenario) + '</div>' : '') +
      '</div></div>';
  }

  function finishCard(draft) {
    return '<div class="card card-accent">' +
      '<div class="card-head"><div><h3>Сессия завершена</h3>' +
        '<p class="card-sub">Пройдено щупов: ' + draft.answers.length + '. Далее — анализ без студента и сборка отчёта.</p></div></div>' +
      '<div class="note note-info">Вторая фаза: агент считает радар «ШОВ», сверяет декларацию с коммитами, формирует флаги с доказательствами и вопросы для собеседования.</div>' +
      '<div class="row" style="margin-top:14px">' +
        '<button class="btn btn-primary btn-lg" data-action="finish">Сформировать отчёт →</button>' +
        '<button class="btn" data-action="reset-draft">Сбросить сессию</button>' +
      '</div>' +
    '</div>';
  }

  function currentCard(draft, item, idx, total) {
    var conf = draft.conf || 0;
    var confHtml = item.confidence
      ? '<div style="margin-top:12px"><div class="field">Уверенность до проверки (калибровка)' +
        '<div class="conf-scale">' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button data-action="confidence" data-conf="' + n + '" class="' + (conf === n ? 'on' : '') + '">' + n + '</button>';
        }).join('') + '</div></div>' +
        (conf >= 4 ? '<p class="small muted" style="margin:6px 0 0">Уверенность ' + conf + '/5: если ответ окажется неверным, это станет флагом калибровки.</p>' : '') +
        '</div>'
      : '';

    return '<div class="card card-accent">' +
      '<div class="card-head"><div><h4 style="margin:0">Вопрос ' + (idx + 1) + ' из ' + total + '</h4>' +
        '<p class="card-sub">' + e(item.kind) + ' · метрика ' + item.metric + ' · этап «' +
        e((SOA.STAGES.filter(function (s) { return s.id === item.stage; })[0] || {}).title || '') + '»</p></div>' +
        '<span class="tag-metric">' + item.metric + '</span></div>' +
      '<p style="font-size:15px">' + e(item.text) + '</p>' +
      (item.code ? '<div class="code">' + e(item.code) + '</div>' : '') +
      '<div class="note" style="margin:12px 0">' + e(item.hint) + '</div>' +
      '<div class="answer-box">' +
        '<label class="field">Ваш ответ (опирайтесь на конкретный фрагмент работы)' +
          '<textarea id="answer-input" placeholder="Своими словами: что делает фрагмент, почему выбрано решение, где это видно в коде или коммите…"></textarea>' +
        '</label>' +
        '<div class="row" style="margin-top:8px">' +
          (item.chips || []).map(function (c) {
            return '<button class="chip-btn" data-action="chip" data-text="' + e(c) + '">' + e(c) + '</button>';
          }).join('') +
        '</div>' +
        confHtml +
        '<div class="row" style="margin-top:14px">' +
          '<button class="btn btn-primary" data-action="answer">Ответить →</button>' +
          '<button class="btn btn-sm" data-action="demo-answer" title="Демонстрация: подставить реалистичный ответ студента">подставить демо-ответ</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function sidePanel(draft, items) {
    var answered = draft.answers;
    var radar = SOA.METRICS.map(function (m) {
      var list = answered.filter(function (a) { return a.metric === m.id; });
      if (!list.length) return 0;
      return UI.round1(UI.avg(list.map(function (a) { return a.score; })));
    });
    var pct = Math.round((answered.length / items.length) * 100);

    return '<div class="session-side">' +
      '<div class="card card-tight">' +
        '<h4 style="margin-top:0">Прогресс сессии</h4>' +
        '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
        '<div class="row-between small muted" style="margin-top:6px"><span>щупов: ' + answered.length + ' / ' + items.length + '</span><span>' + pct + '%</span></div>' +
      '</div>' +
      '<div class="card card-tight">' +
        '<h4 style="margin-top:0">Радар на лету</h4>' +
        '<div class="center">' + UI.radar(radar, { size: 168 }) + '</div>' +
        '<p class="small muted center mb-0">Предварительные баллы по пройденным щупам. В отчёт уходят средние по метрикам.</p>' +
      '</div>' +
      '<div class="card card-tight">' +
        '<h4 style="margin-top:0">Протокол сессии</h4>' +
        '<div class="stack stack-8">' + items.map(function (it, i) {
          var a = answered[i];
          return '<div class="row small" style="gap:6px"><span class="tag-metric">' + (i + 1) + '</span>' +
            '<span class="' + (a ? '' : 'muted') + '">' + e(UI.shorten(it.text, 56)) + '</span>' +
            (a ? '<span class="spacer"></span><strong>' + a.score + '</strong>' : '') + '</div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="card card-tight card-flat">' +
        '<p class="small muted mb-0">Оценки в сессии не выставляются: студент видит только свои баллы, уверенность и эталонные ответы. Отчёт формируется после завершения.</p>' +
      '</div>' +
    '</div>';
  }

  VIEWS.session = {
    title: 'Бриф с ассистентом',
    render: function (params, state) {
      var App = global.App;
      if (!state.draft || state.draft.projectId !== App.currentProject().id) {
        return setupScreen(state);
      }

      var draft = state.draft;
      var p = App.project(draft.projectId);
      var items = SOA.buildSessionItems(p);
      var idx = draft.idx;
      var item = items[idx];
      var currentStage = item ? item.stage : 'reflect';

      var chatHtml = draft.answers.map(function (a) {
        return bubbleQuestion(a) + bubbleAnswer(a);
      }).join('');

      var intro = '<div class="msg"><span class="avatar">С</span><div class="bubble">' +
        'Сессия по проекту «' + e(p.product) + '» (' + e(p.direction) + '). Уровень ИИ на задание: ' + e(p.aiast) + '.' +
        '<div class="followup">Правила: отвечайте своими словами и по возможности называйте файл, строки или коммит. ' +
        'Ваши баллы и эталонные ответы видны сразу — оценку по итогам ставит преподаватель, а не ассистент.</div>' +
        '</div></div>';

      return '' +
'<div class="row-between" style="margin-bottom:14px">' +
  '<div class="section-title"><h2>Бриф с ассистентом</h2><span class="hint">' + e(p.name) + ' · ' + e(p.direction) + '</span></div>' +
  '<div class="row">' +
    '<span class="chip">AIAS: <strong>' + e(p.aiast) + '</strong></span>' +
    '<span class="chip">семейство: ' + e(SOA.family(p.family).name) + '</span>' +
    '<button class="btn btn-sm" data-action="reset-draft">Прервать сессию</button>' +
  '</div>' +
'</div>' +
stageBar(items, currentStage, draft.answers) +
'<div class="session-shell">' +
  '<div class="chat">' + intro + chatHtml + '</div>' +
  (item ? currentCard(draft, item, idx, items.length) : finishCard(draft)) +
  sidePanel(draft, items) +
'</div>';
    },
    mount: function () {
      var App = global.App;
      var app = document.getElementById('app');
      if (!app) return;

      app.addEventListener('change', function (ev) {
        if (ev.target.id === 'project-picker') App.switchProject(ev.target.value);
      });

      app.addEventListener('click', function (ev) {
        var t = ev.target.closest ? ev.target.closest('[data-action]') : null;
        if (!t) return;
        var action = t.getAttribute('data-action');
        var input = document.getElementById('answer-input');

        if (action === 'start-session') {
          var frag = document.querySelector('input[name="frag"]:checked');
          App.startSession(frag ? Number(frag.value) : 0);
        } else if (action === 'chip') {
          if (input) {
            input.value = (input.value ? input.value.replace(/\s*$/, '') + ' ' : '') + t.getAttribute('data-text') + '.';
            input.focus();
          }
        } else if (action === 'confidence') {
          App.setConfidence(Number(t.getAttribute('data-conf')));
        } else if (action === 'demo-answer') {
          var draft = App.state.draft;
          var items = SOA.buildSessionItems(App.project(draft.projectId));
          if (input && items[draft.idx] && items[draft.idx].demo) {
            input.value = items[draft.idx].demo;
            input.focus();
          }
        } else if (action === 'answer') {
          App.answerCurrent(input ? input.value : '');
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        } else if (action === 'finish') {
          App.finishSession();
        } else if (action === 'reset-draft') {
          App.resetDraft();
        }
      });
    }
  };

})(window);
