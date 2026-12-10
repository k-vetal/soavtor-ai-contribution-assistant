/**
 * Соавтор — UI-хелперы: радар «ШОВ», разметка, локальное хранилище, сборка отчёта.
 */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = {};

  UI.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  UI.uid = function (p) { return (p || 'id') + '-' + Math.random().toString(36).slice(2, 8); };

  UI.avg = function (arr) {
    if (!arr || !arr.length) return 0;
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += Number(arr[i]) || 0;
    return s / arr.length;
  };

  UI.round1 = function (v) { return Math.round(v * 10) / 10; };

  UI.scoreClass = function (v) {
    if (v <= 1) return 'bad';
    if (v < 2.5) return 'warn';
    return 'ok';
  };

  UI.scorePill = function (v) {
    var cls = v <= 1 ? 'pill-danger' : v < 2.5 ? 'pill-warn' : 'pill-ok';
    return '<span class="pill ' + cls + '">' + (UI.round1(v) || 0) + ' / 3</span>';
  };

  /* ---------- Радар «ШОВ» (6 метрик, шкала 0–3) ---------- */

  function radarSvg(values, opts) {
    opts = opts || {};
    var size = opts.size || 230;
    var max = opts.max || 3;
    var withLabels = opts.labels !== false;
    var cx = size / 2, cy = size / 2;
    var R = size / 2 - (withLabels ? 32 : 8);
    var n = values.length;
    var i;

    function ang(k) { return -Math.PI / 2 + k * 2 * Math.PI / n; }
    function pt(k, v) {
      var rr = R * (Math.max(0, Math.min(max, Number(v) || 0)) / max);
      return [cx + Math.cos(ang(k)) * rr, cy + Math.sin(ang(k)) * rr];
    }

    var out = [];
    for (var ring = max; ring >= 1; ring--) {
      var ringPts = [];
      for (i = 0; i < n; i++) { var rp = pt(i, ring); ringPts.push(rp[0].toFixed(1) + ',' + rp[1].toFixed(1)); }
      out.push('<polygon points="' + ringPts.join(' ') + '" fill="' + (ring === max ? '#fbfcff' : 'none') + '" stroke="#e4e8f2" stroke-width="1"/>');
    }
    for (i = 0; i < n; i++) {
      var ap = pt(i, max);
      out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + ap[0].toFixed(1) + '" y2="' + ap[1].toFixed(1) + '" stroke="#e9ecf5" stroke-width="1"/>');
    }
    var dataPts = [];
    for (i = 0; i < n; i++) { var dp = pt(i, values[i]); dataPts.push(dp[0].toFixed(1) + ',' + dp[1].toFixed(1)); }
    out.push('<polygon points="' + dataPts.join(' ') + '" fill="rgba(75,69,214,0.16)" stroke="#4b45d6" stroke-width="2"/>');
    for (i = 0; i < n; i++) {
      var d = pt(i, values[i]);
      out.push('<circle cx="' + d[0].toFixed(1) + '" cy="' + d[1].toFixed(1) + '" r="3.2" fill="' + (values[i] <= 1 ? '#c02434' : '#4b45d6') + '"/>');
    }
    if (withLabels) {
      for (i = 0; i < n; i++) {
        var lp = pt(i, max + 0.55);
        out.push('<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" font-size="10.5" font-weight="650" fill="#6b7488" text-anchor="middle" dominant-baseline="middle">M' + (i + 1) + '</text>');
      }
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size +
      '" role="img" aria-label="Радар ШОВ">' + out.join('') + '</svg>';
  }

  UI.radar = function (values, opts) { return radarSvg(values, opts || {}); };
  UI.miniRadar = function (values, size) { return radarSvg(values, { size: size || 56, labels: false }); };

  UI.radarLegend = function (values) {
    var items = SOA.METRICS.map(function (m, i) {
      var v = values[i];
      var cls = UI.scoreClass(v);
      var col = cls === 'bad' ? '#c02434' : cls === 'warn' ? '#b45309' : '#14804a';
      return '<div class="item"><span class="dot" style="background:' + col + '"></span>' +
        '<span title="' + UI.esc(m.anchors[Math.round(v)]) + '">' + UI.esc(m.short) + '</span>' +
        '<span class="score" style="color:' + col + '">' + UI.round1(v) + '</span></div>';
    });
    return '<div class="radar-legenda">' + items.join('') + '</div>';
  };

  UI.anchorTable = function (values) {
    var rows = SOA.METRICS.map(function (m, i) {
      var v = Math.round(values[i]);
      return '<tr><td class="num"><span class="tag-metric">' + m.id + '</span></td><td>' + UI.esc(m.short) + '</td>' +
        '<td class="num">' + UI.round1(values[i]) + '</td><td class="small muted">' + UI.esc(m.anchors[v] || '') + '</td></tr>';
    });
    return '<div class="table-wrap"><table class="tbl tbl-compact"><thead><tr><th>Метрика</th><th>Название</th><th>Балл</th><th>Что означает ближайший якорь</th></tr></thead><tbody>' +
      rows.join('') + '</tbody></table></div>';
  };

  SOA.UI = UI;
})(window);

