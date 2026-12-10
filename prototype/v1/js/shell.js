/**
 * Версия 1 — «классика»: светлая тема, верхняя навигация.
 * Задаёт только оболочку; домен и логика лежат в shared/.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;

  SOA.SHELL = SOA.SHELL || {};
  SOA.SHELL.version = 'v1';
  SOA.SHELL.nav = [
    { route: '', label: 'Обзор' },
    { route: 'student', label: 'Студент' },
    { route: 'declaration', label: 'Декларация' },
    { route: 'session', label: 'Бриф' },
    { route: 'report', label: 'Отчёт' },
    { route: 'teacher', label: 'Преподаватель' },
    { route: 'probes', label: 'Пул щупов' }
  ];
})(window);
