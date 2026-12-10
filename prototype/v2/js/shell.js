/**
 * Версия 2 «nexra» — оболочка: сайдбар-рейл, топбар с контекстом, действия страницы.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var e = SOA.UI.esc;

  var ICONS = {
    '': '◈',
    student: '◍',
    declaration: '▤',
    session: '⚡',
    report: '▦',
    teacher: '◉',
    probes: '⌗'
  };

  var SHELL = SOA.SHELL = SOA.SHELL || {};
  SHELL.version = 'v2';
  SHELL.hostId = 'app';
  SHELL.navId = 'nx-nav';
  SHELL.nav = [
    { route: '', label: 'Обзор' },
    { route: 'student', label: 'Кабинет студента' },
    { route: 'declaration', label: 'Декларация ИИ' },
    { route: 'session', label: 'Бриф' },
    { route: 'report', label: 'Отчёт брифа' },
    { route: 'teacher', label: 'Дашборд группы' },
    { route: 'probes', label: 'Пул щупов' }
  ];

  SHELL.renderNav = function (active) {
    var nav = document.getElementById('nx-nav');
    if (!nav) return;
    nav.innerHTML = SHELL.nav.map(function (n) {
      var isActive = (active === 'landing' && n.route === '') || n.route === active;
      return '<a class="nx-nav-item' + (isActive ? ' active' : '') + '" href="#/' + n.route + '">' +
        '<span class="nx-ico">' + (ICONS[n.route] || '•') + '</span>' +
        '<span>' + e(n.label) + '</span>' +
        (isActive ? '<span class="nx-count">активно</span>' : '') + '</a>';
    }).join('');
  };

  SHELL.afterRender = function (parsed) {
    var crumbs = document.getElementById('nx-crumbs');
    var actions = document.getElementById('nx-actions');
    var App = global.App;
    var project = App ? App.currentProject() : null;

    if (crumbs) {
      var label = (SHELL.nav.filter(function (n) { return n.route === (parsed.name === 'landing' ? '' : parsed.name); })[0] || {}).label || 'обзор';
      crumbs.textContent = 'соавтор / ' + label.toLowerCase() +
        (project ? ' · ' + project.direction : '');
    }

    if (!actions) return;
    var state = App ? App.state : null;
    var report = project && state ? state.sessionFor(project.id) : null;
    var liveBadge = state && state.draft
      ? '<span class="nx-badge nx-badge--warn">сессия идёт</span>'
      : (report ? '<span class="nx-badge nx-badge--ok">отчёт готов</span>'
                : '<span class="nx-badge nx-badge--muted">демо-данные</span>');

    actions.innerHTML =
      (project ? '<span class="nx-chip">' + e(project.name) + ' · <b>' + e(project.aiast) + '</b></span>' : '') +
      liveBadge +
      '<a class="nx-btn nx-btn--sm' + (parsed.name === 'session' ? '' : ' nx-btn--primary') + '" href="#/session">' +
      (report ? 'пересдать бриф' : 'начать бриф') + '</a>';
  };
})(window);