/* ======================================================================
 * Хвост модуля: хранилище, сборка отчёта, экспорт (тот же неймспейс SOA).
 * ==================================================================== */
(function (global) {
  'use strict';
  var SOA = global.SOA;
  var UI = SOA.UI;

/* ---------- Локальное хранилище (состояние демо) ----------
 * Ключ можно переопределить до загрузки: SOA.STORE_KEY (v1/v2 хранят состояние раздельно).
 */

SOA.store = {
  key: function () {
    return global.SOA.STORE_KEY || 'soavtor.prototype.v1';
  },
  load: function () {
    try {
      var raw = global.localStorage.getItem(SOA.store.key());
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },
  save: function (state) {
    try { global.localStorage.setItem(SOA.store.key(), JSON.stringify(state)); } catch (e) { /* приватный режим */ }
  },
  reset: function () {
    try { global.localStorage.removeItem(SOA.store.key()); } catch (e) { /* ignore */ }
  }
};

SOA.download = function (filename, text) {
  try {
    var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  } catch (e) { /* среда без Blob */ }
};

/* ---------- Сборка отчёта ---------- */

function shorten(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
UI.shorten = shorten;

function baseReport(project) {
  var fam = SOA.family(project.family);
  return {
    id: project.id,
    name: project.name,
    group: project.group,
    direction: project.direction,
    familyId: project.family,
    familyName: fam.name,
    product: project.product,
    aiast: project.aiast,
    tools: project.tools,
    live: false,
    duration: (project.progress && project.progress.session) || '—',
    date: new Date().toLocaleDateString('ru-RU'),
    radar: project.radar,
    declarations: project.declarations || [],
    commits: project.commits || [],
    flags: project.flags || [],
    greens: project.greens || [],
    calibration: project.calibration,
    questions: project.questions || [],
    judgement: project.judgement || '',
    transcript: []
  };
}

function draftJudgement(r) {
  var avg = UI.round1(UI.avg(r.radar));
  var worstIdx = 0;
  r.radar.forEach(function (v, i) { if (v < r.radar[worstIdx]) worstIdx = i; });
  var level = avg >= 2.5 ? 'выше порога пилота' : avg >= 2 ? 'на границе порога пилота' : 'ниже порога пилота';
  return 'Черновик: средний балл радара — ' + avg + ' (' + level + '). Слабая метрика — ' +
    SOA.METRICS[worstIdx].short + ' (' + r.radar[worstIdx] + '). Красных флагов: ' + r.flags.length +
    ', зелёных сигналов: ' + r.greens.length + '. Ассистент не выставляет оценку: решение и формулировку оставляет преподаватель.';
}

function questionsFor(r, buckets) {
  return SOA.METRICS
    .map(function (m, i) { return { m: m, v: r.radar[i] }; })
    .sort(function (a, b) { return a.v - b.v; })
    .slice(0, 5)
    .map(function (w) {
      var list = (buckets && buckets[w.m.id]) || [];
      var base = list.length ? list[0].itemText : 'Сформулируйте, как устроено ваше решение по этой метрике.';
      return '[' + w.m.id + ' · балл ' + w.v + '] ' + base + ' Ответьте на конкретном фрагменте своей работы, а не по памяти.';
    });
}

SOA.buildReport = function (project, session) {
  var r = baseReport(project);
  if (!session || !session.answers || !session.answers.length) return r;

  r.live = true;
  r.duration = session.duration || '—';
  r.date = session.date || r.date;
  r.transcript = session.answers;

  var buckets = {};
  SOA.METRICS.forEach(function (m) { buckets[m.id] = []; });
  session.answers.forEach(function (a) {
    if (!buckets[a.metric]) buckets[a.metric] = [];
    buckets[a.metric].push(a);
  });

  r.radar = SOA.METRICS.map(function (m) {
    var list = buckets[m.id];
    if (!list.length) return 0;
    return UI.round1(UI.avg(list.map(function (a) { return a.score; })));
  });

  var flags = [];
  var greens = [];
  var predictions = [];

  SOA.METRICS.forEach(function (m, i) {
    var list = buckets[m.id];
    if (!list || !list.length) return;
    var weakest = list.slice().sort(function (a, b) { return a.score - b.score; })[0];
    if (r.radar[i] <= 1) {
      flags.push({
        level: 'red', metric: m.id,
        title: 'Метрика «' + m.short + '» ниже порога (' + r.radar[i] + ')',
        evidence: 'Щуп №' + weakest.no + ' · ответ: «' + shorten(weakest.answer, 120) + '» · автогрейд: ' + weakest.reason
      });
    } else if (r.radar[i] >= 2.5) {
      greens.push({
        title: 'Метрика «' + m.short + '» на высоком уровне (' + r.radar[i] + ')',
        evidence: 'Щуп №' + list[0].no + ' · ответ опирается на конкретику проекта, а не на формулировку задания'
      });
    }
  });

  session.answers.forEach(function (a) {
    if (a.conf >= 4 && a.score <= 1) {
      flags.push({
        level: 'red', metric: a.metric,
        title: 'Дефицит калибровки: уверенность ' + a.conf + '/5 при балле ' + a.score,
        evidence: 'Щуп №' + a.no + ' · «' + shorten(a.answer, 110) + '»'
      });
    }
    if (a.conf != null) predictions.push({ q: shorten(a.itemText, 62), conf: a.conf, correct: a.score >= 2 });
  });

  var refused = session.answers.filter(function (a) { return /не знаю|не помню|затрудняюсь/i.test(a.answer); });
  if (refused.length >= 2) {
    flags.push({
      level: 'red', metric: 'M4',
      title: 'Отказ от объяснения на ' + refused.length + ' щупах',
      evidence: 'Щупы ' + refused.map(function (a) { return '№' + a.no; }).join(', ') + ' · формулировки «не знаю / не помню»'
    });
  }

  var eipe = session.answers.filter(function (a) { return a.type === 'eipe'; })[0];
  if (eipe && eipe.score >= 2) {
    greens.push({ title: 'EiPE-объяснение фрагмента принято автогрейдом', evidence: 'Щуп №' + eipe.no + ' · ' + eipe.reason });
  }

  r.flags = flags;
  r.greens = greens;
  r.calibration = {
    predictions: predictions,
    gap: predictions.length
      ? 'Средняя заявленная уверенность — ' + UI.round1(UI.avg(predictions.map(function (p) { return p.conf; }))) +
        '; подтверждённых предсказаний — ' + predictions.filter(function (p) { return p.correct; }).length + ' из ' + predictions.length + '.'
      : 'Калибровка не замерялась: в сессии не было вопросов с оценкой уверенности.'
  };
  r.questions = questionsFor(r, buckets);
  r.judgement = draftJudgement(r);
  return r;
};

/* ---------- Экспорт отчёта в Markdown ---------- */

SOA.reportToMarkdown = function (r) {
  var L = [];
  L.push('# Отчёт брифа — ' + r.name);
  L.push('');
  L.push('- Направление: ' + r.direction + ' (' + r.familyName + ')');
  L.push('- Продукт: ' + r.product);
  L.push('- Уровень AIAS: ' + r.aiast + ' · инструменты: ' + (r.tools || '—'));
  L.push('- Длительность сессии: ' + r.duration + ' · дата: ' + r.date);
  L.push('');
  L.push('## 1. Радар «ШОВ» (0–3)');
  L.push('');
  L.push('| Метрика | Название | Балл | Ближайший якорь |');
  L.push('|---|---|---|---|');
  SOA.METRICS.forEach(function (m, i) {
    L.push('| ' + m.id + ' | ' + m.short + ' | ' + UI.round1(r.radar[i]) + ' | ' + m.anchors[Math.round(r.radar[i])] + ' |');
  });
  L.push('');
  L.push('Средний балл: **' + UI.round1(UI.avg(r.radar)) + '** (порог пилота: ≥ 2,5 и ни одна метрика не ниже 2).');
  L.push('');
  L.push('## 2. Карта вклада: фрагмент ↔ декларация ↔ коммит');
  L.push('');
  L.push('| Этап / фрагмент | Роль ИИ | Что сделал сам | Как проверено | Уверенность |');
  L.push('|---|---|---|---|---|');
  (r.declarations || []).forEach(function (d) {
    L.push('| ' + d.stage + ' / ' + d.fragment + ' | ' + d.role + ' | ' + d.self + ' | ' + d.verified + ' | ' + d.confidence + '/5 |');
  });
  L.push('');
  if ((r.commits || []).length) {
    L.push('Коммиты:');
    r.commits.forEach(function (c) {
      L.push('- `' + c.hash + '` ' + c.date + ' · ' + c.authorship + ' · ' + c.stat + ' · ' + c.msg);
    });
  } else {
    L.push('_Коммиты не переданы в контекст брифа._');
  }
  L.push('');
  L.push('## 3. Красные флаги (только с доказательством)');
  L.push('');
  if (r.flags.length) {
    r.flags.forEach(function (f) {
      L.push('- **КРАСНЫЙ** ' + (f.metric ? '[' + f.metric + '] ' : '') + f.title);
      L.push('  - основание: ' + f.evidence);
    });
  } else {
    L.push('_Красных флагов нет._');
  }
  L.push('');
  L.push('### Зелёные сигналы');
  L.push('');
  if (r.greens.length) {
    r.greens.forEach(function (g) { L.push('- ' + g.title + ' — ' + g.evidence); });
  } else {
    L.push('_Нет зафиксированных сигналов._');
  }
  L.push('');
  L.push('## 4. Калибровка');
  L.push('');
  if (r.calibration) {
    (r.calibration.predictions || []).forEach(function (p) {
      L.push('- «' + p.q + '» · уверенность ' + p.conf + '/5 · предсказание ' + (p.correct ? 'верное' : '**НЕВЕРНОЕ**'));
    });
    L.push('');
    L.push(r.calibration.gap);
  } else {
    L.push('Калибровка не замерялась.');
  }
  L.push('');
  L.push('## 5. Вопросы для личного собеседования');
  L.push('');
  (r.questions || []).forEach(function (q, i) { L.push((i + 1) + '. ' + q); });
  L.push('');
  L.push('## 6. Черновик суждения (редактирует преподаватель)');
  L.push('');
  L.push('> ' + r.judgement);
  L.push('');
  L.push('_Красные флаги — гипотезы для собеседования, а не вердикт. Ассистент не выставляет оценку._');
  return L.join('\n');
};

})(window);



