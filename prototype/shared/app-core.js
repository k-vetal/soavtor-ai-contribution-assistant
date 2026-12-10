/**
 * Соавтор — ядро прототипа: состояние, роутер, API приложения.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;

  /* ---------- Оболочка версии ----------
   * Навигацию и дополнительные эффекты задаёт файл <version>/js/shell.js,
   * который подключается ДО этого скрипта. Здесь только значения по умолчанию.
   */
  SOA.SHELL = SOA.SHELL || {};
  SOA.SHELL.hostId = SOA.SHELL.hostId || 'app';
  SOA.SHELL.navId = SOA.SHELL.navId || 'nav';
  SOA.SHELL.renderNav = SOA.SHELL.renderNav || null;
  SOA.SHELL.afterRender = SOA.SHELL.afterRender || null;
  if (!SOA.SHELL.nav || !SOA.SHELL.nav.length) {
    SOA.SHELL.nav = [
      { route: '', label: 'Обзор' },
      { route: 'student', label: 'Студент' },
      { route: 'declaration', label: 'Декларация' },
      { route: 'session', label: 'Бриф' },
      { route: 'report', label: 'Отчёт' },
      { route: 'teacher', label: 'Преподаватель' },
      { route: 'probes', label: 'Пул щупов' }
    ];
  }

  function defaultState() {
    return {
      currentProjectId: 'anna',
      draft: null,
      sessions: [],
      declarations: {},
      checklist: {},
      aiast: {},
      judgements: {}
    };
  }

  function attachMethods(st) {
    st.sessionFor = function (projectId) {
      for (var i = 0; i < this.sessions.length; i++) {
        if (this.sessions[i].projectId === projectId) return this.sessions[i];
      }
      return null;
    };
    return st;
  }

  function mergeState(saved) {
    var st = defaultState();
    if (saved) {
      Object.keys(st).forEach(function (k) {
        if (saved[k] !== undefined) st[k] = saved[k];
      });
    }
    return attachMethods(st);
  }

  var state = mergeState(SOA.store.load());

  function save() { SOA.store.save(state); }

  var App = {
    state: state,
    save: save,

    project: function (id) {
      for (var i = 0; i < SOA.PROJECTS.length; i++) {
        if (SOA.PROJECTS[i].id === id) return SOA.PROJECTS[i];
      }
      return null;
    },

    currentProject: function () {
      return App.project(state.currentProjectId) || SOA.PROJECTS[0];
    },

    switchProject: function (id) {
      state.currentProjectId = id;
      if (state.draft && state.draft.projectId !== id) state.draft = null;
      save();
      App.render();
    },

    /* ---------- Декларация и само-ревью ---------- */

    declarationFor: function (projectId) {
      if (!state.declarations[projectId]) {
        var p = App.project(projectId);
        state.declarations[projectId] = JSON.parse(JSON.stringify((p && p.declarations) || []));
        save();
      }
      return state.declarations[projectId];
    },

    checklistFor: function (projectId) {
      var arr = state.checklist[projectId];
      if (!arr) {
        arr = SOA.SELF_CHECK.map(function (_, i) {
          return projectId === 'anna' ? i < 6 : false;
        });
        state.checklist[projectId] = arr;
        save();
      }
      return arr;
    },

    updateDeclRow: function (idx, field, value, silent) {
      var rows = App.declarationFor(state.currentProjectId);
      if (!rows[idx]) return;
      rows[idx][field] = field === 'confidence' ? Number(value) : value;
      save();
      if (!silent) App.render();
    },

    addDeclRow: function () {
      App.declarationFor(state.currentProjectId)
        .push({ stage: 'Реализация', fragment: '', role: 'Не участвовал', self: '', verified: '', confidence: 3 });
      save();
      App.render();
    },

    delDeclRow: function (idx) {
      App.declarationFor(state.currentProjectId).splice(idx, 1);
      save();
      App.render();
    },

    resetDeclaration: function () {
      delete state.declarations[state.currentProjectId];
      delete state.checklist[state.currentProjectId];
      save();
      App.render();
    },

    toggleCheck: function (idx, checked) {
      App.checklistFor(state.currentProjectId)[idx] = !!checked;
      save();
      App.render();
    },

    setAiast: function (level) {
      state.aiast[state.currentProjectId] = level;
      save();
      App.render();
    },

    /* ---------- Сессия брифа ---------- */

    startSession: function (fragmentIdx) {
      state.draft = {
        projectId: state.currentProjectId,
        fragment: fragmentIdx || 0,
        idx: 0,
        answers: [],
        conf: null,
        startedAt: Date.now()
      };
      save();
      location.hash = '#/session';
      App.render();
    },

    setConfidence: function (n) {
      if (!state.draft) return;
      state.draft.conf = n;
      save();
      App.render();
    },

    answerCurrent: function (text) {
      var draft = state.draft;
      if (!draft) return;
      var items = SOA.buildSessionItems(App.project(draft.projectId));
      var item = items[draft.idx];
      if (!item) return;

      var grade = SOA.autograde(item, text);
      draft.answers.push({
        no: draft.idx + 1,
        stage: item.stage,
        metric: item.metric,
        type: item.type,
        kind: item.kind,
        itemText: item.text,
        code: item.code || null,
        scenario: item.type === 'know' ? item.scenario : null,
        answer: text,
        score: grade.score,
        reason: grade.reason,
        hits: grade.hits,
        conf: item.confidence ? (draft.conf || null) : null
      });
      draft.idx += 1;
      draft.conf = null;
      save();
      App.render();
    },

    finishSession: function () {
      var draft = state.draft;
      if (!draft) return;
      var minutes = Math.max(1, Math.round((Date.now() - draft.startedAt) / 60000));
      var session = {
        projectId: draft.projectId,
        answers: draft.answers,
        duration: minutes + ' мин',
        date: new Date().toLocaleDateString('ru-RU')
      };
      state.sessions = state.sessions.filter(function (s) { return s.projectId !== draft.projectId; });
      state.sessions.push(session);
      state.draft = null;
      save();
      location.hash = '#/report/' + session.projectId;
      App.render();
    },

    resetDraft: function () {
      state.draft = null;
      save();
      App.render();
    },

    /* ---------- Отчёт ---------- */

    report: function (id) {
      var projectId = id || state.currentProjectId;
      var p = App.project(projectId);
      if (!p) return null;
      return SOA.buildReport(p, state.sessionFor(projectId));
    },

    setJudgement: function (id, text) {
      state.judgements[id] = text;
      save();
    },

    resetAll: function () {
      SOA.store.reset();
      state = mergeState(null);
      App.state = state;
      save();
      location.hash = '#/teacher';
      App.render();
    },

    go: function (hash) { location.hash = hash; },

  };

  /* ---------- Роутер ---------- */

  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (!parts.length) return { name: 'landing', params: {} };
    var known = ['student', 'declaration', 'session', 'report', 'teacher', 'probes'];
    if (known.indexOf(parts[0]) === -1) return { name: 'landing', params: {} };
    return { name: parts[0], params: { id: parts[1] || null } };
  }

  function renderNav(active) {
    if (typeof SOA.SHELL.renderNav === 'function') {
      SOA.SHELL.renderNav(active);
      return;
    }
    var nav = document.getElementById(SOA.SHELL.navId);
    if (!nav) return;
    nav.innerHTML = SOA.SHELL.nav.map(function (n) {
      var isActive = (active === 'landing' && n.route === '') || n.route === active;
      return '<a href="#/' + n.route + '" class="' + (isActive ? 'active' : '') + '">' + n.label + '</a>';
    }).join('');
  }

  App.render = function () {
    var parsed = parseHash();
    var view = SOA.VIEWS[parsed.name] || SOA.VIEWS.landing;

    /* Пересоздаём host-узел: снимаем слушатели предыдущего экрана,
       иначе обработчики накапливались бы при каждом переходе. */
    var host = document.getElementById(SOA.SHELL.hostId);
    var fresh = host.cloneNode(false);
    if (host.parentNode && typeof host.parentNode.replaceChild === 'function') {
      host.parentNode.replaceChild(fresh, host);
    }

    fresh.innerHTML = view.render(parsed.params, state);
    document.body.setAttribute('data-route', parsed.name);
    if (typeof view.mount === 'function') view.mount(parsed.params, state);
    renderNav(parsed.name);
    if (typeof SOA.SHELL.afterRender === 'function') SOA.SHELL.afterRender(parsed);
    global.scrollTo(0, 0);
  };

  global.App = App;

  global.addEventListener('hashchange', function () { App.render(); });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { App.render(); });
  } else {
    App.render();
  }
})(window);

