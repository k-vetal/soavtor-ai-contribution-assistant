/**
 * Соавтор · v2 «nexra» — визуальный слой.
 * Переопределяет графические хелперы SOA.UI (радар, легенда, якорные шкалы, бейджи)
 * и добавляет набор компонентов NX для нового интерфейса.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;
  var e = UI.esc;

  /* Состояние v2 хранится отдельно от v1 */
  SOA.STORE_KEY = 'soavtor.prototype.v2';

  /* ---------- Радар «ШОВ» в неоновой подаче ---------- */

  function nxRadar(values, opts) {
    opts = opts || {};
    var size = opts.size || 240;
    var max = opts.max || 3;
    var withLabels = opts.labels !== false;
    var cx = size / 2, cy = size / 2;
    var R = size / 2 - (withLabels ? 34 : 8);
    var n = values.length;
    var i;
    var uid = 'nxg' + Math.random().toString(36).slice(2, 7);

    function ang(k) { return -Math.PI / 2 + k * 2 * Math.PI / n; }
    function pt(k, v) {
      var rr = R * (Math.max(0, Math.min(max, Number(v) || 0)) / max);
      return [cx + Math.cos(ang(k)) * rr, cy + Math.sin(ang(k)) * rr];
    }
    function polyPoints(vals) {
      var out = [];
      for (i = 0; i < n; i++) { var p = pt(i, vals[i]); out.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); }
      return out.join(' ');
    }

    var out = [];
    out.push('<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.55"/>' +
      '<stop offset="55%" stop-color="#6d5efc" stop-opacity="0.38"/>' +
      '<stop offset="100%" stop-color="#22d3ee" stop-opacity="0.5"/></linearGradient></defs>');

    for (var ring = max; ring >= 1; ring--) {
      var ringVals = [];
      for (i = 0; i < n; i++) ringVals.push(ring);
      out.push('<polygon points="' + polyPoints(ringVals) + '" fill="' +
        (ring === max ? 'rgba(255,255,255,0.015)' : 'none') + '" stroke="rgba(255,255,255,0.10)" stroke-width="1" ' +
        (ring === max ? '' : 'stroke-dasharray="3 5"') + '/>');
    }
    for (i = 0; i < n; i++) {
      var ap = pt(i, max);
      out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + ap[0].toFixed(1) + '" y2="' + ap[1].toFixed(1) +
        '" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>');
    }

    var dataPts = polyPoints(values);
    out.push('<polygon points="' + dataPts + '" fill="none" stroke="rgba(139,92,246,0.30)" stroke-width="7"/>');
    out.push('<polygon points="' + dataPts + '" fill="url(#' + uid + ')" stroke="#a78bfa" stroke-width="2"/>');

    for (i = 0; i < n; i++) {
      var d = pt(i, values[i]);
      var col = values[i] <= 1 ? '#fb7185' : values[i] < 2.5 ? '#fbbf24' : '#4ade80';
      out.push('<circle cx="' + d[0].toFixed(1) + '" cy="' + d[1].toFixed(1) + '" r="3.6" fill="' + col +
        '" stroke="#07080f" stroke-width="1.5"/>');
    }
    if (withLabels) {
      for (i = 0; i < n; i++) {
        var lp = pt(i, max + 0.58);
        out.push('<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" font-size="10" font-weight="700" ' +
          'font-family="Consolas, monospace" fill="#8e97b0" text-anchor="middle" dominant-baseline="middle">M' + (i + 1) + '</text>');
      }
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size +
      '" role="img" aria-label="Радар ШОВ">' + out.join('') + '</svg>';
  }

  /* ---------- Компоненты NX ---------- */

  var NX = {};

  NX.eyebrow = function (text) { return '<div class="nx-eyebrow">' + e(text) + '</div>'; };
  NX.badge = function (text, kind) { return '<span class="nx-badge' + (kind ? ' nx-badge--' + kind : '') + '">' + e(text) + '</span>'; };
  NX.tag = function (text) { return '<span class="nx-tag">' + e(text) + '</span>'; };
  NX.chip = function (label, value) {
    return '<span class="nx-chip">' + e(label) + (value ? ' <b>' + e(value) + '</b>' : '') + '</span>';
  };

  NX.kpi = function (value, label, hint, grad) {
    return '<div class="nx-card nx-card--tight nx-kpi">' +
      '<span class="nx-kpi-v' + (grad ? ' grad' : '') + '">' + e(value) + '</span>' +
      '<span class="nx-kpi-l">' + e(label) + '</span>' +
      (hint ? '<span class="nx-kpi-h">' + e(hint) + '</span>' : '') + '</div>';
  };

  NX.meter = function (label, value, max, color) {
    var pct = Math.max(0, Math.min(100, (Number(value) / (max || 3)) * 100));
    var col = color || (value <= 1 ? '#fb7185' : value < 2.5 ? '#fbbf24' : '#4ade80');
    return '<div class="nx-meter"><span class="nx-meter-l">' + e(label) + '</span>' +
      '<span class="nx-bar"><i style="width:' + pct.toFixed(0) + '%;background:' + col + '"></i></span>' +
      '<span class="nx-meter-v" style="color:' + col + '">' + UI.round1(value) + '</span></div>';
  };

  NX.progress = function (pct, mint) {
    return '<div class="nx-progress' + (mint ? ' mint' : '') + '"><span style="width:' +
      Math.max(0, Math.min(100, pct)).toFixed(0) + '%"></span></div>';
  };

  NX.orb = function (letter) { return '<span class="nx-orb">' + e(letter) + '</span>'; };

  NX.ring = function (value, max, size) {
    var s = size || 92;
    var maxv = max || 3;
    var pct = Math.max(0, Math.min(1, Number(value) / maxv));
    var r = s / 2 - 7;
    var c = 2 * Math.PI * r;
    var col = value <= 1 ? '#fb7185' : value < 2.5 ? '#fbbf24' : '#4ade80';
    return '<span class="nx-ring"><svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="6"/>' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="6" ' +
      'stroke-linecap="round" stroke-dasharray="' + (c * pct).toFixed(1) + ' ' + c.toFixed(1) + '" ' +
      'transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/></svg>' +
      '<span style="color:' + col + '">' + UI.round1(value) + '</span></span>';
  };

  NX.note = function (html, kind) {
    return '<div class="nx-note' + (kind ? ' nx-note--' + kind : '') + '">' + html + '</div>';
  };

  NX.flag = function (f) {
    var green = f.level !== 'red';
    return '<div class="nx-flag' + (green ? ' nx-flag--green' : '') + '">' +
      '<div class="nx-flag-t">' + (f.metric ? NX.tag(f.metric) : '') + e(f.title) + '</div>' +
      '<div class="nx-flag-e"><b>Основание:</b> ' + e(f.evidence) + '</div></div>';
  };

  /* ---------- Подмена визуальных хелперов на стиль v2 ---------- */

  UI.radar = nxRadar;
  UI.miniRadar = function (values, size) { return nxRadar(values, { size: size || 60, labels: false }); };

  UI.radarLegend = function (values) {
    return '<div class="nx-legend">' + SOA.METRICS.map(function (m, i) {
      return NX.meter(m.short, values[i], 3);
    }).join('') + '</div>';
  };

  UI.scorePill = function (v) {
    var kind = v <= 1 ? 'bad' : v < 2.5 ? 'warn' : 'ok';
    return NX.badge(UI.round1(v) + ' / 3', kind);
  };

  UI.anchorTable = function (values) {
    var rows = SOA.METRICS.map(function (m, i) {
      var v = Math.round(values[i]);
      var col = values[i] <= 1 ? 'nx-rose' : values[i] < 2.5 ? 'nx-amber' : 'nx-mint';
      return '<tr><td class="num">' + NX.tag(m.id) + '</td><td>' + e(m.short) + '</td>' +
        '<td class="num ' + col + '" style="font-weight:700">' + UI.round1(values[i]) + '</td>' +
        '<td class="nx-small nx-muted">' + e(m.anchors[v] || '') + '</td></tr>';
    });
    return '<div class="nx-table-wrap"><table class="nx-table nx-compact"><thead><tr>' +
      '<th>Метрика</th><th>Название</th><th>Балл</th><th>Ближайший якорь</th>' +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  };

  SOA.NX = NX;
})(window);

