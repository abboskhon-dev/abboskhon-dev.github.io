/* Audit page UI. Data arrives through KIT_ID, KIT_META and KIT_CHUNK script callbacks (fetch fails on file://). */
(function () {
  'use strict';
  var A = window.Audit;
  var STORE = 'hhb-audit-v1';
  var LH = 19;
  var RESULT_LIMIT = 2000;
  var ID = null, META = null, state = null;
  var sources = {}, texts = {}, loaded = {}, waiters = {}, trees = {};
  var view = { name: '', pkg: null, file: null, lines: null, sel: null, target: 0, range: [0, 0], doc: false };
  var lastTick = Date.now(), tickCount = 0, searchToken = 0;
  var PRIOR = ['familiarity', 'exposed'], ANSWERS = ['eligible', 'reported', 'any_unreported'];

  document.documentElement.classList.add('kit-js');
  document.addEventListener('DOMContentLoaded', function () {
    if (!started) { document.documentElement.classList.remove('kit-js'); }
  });

  function $(id) { return document.getElementById(id); }
  function now() { return new Date().toISOString(); }
  function key(pkg) { return pkg.name + '@' + pkg.version; }

  window.KIT_ID = function (x) { ID = x; maybeStart(); };
  window.KIT_META = function (x) { META = x; maybeStart(); };
  window.KIT_CHUNK = function (id, entries) {
    var sid = id.split('-')[0];
    entries.forEach(function (e) { texts[sid + ':' + e[0]] = e[1]; });
    loaded[id] = true;
    (waiters[id] || []).forEach(function (w) { w[0](); });
    delete waiters[id];
  };

  function loadChunk(sid, n) {
    var id = sid + '-' + n;
    if (loaded[id]) { return Promise.resolve(); }
    return new Promise(function (resolve, reject) {
      if (waiters[id]) { waiters[id].push([resolve, reject]); return; }
      waiters[id] = [[resolve, reject]];
      var s = document.createElement('script');
      s.src = 'data/c/' + id + '.js';
      s.onerror = function () {
        (waiters[id] || []).forEach(function (w) { w[1](new Error('Could not load ' + s.src)); });
        delete waiters[id];
      };
      document.body.appendChild(s);
    });
  }

  function fileText(sid, i) {
    var f = sources[sid].files[i];
    if (f[2] !== 't') { return Promise.resolve(null); }
    return loadChunk(sid, f[3]).then(function () { return texts[sid + ':' + i]; });
  }

  function label(sid) { return sources[sid].name; }

  /* ---------- state ---------- */

  function storeKey() { return STORE + ':' + ID.kit_id; }

  function loadState() {
    try { state = JSON.parse(localStorage.getItem(storeKey()) || 'null'); } catch (e) { state = null; }
    if (!state || typeof state !== 'object' || state.kit_id !== ID.kit_id) { state = { reviewer: null, packages: {}, kit_id: ID.kit_id }; }
    state.packages = state.packages || {};
  }

  var saveFailed = false;
  function save() {
    try { localStorage.setItem(storeKey(), JSON.stringify(state)); } catch (e) {
      if (!saveFailed) { saveFailed = true; alert('This browser could not save your answers (' + e.message +
        '). Export your CSV now so nothing is lost.'); }
    }
  }

  function ps(pkg) {
    var k = key(pkg);
    if (!state.packages[k]) {
      state.packages[k] = { familiarity: '', exposed: '', eligible: '', reported: '', any_unreported: '',
        evidence: [], notes: '', active_ms: 0, opened: [], searches: [] };
    }
    return state.packages[k];
  }

  function myPackages() {
    var r = state.reviewer;
    return META.packages.filter(function (p) {
      return p.training || (r && r.role === 'volunteer' ? key(p) === r.assigned : p.audit);
    });
  }

  /* ---------- views ---------- */

  function show(name) {
    view.name = name;
    ['start', 'home', 'package'].forEach(function (v) { $('view-' + v).hidden = v !== name; });
    var r = state.reviewer;
    $('top-reviewer').textContent = r ? (r.name || (r.number ? 'Reviewer ' + r.number : '')) + ' (' + r.role + ')' : '';
    lastTick = Date.now();
  }

  function showStart() {
    var f = $('start-form'), r = state.reviewer || {};
    ['name', 'years', 'languages', 'rn', 'android', 'cpp', 'experience'].forEach(function (n) {
      f.elements[n].value = r[n] || '';
    });
    ['role', 'seen'].forEach(function (n) {
      Array.prototype.forEach.call(f.elements[n], function (el) { el.checked = el.value === r[n]; });
    });
    $('assigned-box').hidden = r.role !== 'volunteer';
    $('draw-text').textContent = drawText(r) || 'A reviewer number is made when you save, and your package is drawn from it.';
    show('start');
    f.elements.name.focus();
  }

  function drawPackage(r) {
    var pool = META.volunteer_pool;
    r.number = A.newReviewerNumber();
    r.assigned = key(pool[A.drawIndex(ID.kit_id, r.number, pool.length)]);
    r.draw_method = A.drawMethod(pool.length);
  }

  function drawText(r) {
    return r.role === 'volunteer' && r.number ? 'Your reviewer number is ' + r.number + '. Your package was drawn ' +
      'from it and is ' + r.assigned + '. Write the number down.' : '';
  }

  function submitStart(ev) {
    ev.preventDefault();
    var f = ev.target, r = state.reviewer || {};
    ['name', 'years', 'languages', 'rn', 'android', 'cpp', 'experience'].forEach(function (n) {
      r[n] = f.elements[n].value.trim();
    });
    r.role = f.elements.role.value;
    r.seen = f.elements.seen.value;
    if (!r.role || !r.seen || (r.role === 'primary' && !r.name)) {
      alert('Please fill in your role and the question about prior exposure (primary reviewers also their name).');
      return;
    }
    if (r.role === 'volunteer' && !r.number) { drawPackage(r); }
    r.started_at = r.started_at || now();
    state.reviewer = r;
    save();
    showHome();
  }

  function fmt(ms) {
    var s = Math.floor(ms / 1000), m = Math.floor(s / 60);
    return m + ' min ' + ('0' + (s % 60)).slice(-2) + ' s';
  }

  function auditNumber(pkg) {
    var audit = myPackages().filter(function (p) { return !p.training; });
    return [audit.indexOf(pkg) + 1, audit.length];
  }

  function showHome() {
    var list = $('home-list');
    list.innerHTML = '';
    myPackages().forEach(function (pkg) {
      var p = ps(pkg), li = document.createElement('li'), b = document.createElement('button');
      var status = A.isAnswered(p) ? 'answered' : (p.active_ms || p.eligible ? 'in progress' : 'not started');
      var n = auditNumber(pkg);
      b.type = 'button';
      b.textContent = (pkg.training ? 'Practice (not part of the audit) · ' : 'Package ' + n[0] + ' of ' + n[1] + ' · ') +
        key(pkg) + ' · ' + status + ' · ' + fmt(p.active_ms || 0);
      b.addEventListener('click', function () { openPackage(pkg); });
      li.appendChild(b);
      list.appendChild(li);
    });
    $('draw-home').textContent = drawText(state.reviewer);
    var warn = state.kit_id && state.kit_id !== ID.kit_id;
    $('export-warning').hidden = !warn;
    if (warn) {
      $('export-warning').textContent = 'Your saved answers were started with kit ' + state.kit_id +
        '; this is kit ' + ID.kit_id + '. Tell the first author.';
    }
    $('export-result').hidden = true;
    show('home');
  }

  /* ---------- export ---------- */

  function exportCsv() {
    var pkgs = myPackages();
    var open = pkgs.filter(function (p) { return !A.isAnswered(ps(p)); }).map(key);
    if (open.length && !confirm('These packages are not fully answered:\n\n' + open.join('\n') +
      '\n\nExport anyway?')) { return; }
    var csv = A.toCsv(A.COLUMNS, A.exportRows(state, pkgs, ID.kit_id));
    var bytes = A.utf8(csv);
    var url = URL.createObjectURL(new Blob([bytes], { type: 'text/csv' }));
    var a = $('export-link');
    if (a.dataset.url) { URL.revokeObjectURL(a.dataset.url); }
    a.href = url; a.dataset.url = url;
    a.download = A.fileName(state.reviewer.name, state.reviewer.role === 'volunteer' ? state.reviewer.number : '');
    a.textContent = 'Download ' + a.download + ' (' + bytes.length + ' bytes)';
    $('export-hash').textContent = 'computing…';
    $('export-hash-how').textContent = '';
    $('copy-status').textContent = '';
    $('export-result').hidden = false;
    A.sha256(bytes).then(function (h) {
      $('export-hash').textContent = h;
      $('export-hash-how').textContent = window.crypto && window.crypto.subtle ? '' : '(computed in JavaScript)';
    });
    a.focus();
  }

  function copyHash() {
    var h = $('export-hash').textContent;
    function selectIt() {
      var r = document.createRange();
      r.selectNodeContents($('export-hash'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(r);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      $('copy-status').textContent = ok ? 'Copied.' : 'Selected: press Ctrl+C (Windows) or Cmd+C (macOS) to copy.';
    }
    if (!/^[0-9a-f]{64}$/.test(h)) { return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(h).then(function () { $('copy-status').textContent = 'Copied.'; }, selectIt);
    } else { selectIt(); }
  }

  /* ---------- package view ---------- */

  function openPackage(pkg) {
    view.pkg = pkg;
    view.file = null; view.lines = null; view.sel = null;
    var n = auditNumber(pkg);
    $('pkg-title').textContent = pkg.training ? 'Practice package · ' + key(pkg) + ' (not part of the audit)' :
      'Package ' + n[0] + ' of ' + n[1] + ' · ' + key(pkg);
    renderTree(pkg);
    renderDocs(pkg);
    renderApi(pkg);
    $('search-results').innerHTML = '';
    $('search-status').textContent = '';
    clearViewer('Choose a file on the left.');
    loadForm(pkg);
    selectTab('files');
    show('package');
    updateTimer();
  }

  function loadForm(pkg) {
    var p = ps(pkg), f = $('answer-form');
    PRIOR.concat(ANSWERS).forEach(function (n) {
      Array.prototype.forEach.call(f.elements[n], function (el) { el.checked = el.value === p[n]; });
    });
    $('notes').value = p.notes || '';
    renderEvidence();
    updateGate();
  }

  function updateGate() {
    var open = A.priorDone(ps(view.pkg));
    $('pkg-body').classList.toggle('gated', !open);
    $('answers-box').disabled = !open;
  }

  function selectTab(name) {
    document.querySelectorAll('.tabs button').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    ['files', 'docs', 'api', 'search'].forEach(function (t) { $('tab-' + t).hidden = t !== name; });
    if (name === 'search') { $('search-q').focus(); }
  }

  /* file tree */

  function treeOf(sid) {
    if (trees[sid]) { return trees[sid]; }
    var root = { dirs: {}, files: [] };
    sources[sid].files.forEach(function (f, i) {
      var parts = f[0].split('/'), node = root;
      for (var k = 0; k < parts.length - 1; k++) {
        node = node.dirs[parts[k]] || (node.dirs[parts[k]] = { dirs: {}, files: [] });
      }
      node.files.push(i);
    });
    trees[sid] = root;
    return root;
  }

  function renderDir(sid, node, ul, prefix) {
    Object.keys(node.dirs).sort().forEach(function (name) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'dir'; b.textContent = name + '/';
      b.setAttribute('aria-expanded', 'false');
      b.dataset.dir = sid + ':' + prefix + name + '/';
      b.addEventListener('click', function () { toggleDir(b, sid, node.dirs[name], prefix + name + '/'); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    node.files.slice().sort(function (a, b) {
      var pa = sources[sid].files[a][0], pb = sources[sid].files[b][0];
      return pa < pb ? -1 : pa > pb ? 1 : 0;
    }).forEach(function (i) {
      var f = sources[sid].files[i], li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = f[0].split('/').pop() + (f[2] === 'b' ? '  (binary)' : '');
      if (f[2] === 'b') { b.className = 'binary'; }
      b.title = f[0];
      b.dataset.file = sid + ':' + i;
      b.addEventListener('click', function () { openFile(sid, i); });
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  function toggleDir(b, sid, node, prefix) {
    var open = b.getAttribute('aria-expanded') === 'true';
    var ul = b.nextElementSibling;
    if (!ul) {
      ul = document.createElement('ul'); ul.className = 'tree';
      renderDir(sid, node, ul, prefix);
      b.parentNode.appendChild(ul);
    }
    ul.hidden = open;
    b.setAttribute('aria-expanded', String(!open));
  }

  function renderTree(pkg) {
    var box = $('tab-files');
    box.innerHTML = '';
    pkg.sources.forEach(function (sid) {
      var s = sources[sid], fw = s.role === 'framework';
      var h = document.createElement(fw ? 'button' : 'div');
      h.className = 'source-head' + (fw ? ' framework' : '');
      h.textContent = (fw ? 'Framework: ' : 'Package: ') + s.name + ' ' + s.version;
      box.appendChild(h);
      var ul = document.createElement('ul');
      ul.className = 'tree root';
      ul.dataset.source = sid;
      renderDir(sid, treeOf(sid), ul, '');
      if (fw) {
        // Framework files stay one click away, hidden until asked for.
        h.type = 'button';
        h.setAttribute('aria-expanded', 'false');
        ul.hidden = true;
        h.addEventListener('click', function () {
          ul.hidden = !ul.hidden;
          h.setAttribute('aria-expanded', String(!ul.hidden));
        });
      }
      box.appendChild(ul);
    });
  }

  function revealInTree(sid, i) {
    var path = sources[sid].files[i][0].split('/'), prefix = '';
    var root = document.querySelector('#tab-files ul[data-source="' + cssEsc(sid) + '"]');
    if (root && root.hidden) { root.previousElementSibling.click(); }
    for (var k = 0; k < path.length - 1; k++) {
      prefix += path[k] + '/';
      var b = document.querySelector('#tab-files button[data-dir="' + cssEsc(sid + ':' + prefix) + '"]');
      if (b && b.getAttribute('aria-expanded') !== 'true') { b.click(); }
    }
    document.querySelectorAll('#tab-files button.current').forEach(function (x) { x.classList.remove('current'); });
    var fb = document.querySelector('#tab-files button[data-file="' + sid + ':' + i + '"]');
    if (fb) { fb.classList.add('current'); }
  }

  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/["\\]/g, '\\$&'); }

  /* docs and API */

  function fileLink(sid, i, text, asDoc) {
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.addEventListener('click', function () { if (asDoc) { openDoc(sid, i); } else { openFile(sid, i); } });
    li.appendChild(b);
    return li;
  }

  function indexOfPath(sid, path) {
    var s = sources[sid];
    if (!s.pathIndex) {
      s.pathIndex = {};
      s.files.forEach(function (f, i) { s.pathIndex[f[0]] = i; });
    }
    return s.pathIndex[path];
  }

  function renderDocs(pkg) {
    var sid = pkg.sources[0], s = sources[sid], box = $('tab-docs');
    box.innerHTML = '<p class="muted">Documentation files shipped in the package tarball.</p>';
    var ul = document.createElement('ul'); ul.className = 'filelinks';
    s.docs.forEach(function (p) { ul.appendChild(fileLink(sid, indexOfPath(sid, p), p, true)); });
    if (!s.docs.length) { box.insertAdjacentHTML('beforeend', '<p>No README or docs files in the tarball.</p>'); }
    box.appendChild(ul);
  }

  function renderApi(pkg) {
    var sid = pkg.sources[0], api = sources[sid].api, box = $('tab-api');
    box.innerHTML = '<h3>package.json entry points</h3>';
    var pre = document.createElement('pre'); pre.className = 'api-fields';
    pre.textContent = JSON.stringify(api.fields, null, 2);
    box.appendChild(pre);
    var entries = document.createElement('ul'); entries.className = 'filelinks';
    ['main', 'module', 'types', 'typings', 'react-native', 'source', 'browser'].forEach(function (k) {
      var v = api.fields[k];
      if (typeof v !== 'string') { return; }
      var base = v.replace(/^\.\//, '');
      var hit = [base, base + '.js', base + '.ts', base + '.tsx', base + '.d.ts', base + '/index.js',
        base + '/index.ts', base + '/index.tsx'].filter(function (p) { return indexOfPath(sid, p) !== undefined; })[0];
      if (hit) { entries.appendChild(fileLink(sid, indexOfPath(sid, hit), k + ': ' + hit)); }
    });
    if (entries.children.length) {
      box.insertAdjacentHTML('beforeend', '<h3>Entry files</h3>');
      box.appendChild(entries);
    }
    box.insertAdjacentHTML('beforeend', '<h3>Type declarations (' + api.declarations.length + ')</h3>');
    var ul = document.createElement('ul'); ul.className = 'filelinks';
    api.declarations.forEach(function (p) { ul.appendChild(fileLink(sid, indexOfPath(sid, p), p)); });
    if (!api.declarations.length) { box.insertAdjacentHTML('beforeend', '<p>No .d.ts files in the tarball.</p>'); }
    box.appendChild(ul);
  }

  /* viewer */

  function logOpen(sid, i) {
    ps(view.pkg).opened.push({ t: now(), path: label(sid) + '/' + sources[sid].files[i][0] });
    save();
  }

  function clearViewer(msg) {
    view.file = null; view.lines = null; view.sel = null; view.doc = false;
    $('viewer-path').textContent = msg;
    $('viewer-tools').hidden = true;
    $('viewer-rows').innerHTML = '';
    $('viewer-spacer').style.height = '0px';
    $('viewer').hidden = false;
    $('doc-view').hidden = true;
    updateSelInfo();
  }

  function showLoading(on) { $('loading').hidden = !on; }

  function openFile(sid, i, line) {
    var f = sources[sid].files[i];
    logOpen(sid, i);
    revealInTree(sid, i);
    showLoading(true);
    return fileText(sid, i).then(function (text) {
      showLoading(false);
      view.file = { sid: sid, i: i }; view.sel = null; view.doc = false; view.target = line || 0;
      $('viewer').hidden = false;
      $('doc-view').hidden = true;
      $('view-source').hidden = true;
      $('viewer-tools').hidden = text === null;
      if (text === null) {
        view.lines = null;
        $('viewer-path').textContent = label(sid) + '/' + f[0];
        $('viewer-spacer').style.height = '0px';
        $('viewer-rows').innerHTML = '<p class="binary-note">Binary file (' + f[1] + ' bytes); its contents are not shown.</p>';
        updateSelInfo();
        return;
      }
      view.lines = A.splitLines(text);
      $('viewer-path').textContent = label(sid) + '/' + f[0] + '  ·  ' + view.lines.length + ' lines';
      var maxLen = 0;
      view.lines.forEach(function (l) { var n = l.length + 3 * (l.split('\t').length - 1); if (n > maxLen) { maxLen = n; } });
      var sp = $('viewer-spacer');
      sp.style.height = (view.lines.length * LH) + 'px';
      sp.style.width = 'calc(6.5em + ' + (maxLen + 4) + 'ch)';
      view.range = [0, 0];
      var v = $('viewer');
      v.scrollTop = line ? Math.max(0, (line - 6) * LH) : 0;
      v.scrollLeft = 0;
      renderRows(true);
      updateSelInfo();
    }, function (e) { showLoading(false); alert(e.message); });
  }

  function openDoc(sid, i) {
    var f = sources[sid].files[i];
    logOpen(sid, i);
    showLoading(true);
    fileText(sid, i).then(function (text) {
      showLoading(false);
      view.file = { sid: sid, i: i }; view.lines = null; view.sel = null; view.doc = true;
      $('viewer').hidden = true;
      var d = $('doc-view');
      d.hidden = false;
      d.innerHTML = /\.(md|mdx|markdown)$/i.test(f[0]) ? A.renderMarkdown(text || '') :
        '<pre class="plain">' + A.esc(text || '') + '</pre>';
      d.scrollTop = 0;
      $('viewer-path').textContent = label(sid) + '/' + f[0] + '  ·  rendered';
      $('viewer-tools').hidden = false;
      $('view-source').hidden = false;
      updateSelInfo();
    });
  }

  function renderRows(force) {
    if (!view.lines) { return; }
    var v = $('viewer'), n = view.lines.length;
    var top = Math.floor(v.scrollTop / LH), vis = Math.ceil(v.clientHeight / LH) + 1;
    if (!force && top - 40 >= view.range[0] && top + vis + 40 <= view.range[1]) { return; }
    var first = Math.max(0, top - 150), last = Math.min(n, top + vis + 150), html = [];
    for (var k = first; k < last; k++) {
      html.push('<div class="row' + rowClass(k + 1) + '" data-line="' + (k + 1) + '"><span class="ln">' + (k + 1) +
        '</span><span class="tx">' + A.esc(view.lines[k]) + '</span></div>');
    }
    var rows = $('viewer-rows');
    rows.style.top = (first * LH) + 'px';
    rows.innerHTML = html.join('');
    view.range = [first, last];
  }

  function rowClass(line) {
    var s = view.sel, c = '';
    if (s && line >= Math.min(s.a, s.b) && line <= Math.max(s.a, s.b)) { c += ' sel'; }
    if (line === view.target) { c += ' target'; }
    return c;
  }

  function refreshRowClasses() {
    document.querySelectorAll('#viewer-rows .row').forEach(function (r) {
      r.className = 'row' + rowClass(Number(r.dataset.line));
    });
  }

  function selRef() {
    if (!view.file || !view.sel || view.doc) { return ''; }
    return A.evidenceRef(label(view.file.sid), sources[view.file.sid].files[view.file.i][0], view.sel.a, view.sel.b);
  }

  function updateSelInfo() {
    var ref = selRef();
    $('selection-info').textContent = ref ? 'Selected: ' + ref : view.doc ?
      'Rendered documentation: use "View with line numbers" to select lines.' :
      'Select lines: click a line number, shift-click another, or select text with the mouse.';
    $('add-evidence').disabled = !ref;
  }

  function lineOf(node) {
    var el = node && (node.nodeType === 1 ? node : node.parentElement);
    var row = el && el.closest && el.closest('#viewer-rows .row');
    return row ? Number(row.dataset.line) : 0;
  }

  function onViewerMouseUp() {
    var s = window.getSelection();
    if (!s || s.isCollapsed) { return; }
    var a = lineOf(s.anchorNode), b = lineOf(s.focusNode);
    if (a && b) { view.sel = { a: a, b: b }; refreshRowClasses(); updateSelInfo(); }
  }

  function onViewerClick(ev) {
    var ln = ev.target.closest && ev.target.closest('.ln');
    if (!ln || !view.lines) { return; }
    var line = Number(ln.parentNode.dataset.line);
    view.sel = ev.shiftKey && view.sel ? { a: view.sel.a, b: line } : { a: line, b: line };
    refreshRowClasses();
    updateSelInfo();
  }

  function addEvidence() {
    var ref = selRef();
    if (!ref) { return; }
    var p = ps(view.pkg);
    if (p.evidence.indexOf(ref) === -1) { p.evidence.push(ref); save(); }
    renderEvidence();
  }

  function renderEvidence() {
    var ul = $('evidence-list'), p = ps(view.pkg);
    ul.innerHTML = '';
    if (!p.evidence.length) { ul.innerHTML = '<li class="muted">None yet.</li>'; }
    p.evidence.forEach(function (ref, k) {
      var li = document.createElement('li'), go = document.createElement('button'), rm = document.createElement('button');
      go.type = 'button'; go.className = 'ref'; go.textContent = ref; go.title = 'Open these lines';
      go.addEventListener('click', function () { openRef(ref); });
      rm.type = 'button'; rm.className = 'small'; rm.textContent = 'Remove';
      rm.setAttribute('aria-label', 'Remove ' + ref);
      rm.addEventListener('click', function () { p.evidence.splice(k, 1); save(); renderEvidence(); });
      li.appendChild(go); li.appendChild(rm);
      ul.appendChild(li);
    });
  }

  function openRef(ref) {
    var m = /^(.*):(\d+)-(\d+)$/.exec(ref);
    if (!m) { return; }
    view.pkg.sources.some(function (sid) {
      var pre = label(sid) + '/';
      if (m[1].indexOf(pre) !== 0) { return false; }
      var i = indexOfPath(sid, m[1].slice(pre.length));
      if (i === undefined) { return false; }
      openFile(sid, i, Number(m[2])).then(function () {
        view.sel = { a: Number(m[2]), b: Number(m[3]) }; refreshRowClasses(); updateSelInfo();
      });
      return true;
    });
  }

  function gotoLine(ev) {
    if (ev.key !== 'Enter' || !view.lines) { return; }
    var line = Math.max(1, Math.min(view.lines.length, parseInt(ev.target.value, 10) || 1));
    view.target = line;
    $('viewer').scrollTop = Math.max(0, (line - 6) * LH);
    renderRows(true);
  }

  /* search */

  function runSearch(ev) {
    ev.preventDefault();
    var q = $('search-q').value, cs = $('search-case').checked;
    var kind = $('search-kind').value, scope = $('search-scope').value;
    if (!q) { return; }
    var pkg = view.pkg, token = ++searchToken;
    ps(pkg).searches.push({ t: now(), q: q, case: cs, in: kind, scope: scope });
    save();
    var out = $('search-results'), status = $('search-status');
    out.innerHTML = '';
    var targets = [];
    if (scope === 'file') {
      if (!view.file) { status.textContent = 'Open a file first, or search the package and frameworks.'; return; }
      targets.push([view.file.sid, view.file.i]);
    } else if (scope === 'package') {
      sources[pkg.sources[0]].files.forEach(function (f, i) { targets.push([pkg.sources[0], i]); });
    } else {
      pkg.sources.forEach(function (sid) { sources[sid].files.forEach(function (f, i) { targets.push([sid, i]); }); });
    }
    var shown = 0, lines = 0, files = 0;
    function add(sid, i, line, snippet) {
      lines++;
      if (shown >= RESULT_LIMIT) { return; }
      shown++;
      var li = document.createElement('li'), b = document.createElement('button');
      var loc = document.createElement('span'), sn = document.createElement('span');
      b.type = 'button';
      loc.className = 'loc'; loc.textContent = label(sid) + '/' + sources[sid].files[i][0] + (line ? ':' + line : '');
      b.appendChild(loc);
      if (snippet !== null) { sn.className = 'snip'; sn.textContent = snippet; b.appendChild(sn); }
      b.addEventListener('click', function () { openFile(sid, i, line); });
      li.appendChild(b); out.appendChild(li);
    }
    function done() {
      if (token !== searchToken) { return; }
      status.textContent = (kind === 'path' ? files + ' matching files' : lines + ' matching lines in ' + files +
        ' files') + (lines > shown || files > shown ? ' (showing the first ' + shown + ')' : '') + '.';
    }
    if (kind === 'path') {
      var needle = cs ? q : q.toLowerCase();
      targets.forEach(function (t) {
        var p = label(t[0]) + '/' + sources[t[0]].files[t[1]][0];
        if ((cs ? p : p.toLowerCase()).indexOf(needle) !== -1) { files++; add(t[0], t[1], 0, null); }
      });
      done();
      return;
    }
    var chunkList = [];
    targets.forEach(function (t) {
      var f = sources[t[0]].files[t[1]], id = t[0] + '-' + f[3];
      if (f[2] === 't' && chunkList.indexOf(id) === -1) { chunkList.push(id); }
    });
    var k = 0;
    status.textContent = 'Loading sources…';
    (function loadNext() {
      if (token !== searchToken) { return; }
      if (k < chunkList.length) {
        var parts = chunkList[k].split('-');
        status.textContent = 'Loading sources ' + (k + 1) + ' of ' + chunkList.length + '…';
        k++;
        loadChunk(parts[0], Number(parts[1])).then(loadNext, function (e) { status.textContent = e.message; });
        return;
      }
      var j = 0;
      (function scan() {
        if (token !== searchToken) { return; }
        var until = Date.now() + 25;
        while (j < targets.length && Date.now() < until) {
          var t = targets[j++], f = sources[t[0]].files[t[1]];
          if (f[2] !== 't') { continue; }
          var text = texts[t[0] + ':' + t[1]];
          var hits = A.findLiteral(text, q, cs);
          if (!hits.length) { continue; }
          files++;
          var ls = shown < RESULT_LIMIT ? A.splitLines(text) : null;
          hits.forEach(function (h) {
            var l = ls ? ls[h.line - 1] : '';
            add(t[0], t[1], h.line, l.length > 220 ? l.slice(Math.max(0, h.col - 80), h.col + 140) : l);
          });
        }
        status.textContent = 'Searching… ' + Math.round(100 * j / targets.length) + '%';
        if (j < targets.length) { setTimeout(scan, 0); } else { done(); }
      }());
    }());
  }

  /* timer */

  function updateTimer() {
    if (!view.pkg) { return; }
    var p = ps(view.pkg);
    $('pkg-timer').textContent = 'Active time on this package: ' + fmt(p.active_ms || 0);
    $('cap-notice').hidden = view.pkg.training || (p.active_ms || 0) < A.CAP_SECONDS * 1000;
  }

  function tick() {
    var t = Date.now(), delta = Math.min(t - lastTick, 2000);
    lastTick = t;
    if (view.name !== 'package' || !view.pkg || document.visibilityState !== 'visible') { return; }
    var p = ps(view.pkg);
    p.active_ms = (p.active_ms || 0) + delta;
    updateTimer();
    if (++tickCount % 10 === 0) { save(); }
  }

  /* overlay panel */

  var panelKind = '';
  function openPanel(kind) {
    panelKind = kind;
    $('panel-title').textContent = kind === 'codebook' ? 'Codebook (survey/codebook.md, verbatim)' : 'Reviewer guide';
    var jumps = $('panel-jumps');
    jumps.innerHTML = '';
    if (kind === 'codebook') {
      [['Screening checklist', 'Screening checklist'], ['Path codes', 'Path codes'],
        ['Package reporting', 'Package reporting'], ['Engine premises', 'Engine premises'],
        ['Rater rules', 'Rater rules']].forEach(function (j) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'small'; b.textContent = j[0];
        b.addEventListener('click', function () { jumpTo(j[1]); });
        jumps.appendChild(b);
      });
    }
    renderPanel();
    $('overlay').hidden = false;
    $('panel-body').focus();
  }

  function renderPanel() {
    var text = panelKind === 'codebook' ? META.codebook : META.guide;
    $('panel-body').innerHTML = $('panel-plain').checked ? '<pre class="plain">' + A.esc(text) + '</pre>' :
      A.renderMarkdown(text);
  }

  function jumpTo(heading) {
    if ($('panel-plain').checked) { $('panel-plain').checked = false; renderPanel(); }
    var el = document.getElementById(A.slug(heading));
    if (el) { el.scrollIntoView(); }
  }

  function closePanel() { $('overlay').hidden = true; }

  /* wiring */

  function wire() {
    $('start-form').addEventListener('submit', submitStart);
    document.querySelectorAll('#start-form input[name="role"]').forEach(function (el) {
      el.addEventListener('change', function () { $('assigned-box').hidden = el.value !== 'volunteer' || !el.checked; });
    });
    document.querySelectorAll('[data-open="guide"]').forEach(function (b) {
      b.addEventListener('click', function () { openPanel('guide'); });
    });
    $('nav-home').addEventListener('click', function () { if (state.reviewer) { save(); showHome(); } });
    $('nav-codebook').addEventListener('click', function () { openPanel('codebook'); });
    document.querySelectorAll('[data-codebook]').forEach(function (b) {
      b.addEventListener('click', function () { openPanel('codebook'); jumpTo(b.dataset.codebook); });
    });
    $('nav-guide').addEventListener('click', function () { openPanel('guide'); });
    $('nav-details').addEventListener('click', showStart);
    $('panel-close').addEventListener('click', closePanel);
    $('panel-plain').addEventListener('change', renderPanel);
    $('export-btn').addEventListener('click', exportCsv);
    $('next-package').addEventListener('click', function () { save(); showHome(); });
    document.querySelectorAll('.tabs button').forEach(function (b) {
      b.addEventListener('click', function () { selectTab(b.dataset.tab); });
    });
    $('search-form').addEventListener('submit', runSearch);
    $('viewer').addEventListener('scroll', function () { renderRows(false); });
    $('viewer').addEventListener('click', onViewerClick);
    $('viewer').addEventListener('mouseup', onViewerMouseUp);
    $('add-evidence').addEventListener('click', addEvidence);
    $('goto-line').addEventListener('keydown', gotoLine);
    $('view-source').addEventListener('click', function () {
      if (view.file) { openFile(view.file.sid, view.file.i); }
    });
    $('copy-hash').addEventListener('click', copyHash);
    var form = $('answer-form');
    PRIOR.concat(ANSWERS).forEach(function (n) {
      Array.prototype.forEach.call(form.elements[n], function (el) {
        el.addEventListener('change', function () {
          var p = ps(view.pkg);
          p[n] = el.value;
          save();
          if (PRIOR.indexOf(n) !== -1) { updateGate(); }
        });
      });
    });
    $('clear-answers').addEventListener('click', function () {
      var p = ps(view.pkg);
      p.eligible = p.reported = p.any_unreported = '';
      save(); loadForm(view.pkg);
    });
    $('notes').addEventListener('input', function (e) { ps(view.pkg).notes = e.target.value; save(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('overlay').hidden) { closePanel(); }
    });
    document.addEventListener('visibilitychange', function () { lastTick = Date.now(); save(); });
    window.addEventListener('pagehide', save);
    window.addEventListener('resize', function () { renderRows(true); });
    setInterval(tick, 1000);
  }

  var started = false;
  function maybeStart() {
    if (started || !ID || !META) { return; }
    started = true;
    META.sources.forEach(function (s) { sources[s.id] = s; });
    $('kit-id').textContent = 'kit ' + ID.kit_id;
    loadState();
    wire();
    if (state.reviewer) { showHome(); } else { showStart(); }
  }
}());
