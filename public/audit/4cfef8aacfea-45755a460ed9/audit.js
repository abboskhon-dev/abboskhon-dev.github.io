/* Pure helpers for the audit page: CSV, SHA-256, evidence, literal search, markdown. Also run under Node by tests. */
(function (root) {
  'use strict';

  var COLUMNS = ['reviewer', 'role', 'non_blinded', 'experience_years', 'experience_languages',
    'experience_react_native', 'experience_android', 'experience_cpp', 'experience', 'package', 'version',
    'training', 'familiarity', 'exposed', 'eligible', 'reported', 'any_unreported', 'evidence', 'active_seconds', 'capped',
    'files_opened', 'searches', 'notes', 'kit_id', 'reviewer_number', 'draw_method', 'assigned_package'];
  var CAP_SECONDS = 30 * 60;

  function csvField(value) {
    var s = value === undefined || value === null ? '' : String(value);
    s = s.replace(/\r\n?/g, '\n');
    return /[",\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCsv(header, rows) {
    var lines = [header.map(csvField).join(',')];
    rows.forEach(function (row) {
      lines.push(header.map(function (k) { return csvField(row[k]); }).join(','));
    });
    return lines.join('\n') + '\n';
  }

  function utf8(str) {
    return new TextEncoder().encode(str);
  }

  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];

  function sha256Hex(bytes) {
    var n = bytes.length;
    var padded = new Uint8Array(((n + 9 + 63) >> 6) << 6);
    padded.set(bytes);
    padded[n] = 0x80;
    var dv = new DataView(padded.buffer);
    dv.setUint32(padded.length - 8, Math.floor(n / 0x20000000), false);
    dv.setUint32(padded.length - 4, (n << 3) >>> 0, false);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Uint32Array(64);
    for (var off = 0; off < padded.length; off += 64) {
      for (var i = 0; i < 16; i++) { w[i] = dv.getUint32(off + i * 4, false); }
      for (i = 16; i < 64; i++) {
        var a15 = w[i - 15], a2 = w[i - 2];
        var s0 = ((a15 >>> 7) | (a15 << 25)) ^ ((a15 >>> 18) | (a15 << 14)) ^ (a15 >>> 3);
        var s1 = ((a2 >>> 17) | (a2 << 15)) ^ ((a2 >>> 19) | (a2 << 13)) ^ (a2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }
    return h.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }

  function sha256(bytes) {
    var subtle = root.crypto && root.crypto.subtle;
    if (!subtle) { return Promise.resolve(sha256Hex(bytes)); }
    return subtle.digest('SHA-256', bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (x) {
        return ('0' + x.toString(16)).slice(-2);
      }).join('');
    }, function () { return sha256Hex(bytes); });
  }

  function evidenceRef(label, path, start, end) {
    var lo = Math.min(start, end), hi = Math.max(start, end);
    return label + '/' + path + ':' + lo + '-' + hi;
  }

  function fileName(reviewer, number) {
    var safe = String(reviewer || '').trim().replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    return 'audit-' + (safe || (number ? 'reviewer-' + number : 'reviewer')) + '.csv';
  }

  function drawMethod(count) {
    return 'sha256(kit_id:reviewer_number) mod ' + count + ' over volunteer_pool';
  }

  /* Index of the drawn package: SHA-256 of kitId + ":" + number as a big-endian integer, modulo count. */
  function drawIndex(kitId, number, count) {
    var hex = sha256Hex(utf8(kitId + ':' + number)), m = 0;
    for (var i = 0; i < hex.length; i++) { m = (m * 16 + parseInt(hex.charAt(i), 16)) % count; }
    return m;
  }

  function newReviewerNumber() {
    var v = new Uint32Array(1);
    do { root.crypto.getRandomValues(v); } while (v[0] >= 4294000000);
    return String(100000 + (v[0] % 900000));
  }

  function priorDone(p) {
    return !!(p && p.familiarity && p.exposed);
  }

  function isAnswered(p) {
    if (!priorDone(p) || !p.eligible) { return false; }
    return p.eligible === 'no' || (!!p.reported && !!p.any_unreported);
  }

  function exportRows(state, packages, kitId) {
    var r = state.reviewer, vol = r.role === 'volunteer' && r.number;
    return packages.map(function (pkg) {
      var p = state.packages[pkg.name + '@' + pkg.version] || {};
      var seconds = Math.floor((p.active_ms || 0) / 1000);
      return {
        reviewer: r.name, role: r.role, non_blinded: r.seen === 'yes' ? 'yes' : 'no',
        experience_years: r.years, experience_languages: r.languages, experience_react_native: r.rn,
        experience_android: r.android, experience_cpp: r.cpp, experience: r.experience,
        package: pkg.name, version: pkg.version, training: pkg.training ? 'yes' : 'no',
        familiarity: p.familiarity || '', exposed: p.exposed || '',
        eligible: p.eligible || '', reported: p.reported || '', any_unreported: p.any_unreported || '',
        evidence: JSON.stringify(p.evidence || []), active_seconds: seconds,
        capped: !pkg.training && seconds >= CAP_SECONDS ? 'yes' : 'no',
        files_opened: JSON.stringify(p.opened || []), searches: JSON.stringify(p.searches || []),
        notes: p.notes || '', kit_id: kitId,
        reviewer_number: vol ? r.number : '',
        draw_method: vol ? r.draw_method : '',
        assigned_package: vol ? r.assigned : ''
      };
    });
  }

  /* Literal occurrences of query in text, as [{line, col}] with 1-based lines; at most `limit`. */
  function findLiteral(text, query, caseSensitive, limit) {
    var out = [];
    if (!query) { return out; }
    var hay = caseSensitive ? text : text.toLowerCase();
    var needle = caseSensitive ? query : query.toLowerCase();
    var line = 1, scanned = 0, idx = hay.indexOf(needle), lastLine = 0;
    while (idx !== -1 && out.length < (limit || Infinity)) {
      for (var i = scanned; i < idx; i++) { if (hay.charCodeAt(i) === 10) { line++; } }
      scanned = idx;
      var start = hay.lastIndexOf('\n', idx - 1) + 1;
      if (line !== lastLine) { out.push({ line: line, col: idx - start }); lastLine = line; }
      var nl = hay.indexOf('\n', idx);
      idx = nl === -1 ? -1 : hay.indexOf(needle, nl + 1);
    }
    return out;
  }

  function splitLines(text) {
    var lines = text.split('\n');
    if (lines.length > 1 && lines[lines.length - 1] === '') { lines.pop(); }
    return lines.map(function (l) { return l.charCodeAt(l.length - 1) === 13 ? l.slice(0, -1) : l; });
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slug(s) {
    return 'md-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function inline(s) {
    return s.split('`').map(function (part, i) {
      if (i % 2) { return '<code>' + esc(part) + '</code>'; }
      return esc(part)
        .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, '[image: $1]')
        .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }).join('');
  }

  /* Small markdown renderer: headings, fenced code, tables, lists, paragraphs. All text is escaped; no links. */
  function renderMarkdown(md) {
    var lines = md.replace(/\r\n?/g, '\n').split('\n'), html = [], i = 0;
    function isTableRow(l) { return /^\s*\|.*\|\s*$/.test(l); }
    function cells(l) { return l.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); }
    while (i < lines.length) {
      var l = lines[i], m;
      if (/^\s*```/.test(l)) {
        var code = [];
        for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) { code.push(lines[i]); }
        i++;
        html.push('<pre class="md-code">' + esc(code.join('\n')) + '</pre>');
      } else if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) {
        var n = m[1].length;
        html.push('<h' + n + ' id="' + slug(m[2]) + '">' + inline(m[2]) + '</h' + n + '>');
        i++;
      } else if (isTableRow(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        var head = cells(l), body = [];
        for (i += 2; i < lines.length && isTableRow(lines[i]); i++) { body.push(cells(lines[i])); }
        html.push('<div class="md-table"><table><thead><tr>' + head.map(function (c) {
          return '<th>' + inline(c) + '</th>';
        }).join('') + '</tr></thead><tbody>' + body.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>');
      } else if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        var items = [];
        for (; i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i]); i++) {
          var mm = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
          var box = /^\[[ xX]\]\s*/.test(mm[3]);
          var text = mm[3].replace(/^\[ \]\s*/, '☐ ').replace(/^\[[xX]\]\s*/, '☑ ');
          var mark = /\d/.test(mm[2]) ? mm[2] : box ? '' : '•';
          items.push('<li style="margin-left:' + (mm[1].length * 0.6) + 'em">' +
            (mark ? '<span class="md-mark">' + mark + '</span> ' : '') + inline(text) + '</li>');
        }
        html.push('<ul class="md-list">' + items.join('') + '</ul>');
      } else if (/^\s*$/.test(l)) {
        i++;
      } else {
        var para = [];
        for (; i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*```|\s*([-*]|\d+\.)\s+)/.test(lines[i]) &&
          !isTableRow(lines[i]); i++) { para.push(lines[i]); }
        if (!para.length) { para.push(lines[i]); i++; }
        html.push('<p>' + inline(para.join(' ')) + '</p>');
      }
    }
    return html.join('\n');
  }

  var api = {
    COLUMNS: COLUMNS, CAP_SECONDS: CAP_SECONDS, csvField: csvField, toCsv: toCsv, utf8: utf8,
    sha256Hex: sha256Hex, sha256: sha256, evidenceRef: evidenceRef, fileName: fileName,
    drawIndex: drawIndex, drawMethod: drawMethod, newReviewerNumber: newReviewerNumber, priorDone: priorDone,
    isAnswered: isAnswered,
    exportRows: exportRows, findLiteral: findLiteral, splitLines: splitLines, esc: esc, slug: slug,
    renderMarkdown: renderMarkdown
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; } else { root.Audit = api; }
}(typeof globalThis !== 'undefined' ? globalThis : this));
