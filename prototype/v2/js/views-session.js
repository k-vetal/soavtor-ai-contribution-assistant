/**
 * Соавтор · v2 «nexra» — сессия брифа: секция 0, чат с агентом, щупы, калибровка.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var NX = SOA.NX;
  var e = UI.esc;
  var VIEWS = SOA.VIEWS = SOA.VIEWS || {};

  function stageTitle(id) {
    var st = SOA.STAGES.filter(function (s) { return s.id === id; })[0];
    return st ? st.title : id;
  }

  function stagePills(items, current, answers) {
    var order = [];
    items.forEach(function (it) { if (order.indexOf(it.stage) === -1) order.push(it.stage); });
    var done = {};
    answers.forEach(function (a) { done[a.stage] = true; });
    return '<div class="nx-stage-pills">' + order.map(function (s) {
      var cls = s === current ? 'now' : (done[s] ? 'done' : '');
      return '<span class="s ' + cls + '">' + e(stageTitle(s)) + '</span>';
    }).join('') + '</div>';
  }

  /* ---------- Секция 0: настройка ---------- */

  function setupScreen() {
    var App = global.App;
    var p = App.currentProject();
    var fam = SOA.family(p.family);
    var items = SOA.buildSessionItems(p);

    var fragments = (p.modules || []).map(function (m, i) {
      return '<label class="nx-radio-card' + (i === 0 ? ' active' : '') + '">' +
        '<input type="radio" name="frag" value="' + i + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><b>' + e(m.name) + '</b> · <span class="nx-mono nx-muted">' + e(m.path) + ', ' + e(m.lines) + '</span>' +
        (m.fixed ? ' · ' + NX.badge('в декларации', 'warn') : '') + '</span></label>';
    }).join('');

    return '' +
'<div class="nx-between nx-fade" style="margin-bottom:18px">' +
  '<div><h2 class="nx-mt0">Секция 0 · настройка сессии</h2>' +
    '<p class="nx-sub">≈ 2 минуты · выберите фрагмент, по которому пойдёт разбор</p></div>' +
  SOA.projectSelect(p.id, 'switch-project') +
'</div>' +

'<div class="nx-split">' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-fade">' +
      '<div class="nx-card-head"><div><h3>Что разбираем сегодня</h3>' +
        '<p class="nx-sub">Ассистент берёт щупы по выбранному фрагменту и коду проекта, а не по общим вопросам.</p></div>' +
        NX.badge('секция 0', 'muted') + '</div>' +
      '<div class="nx-stack nx-stack-8">' + fragments + '</div>' +
      '<hr class="nx-hr">' +
      '<div class="nx-grid nx-grid-3">' +
        NX.kpi(p.aiast, 'уровень AIAS на задание', 'объявлен преподавателем') +
        NX.kpi(String(items.length), 'щупов в демо-сессии', 'в проде — 4–6 из пула') +
        NX.kpi('~17', 'минут на прохождение', 'одна сессия без прерываний') +
      '</div>' +
      '<div style="margin-top:14px">' + NX.note('В проде агент выбирает щупы из пула: базовый слой (~60%) + доменный по семейству «' +
        e(fam.name) + '» (~40%), адаптируя их под ваш код и декларацию. Здесь для демонстрации проходится полный сценарий.', 'info') + '</div>' +
      '<div class="nx-row" style="margin-top:16px">' +
        '<button class="nx-btn nx-btn--primary nx-btn--lg" data-action="start-session">Начать бриф →</button>' +
        '<a class="nx-btn nx-btn--lg" href="#/declaration">Сначала декларация</a>' +
      '</div>' +
    '</div>' +
  '</div>' +

  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-card nx-card--flat nx-fade">' +
      '<h4 class="nx-mt0">Как устроена сессия</h4>' +
      '<div class="nx-stack nx-stack-12">' +
        '<div><span class="nx-tag">01</span> <b>Само-отчёт</b><br><span class="nx-small nx-muted">что и зачем делал студент</span></div>' +
        '<div><span class="nx-tag">02</span> <b>Щуп</b><br><span class="nx-small nx-muted">вопрос по конкретному фрагменту работы</span></div>' +
        '<div><span class="nx-tag">03</span> <b>Знаниевая проверка</b><br><span class="nx-small nx-muted">предсказание поведения кода + калибровка</span></div>' +
        '<div><span class="nx-tag">04</span> <b>EiPE</b><br><span class="nx-small nx-muted">объяснение фрагмента своими словами</span></div>' +
      '</div>' +
      '<hr class="nx-hr">' +
      NX.note('Один вопрос за раз, без подвоха: ассистент не судит, а готовит суждение преподавателя.', 'warn') +
    '</div>' +
  '</div>' +
'</div>';
  }

  /* ---------- Чат ---------- */

  function agentBubble(a) {
    return '<div class="nx-msg nx-fade">' + NX.orb('С') +
      '<div class="nx-bubble">' +
        '<div class="nx-meta">щуп №' + a.no + ' · ' + e(a.kind) + ' · ' + a.metric + '</div>' +
        '<div style="margin-top:6px">' + e(a.itemText) + '</div>' +
        (a.code ? '<div class="nx-code" style="margin-top:10px">' + e(a.code) + '</div>' : '') +
      '</div></div>';
  }

  function myBubble(a) {
    var kind = a.score <= 1 ? 'bad' : a.score < 2.5 ? 'warn' : 'ok';
    return '<div class="nx-msg nx-msg--me nx-fade">' + NX.orb('Я') +
      '<div class="nx-bubble">' +
        '<div>' + e(a.answer) + '</div>' +
        '<div class="nx-meta">' + NX.badge('балл ' + a.score, kind) +
          '<span>автогрейд: ' + e(a.reason) + '</span>' +
          (a.conf != null ? '<span>уверенность ' + a.conf + '/5</span>' : '') + '</div>' +
        (a.scenario ? '<div class="nx-quote"><b>Эталонное поведение:</b> ' + e(a.scenario) + '</div>' : '') +
      '</div></div>';
  }

  function questionCard(draft, item, idx, total) {
    var conf = draft.conf || 0;
    var confHtml = item.confidence
      ? '<div class="nx-field" style="margin-top:12px">Уверенность до проверки (калибровка)' +
        '<div class="nx-conf">' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button data-action="confidence" data-conf="' + n + '" class="' + (conf === n ? 'on' : '') + '">' + n + '</button>';
        }).join('') + '</div>' +
        (conf >= 4 ? '<span class="nx-small nx-amber">Уверенность ' + conf + '/5: неверный ответ станет флагом калибровки.</span>' : '') +
        '</div>'
      : '';

    return '<div class="nx-card nx-card--accent nx-fade">' +
      '<div class="nx-card-head"><div><h4 class="nx-mt0">Вопрос ' + (idx + 1) + ' из ' + total + '</h4>' +
        '<p class="nx-sub">' + e(item.kind) + ' · метрика ' + item.metric + ' · этап «' + e(stageTitle(item.stage)) + '»</p></div>' +
        NX.tag(item.metric) + '</div>' +
      '<p style="font-size:15.5px">' + e(item.text) + '</p>' +
      (item.code ? '<div class="nx-code">' + e(item.code) + '</div>' : '') +
      '<div style="margin:12px 0">' + NX.note(e(item.hint)) + '</div>' +
      '<div class="nx-answer">' +
        '<label class="nx-field">Ваш ответ (опирайтесь на конкретный фрагмент работы)' +
          '<textarea id="answer-input" placeholder="Своими словами: что делает фрагмент, почему выбрано решение, где это видно в коде или коммите…"></textarea>' +
        '</label>' +
        '<div class="nx-row" style="margin-top:10px">' +
          (item.chips || []).map(function (c) {
            return '<button class="nx-chip-btn" data-action="chip" data-text="' + e(c) + '">' + e(c) + '</button>';
          }).join('') +
        '</div>' +
        confHtml +
        '<div class="nx-row" style="margin-top:16px">' +
          '<button class="nx-btn nx-btn--primary" data-action="answer">Ответить →</button>' +
          '<button class="nx-btn nx-btn--sm nx-btn--ghost" data-action="demo-answer" title="Демонстрация прототипа">подставить демо-ответ</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function finishCard(draft) {
    return '<div class="nx-card nx-card--accent nx-fade">' +
      '<div class="nx-card-head"><div><h3>Сессия завершена</h3>' +
        '<p class="nx-sub">Пройдено щупов: ' + draft.answers.length + '. Далее — анализ без студента.</p></div>' +
        NX.badge('готово к отчёту', 'ok') + '</div>' +
      NX.note('Вторая фаза: агент считает радар «ШОВ», сверяет декларацию с коммитами, формирует флаги ' +
        'с доказательствами и вопросы для собеседования.', 'info') +
      '<div class="nx-row" style="margin-top:16px">' +
        '<button class="nx-btn nx-btn--primary nx-btn--lg" data-action="finish">Сформировать отчёт →</button>' +
        '<button class="nx-btn" data-action="reset-draft">Сбросить сессию</button>' +
      '</div>' +
    '</div>';
  }

  function rail(draft, items) {
    var answered = draft.answers;
    var radar = SOA.METRICS.map(function (m) {
      var list = answered.filter(function (a) { return a.metric === m.id; });
      return list.length ? UI.round1(UI.avg(list.map(function (a) { return a.score; }))) : 0;
    });
    var pct = Math.round((answered.length / items.length) * 100);
    var avg = answered.length ? UI.round1(UI.avg(answered.map(function (a) { return a.score; }))) : 0;

    return '<div class="nx-rail">' +
      '<div class="nx-card nx-card--tight">' +
        '<div class="nx-card-head" style="margin-bottom:8px"><h4 class="nx-mt0">Прогресс</h4>' +
          '<span class="nx-kpi-h">' + pct + '%</span></div>' +
        NX.progress(pct) +
        '<div class="nx-between nx-small nx-muted" style="margin-top:8px">' +
          '<span>щупов: ' + answered.length + ' / ' + items.length + '</span>' +
          '<span>средний балл: ' + avg + '</span></div>' +
      '</div>' +
      '<div class="nx-card nx-card--tight">' +
        '<h4 class="nx-mt0">Радар на лету</h4>' +
        '<div class="nx-center">' + UI.radar(radar, { size: 168 }) + '</div>' +
        '<p class="nx-small nx-muted nx-center nx-mb0">Предварительные баллы по пройденным щупам; в отчёт уходят средние по метрикам.</p>' +
      '</div>' +
      '<div class="nx-card nx-card--tight">' +
        '<h4 class="nx-mt0">Протокол сессии</h4>' +
        '<div class="nx-stack nx-stack-8">' + items.map(function (it, i) {
          var a = answered[i];
          return '<div class="nx-row nx-small" style="gap:6px">' + NX.tag(String(i + 1)) +
            '<span class="' + (a ? '' : 'nx-muted') + '" style="flex:1 1 auto">' + e(UI.shorten(it.text, 54)) + '</span>' +
            (a ? '<b class="nx-mono">' + a.score + '</b>' : '') + '</div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="nx-card nx-card--tight nx-card--flat">' +
        NX.note('Оценки в сессии не выставляются: студент видит только баллы, уверенность и эталонные ответы.', 'warn') +
      '</div>' +
    '</div>';
  }

  /* ---------- Представление сессии ---------- */

  VIEWS.session = {
    title: 'Бриф',
    render: function (params, state) {
      var App = global.App;
      if (!state.draft || state.draft.projectId !== App.currentProject().id) return setupScreen();

      var draft = state.draft;
      var p = App.project(draft.projectId);
      var items = SOA.buildSessionItems(p);
      var idx = draft.idx;
      var item = items[idx];
      var currentStage = item ? item.stage : 'reflect';

      var intro = '<div class="nx-msg nx-fade">' + NX.orb('С') +
        '<div class="nx-bubble">Сессия по проекту «' + e(p.product) + '» (' + e(p.direction) + '). ' +
        'Уровень ИИ на задание: ' + e(p.aiast) + '.' +
        '<div class="nx-followup">Отвечайте своими словами и ссылайтесь на артефакты: файл, строки, коммит. ' +
        'Баллы и эталонные ответы видны сразу — оценку по итогам ставит преподаватель, а не ассистент.' +
        '<div class="nx-typing" style="margin-top:8px"><i></i><i></i><i></i></div>' +
        '</div></div></div>';

      return '' +
'<div class="nx-between nx-fade" style="margin-bottom:14px">' +
  '<div><h2 class="nx-mt0">Бриф с ассистентом</h2>' +
    '<p class="nx-sub">' + e(p.name) + ' · ' + e(p.direction) + ' · ' + e(SOA.family(p.family).name) + '</p></div>' +
  '<div class="nx-row">' +
    NX.chip('AIAS', p.aiast) +
    NX.chip('щупов', String(items.length)) +
    '<button class="nx-btn nx-btn--sm nx-btn--ghost" data-action="reset-draft">Прервать сессию</button>' +
  '</div>' +
'</div>' +
stagePills(items, currentStage, draft.answers) +
'<div class="nx-session" style="margin-top:16px">' +
  '<div class="nx-stack nx-stack-16">' +
    '<div class="nx-chat">' + intro + draft.answers.map(function (a) { return agentBubble(a) + myBubble(a); }).join('') + '</div>' +
    (item ? questionCard(draft, item, idx, items.length) : finishCard(draft)) +
  '</div>' +
  rail(draft, items) +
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
            input.value = (input.value ? input.value.trim() + ' ' : '') + t.getAttribute('data-text') + '.';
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
          global.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        } else if (action === 'finish') {
          App.finishSession();
        } else if (action === 'reset-draft') {
          App.resetDraft();
        }
      });
    }
  };
})(window);
