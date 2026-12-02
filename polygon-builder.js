/**
 * =====================================================================
 *  RoboCAD — Custom CAD Polygon Builder
 *  Engine: paper.js (canvas interaktif) + maker.js (ekspor DXF/SVG)
 *  Output: array polyline kompatibel dengan cadPolygons.outer existing
 * =====================================================================
 */
(function (global) {
  'use strict';

  /* =========================================================
   *  1. KONFIGURASI GLOBAL
   * ========================================================= */
  const PB_CONFIG = {
    ARC_STEP_DEG: 3,             // Diskretisasi arc tiap 3° (rekomendasi doc)
    GRID_MINOR_MM: 1,            // Snap grid minor
    GRID_MAJOR_MM: 5,            // Snap grid mayor
    ORTHO_ANGLES: [0, 15, 30, 45, 60, 75, 90],
    PX_PER_MM: 4,                // Skala render awal
    ANGLE_CONVENTION: 'autocad', // 'autocad' (0°=+X, CCW) | 'robot' (0°=+Y, CW)
    MIN_ARC_RADIUS_MM: 0.5,
    MAX_HISTORY: 50
  };

  /* =========================================================
   *  2. UTILITAS GEOMETRI
   * ========================================================= */
  const Geo = {
    deg2rad: d => d * Math.PI / 180,
    rad2deg: r => r * 180 / Math.PI,
    dist: (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
    angleOf: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),

    /**
     * Konversi sudut input ke radian sesuai konvensi.
     * - autocad: 0°=+X, CCW positif → standar math
     * - robot:   0°=+Y (depan), CW positif → Δx=L·sin(θ), Δy=L·cos(θ)
     */
    polarToCartesian(length, angleDeg, convention) {
      const a = Geo.deg2rad(angleDeg);
      if (convention === 'robot') {
        return { x: length * Math.sin(a), y: length * Math.cos(a) };
      }
      return { x: length * Math.cos(a), y: length * Math.sin(a) };
    },

    /**
     * Hitung titik pusat busur dari 2 titik ujung + radius + bulge sign.
     * bulge > 0 → arc belok kiri (CCW), bulge < 0 → belok kanan (CW)
     */
    arcCenter(p1, p2, radius, bulgeSign) {
      const d = Geo.dist(p1, p2);
      const half = d / 2;
      if (radius < half) return null; // radius terlalu kecil
      const h = Math.sqrt(radius * radius - half * half);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      // normal vektor (perpendicular)
      const nx = -dy / len, ny = dx / len;
      const sign = bulgeSign >= 0 ? 1 : -1;
      return { x: mid.x + sign * h * nx, y: mid.y + sign * h * ny };
    },

    /**
     * Diskretisasi busur menjadi array titik (polyline).
     * Step = ARC_STEP_DEG (default 3°).
     */
    discretizeArc(p1, p2, radius, bulgeSign, stepDeg = PB_CONFIG.ARC_STEP_DEG) {
      const c = Geo.arcCenter(p1, p2, radius, bulgeSign);
      if (!c) return [p1, p2]; // fallback ke garis lurus
      const a1 = Math.atan2(p1.y - c.y, p1.x - c.x);
      const a2 = Math.atan2(p2.y - c.y, p2.x - c.x);
      const step = Geo.deg2rad(stepDeg);
      const pts = [];
      // tentukan arah sweep
      let start = a1, end = a2;
      if (bulgeSign >= 0) { // CCW
        if (end <= start) end += 2 * Math.PI;
        for (let t = start; t <= end + 1e-9; t += step) {
          pts.push({ x: c.x + radius * Math.cos(t), y: c.y + radius * Math.sin(t) });
        }
      } else { // CW
        if (end >= start) end -= 2 * Math.PI;
        for (let t = start; t >= end - 1e-9; t -= step) {
          pts.push({ x: c.x + radius * Math.cos(t), y: c.y + radius * Math.sin(t) });
        }
      }
      // pastikan titik akhir eksak = p2 (hindari drift numerik)
      pts[pts.length - 1] = { x: p2.x, y: p2.y };
      return pts;
    },

    /** Bounding box dari array titik */
    bbox(pts) {
      if (!pts.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 };
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
    },

    /** Mirror array titik terhadap sumbu Y (kiri-kanan) */
    mirrorX(pts) {
      return pts.map(p => ({ x: -p.x, y: p.y }));
    },

    /** Snap sudut ke kelipatan ortho terdekat */
    snapAngle(angleDeg, angles = PB_CONFIG.ORTHO_ANGLES) {
      const a = ((angleDeg % 360) + 360) % 360;
      let best = angles[0], bestDiff = 999;
      for (const candidate of angles) {
        const diff = Math.min(Math.abs(a - candidate), 360 - Math.abs(a - candidate));
        if (diff < bestDiff) { bestDiff = diff; best = candidate; }
      }
      return best;
    },

    /** Snap koordinat ke grid */
    snapToGrid(x, y, gridMm) {
      return {
        x: Math.round(x / gridMm) * gridMm,
        y: Math.round(y / gridMm) * gridMm
      };
    }
  };

  /* =========================================================
   *  3. COMMAND PARSER (sintaks AutoCAD-like)
   * ========================================================= */
  const CommandParser = {
    /**
     * Parse string input → objek command.
     * Return: { type, ...payload } | null jika tidak valid
     */
    parse(raw, convention = 'autocad') {
      if (!raw || typeof raw !== 'string') return null;
      const s = raw.trim().toUpperCase().replace(/\s+/g, ' ');

      // CLOSE / C
      if (/^(CLOSE|C)$/.test(s)) return { type: 'CLOSE' };
      // MIRROR
      if (s === 'MIRROR') return { type: 'MIRROR' };
      // UNDO
      if (s === 'UNDO' || s === 'U') return { type: 'UNDO' };

      // ARC absolut: ARC x,y R<radius>
      let m = s.match(/^ARC\s+(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s+R\s*(\d+(?:\.\d+)?)(\s+([+-]))?/);
      if (m) return {
        type: 'ARC_ABS',
        target: { x: parseFloat(m[1]), y: parseFloat(m[2]) },
        radius: parseFloat(m[3]),
        bulge: (m[5] === '-') ? -1 : 1
      };

      // Polar + arc: @L<A R<radius>
      m = s.match(/^@\s*(\d+(?:\.\d+)?)\s*<\s*(-?\d+(?:\.\d+)?)\s+R\s*(\d+(?:\.\d+)?)(\s+([+-]))?/);
      if (m) return {
        type: 'ARC_POLAR',
        length: parseFloat(m[1]),
        angleDeg: parseFloat(m[2]),
        radius: parseFloat(m[3]),
        bulge: (m[5] === '-') ? -1 : 1,
        convention
      };

      // Polar: @L<A
      m = s.match(/^@\s*(\d+(?:\.\d+)?)\s*<\s*(-?\d+(?:\.\d+)?)/);
      if (m) return {
        type: 'REL_POLAR',
        length: parseFloat(m[1]),
        angleDeg: parseFloat(m[2]),
        convention
      };

      // Relatif kartesius: @dx,dy
      m = s.match(/^@\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
      if (m) return {
        type: 'REL_CART',
        dx: parseFloat(m[1]),
        dy: parseFloat(m[2])
      };

      // Absolut: x,y
      m = s.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
      if (m) return {
        type: 'ABS',
        x: parseFloat(m[1]),
        y: parseFloat(m[2])
      };

      return null;
    }
  };

  /* =========================================================
   *  4. POLYGON BUILDER (data model + logika bisnis)
   * ========================================================= */
  class PolygonBuilder {
    constructor() {
      this.vertices = [];   // [{x,y}] titik kontrol (awal/akhir segmen)
      this.segments = [];   // [{type:'line'|'arc', from, to, radius?, bulge?}]
      this.isClosed = false;
      this.history = [];
      this.redoStack = [];
      this.convention = PB_CONFIG.ANGLE_CONVENTION;
    }

    _snapshot() {
      return {
        vertices: JSON.parse(JSON.stringify(this.vertices)),
        segments: JSON.parse(JSON.stringify(this.segments)),
        isClosed: this.isClosed
      };
    }
    _pushHistory() {
      this.history.push(this._snapshot());
      if (this.history.length > PB_CONFIG.MAX_HISTORY) this.history.shift();
      this.redoStack = [];
    }

    undo() {
      if (!this.history.length) return false;
      this.redoStack.push(this._snapshot());
      const prev = this.history.pop();
      this.vertices = prev.vertices;
      this.segments = prev.segments;
      this.isClosed = prev.isClosed;
      return true;
    }
    redo() {
      if (!this.redoStack.length) return false;
      this.history.push(this._snapshot());
      const next = this.redoStack.pop();
      this.vertices = next.vertices;
      this.segments = next.segments;
      this.isClosed = next.isClosed;
      return true;
    }

    lastPoint() {
      return this.vertices.length ? this.vertices[this.vertices.length - 1] : null;
    }

    /** Tambah titik awal (absolut) */
    setStart(x, y) {
      if (this.vertices.length) return false;
      this._pushHistory();
      this.vertices.push({ x, y });
      return true;
    }

    /** Tambah segmen garis ke titik absolut */
    addLineTo(x, y) {
      const last = this.lastPoint();
      if (!last) return false;
      if (Geo.dist(last, { x, y }) < 1e-6) return false;
      this._pushHistory();
      this.vertices.push({ x, y });
      this.segments.push({ type: 'line', from: last, to: { x, y } });
      return true;
    }

    /** Tambah segmen arc ke titik absolut */
    addArcTo(x, y, radius, bulge = 1) {
      const last = this.lastPoint();
      if (!last) return false;
      const target = { x, y };
      if (Geo.dist(last, target) < 1e-6) return false;
      if (radius < PB_CONFIG.MIN_ARC_RADIUS_MM) return false;
      const center = Geo.arcCenter(last, target, radius, bulge);
      if (!center) return false; // radius terlalu kecil
      this._pushHistory();
      this.vertices.push(target);
      this.segments.push({ type: 'arc', from: last, to: target, radius, bulge, center });
      return true;
    }

    /** Tutup poligon (segmen dari last → first) */
    close() {
      if (this.isClosed || this.vertices.length < 3) return false;
      const first = this.vertices[0];
      const last = this.lastPoint();
      this._pushHistory();
      this.segments.push({ type: 'line', from: last, to: first });
      this.isClosed = true;
      return true;
    }

    /** Mirror seluruh geometri terhadap sumbu Y (kiri-kanan) */
    mirrorX() {
      if (!this.vertices.length) return false;
      this._pushHistory();
      this.vertices = Geo.mirrorX(this.vertices);
      this.segments = this.segments.map(seg => {
        const from = { x: -seg.from.x, y: seg.from.y };
        const to = { x: -seg.to.x, y: seg.to.y };
        if (seg.type === 'line') return { type: 'line', from, to };
        // arc: flip bulge sign karena mirror membalik orientasi
        const center = { x: -seg.center.x, y: seg.center.y };
        return { type: 'arc', from, to, radius: seg.radius, bulge: -seg.bulge, center };
      });
      return true;
    }

    /** Eksekusi command hasil parse */
    execCommand(cmd) {
      if (!cmd) return { ok: false, msg: 'Perintah tidak dikenali' };
      switch (cmd.type) {
        case 'ABS': {
          if (!this.vertices.length) {
            return { ok: this.setStart(cmd.x, cmd.y), msg: this.vertices.length ? 'Titik awal ditetapkan' : 'Gagal' };
          }
          return { ok: this.addLineTo(cmd.x, cmd.y), msg: 'Garis ke titik absolut' };
        }
        case 'REL_CART': {
          const last = this.lastPoint();
          if (!last) return { ok: false, msg: 'Belum ada titik awal' };
          return { ok: this.addLineTo(last.x + cmd.dx, last.y + cmd.dy), msg: 'Garis relatif' };
        }
        case 'REL_POLAR': {
          const last = this.lastPoint();
          if (!last) return { ok: false, msg: 'Belum ada titik awal' };
          const delta = Geo.polarToCartesian(cmd.length, cmd.angleDeg, cmd.convention || this.convention);
          return { ok: this.addLineTo(last.x + delta.x, last.y + delta.y), msg: 'Garis polar' };
        }
        case 'ARC_POLAR': {
          const last = this.lastPoint();
          if (!last) return { ok: false, msg: 'Belum ada titik awal' };
          const delta = Geo.polarToCartesian(cmd.length, cmd.angleDeg, cmd.convention || this.convention);
          return { ok: this.addArcTo(last.x + delta.x, last.y + delta.y, cmd.radius, cmd.bulge), msg: 'Arc polar' };
        }
        case 'ARC_ABS': {
          return { ok: this.addArcTo(cmd.target.x, cmd.target.y, cmd.radius, cmd.bulge), msg: 'Arc absolut' };
        }
        case 'CLOSE':
          return { ok: this.close(), msg: this.isClosed ? 'Poligon ditutup' : 'Minimal 3 titik' };
        case 'MIRROR':
          return { ok: this.mirrorX(), msg: 'Mirror kiri-kanan' };
        case 'UNDO':
          return { ok: this.undo(), msg: 'Undo' };
        default:
          return { ok: false, msg: 'Command tidak dikenal' };
      }
    }

    /**
     * Flatten semua segmen menjadi array titik polyline (untuk DXF/3D/extrude).
     * Arc didiskretisasi tiap ARC_STEP_DEG.
     */
    toPolyline() {
      if (!this.segments.length) return [];
      const pts = [];
      for (const seg of this.segments) {
        if (seg.type === 'line') {
          if (!pts.length) pts.push({ x: seg.from.x, y: seg.from.y });
          pts.push({ x: seg.to.x, y: seg.to.y });
        } else if (seg.type === 'arc') {
          const arcPts = Geo.discretizeArc(seg.from, seg.to, seg.radius, seg.bulge);
          if (!pts.length) pts.push(arcPts[0]);
          for (let i = 1; i < arcPts.length; i++) pts.push(arcPts[i]);
        }
      }
      return pts;
    }

    /** Reset total */
    clear() {
      this._pushHistory();
      this.vertices = [];
      this.segments = [];
      this.isClosed = false;
    }

    /** Statistik */
    stats() {
      const pts = this.toPolyline();
      const bb = Geo.bbox(pts);
      let length = 0;
      for (let i = 1; i < pts.length; i++) length += Geo.dist(pts[i - 1], pts[i]);
      return {
        vertexCount: this.vertices.length,
        segmentCount: this.segments.length,
        polylinePoints: pts.length,
        perimeter: length,
        bbox: bb,
        isClosed: this.isClosed
      };
    }
  }

  /* =========================================================
   *  5. UI CONTROLLER (paper.js canvas + command line + table)
   * ========================================================= */
  class PolygonUI {
    constructor(builder, mountEl) {
      this.builder = builder;
      this.mount = mountEl;
      this.paper = null;         // PaperScope
      this.scope = null;
      this.gridSize = PB_CONFIG.GRID_MINOR_MM;
      this.snapEnabled = true;
      this.orthoLock = false;
      this.showPreview = true;
      this.previewPath = null;
      this.rubberBand = null;
      this.vertexMarkers = [];
      this.segmentPaths = [];
      this.onApply = null;       // callback saat user klik "Apply to Chassis"
      this.onStatsChange = null;
    }

    /* ---------- Inisialisasi ---------- */
    init() {
      this._buildDOM();
      this._initPaper();
      this._bindEvents();
      this._render();
      this._updateStats();
    }

    _buildDOM() {
      this.mount.innerHTML = '';
      this.mount.className = 'pb-root';
      this.mount.innerHTML = `
        <div class="pb-toolbar">
          <button class="pb-btn" data-act="mirror" title="Mirror Kiri-Kanan (sumbu Y)">⇋ Mirror</button>
          <button class="pb-btn" data-act="close" title="Tutup poligon (C)">⤾ Close</button>
          <button class="pb-btn" data-act="undo" title="Undo (Ctrl+Z)">↶ Undo</button>
          <button class="pb-btn" data-act="redo" title="Redo (Ctrl+Y)">↷ Redo</button>
          <button class="pb-btn" data-act="clear" title="Hapus semua">🗑 Clear</button>
          <span class="pb-sep"></span>
          <label class="pb-chk"><input type="checkbox" data-tog="snap" checked> Snap Grid</label>
          <label class="pb-chk"><input type="checkbox" data-tog="ortho"> Ortho</label>
          <label class="pb-chk"><input type="checkbox" data-tog="preview" checked> Preview</label>
          <span class="pb-sep"></span>
          <select data-sel="grid">
            <option value="1">Grid 1 mm</option>
            <option value="2">Grid 2 mm</option>
            <option value="5" selected>Grid 5 mm</option>
            <option value="10">Grid 10 mm</option>
          </select>
          <select data-sel="conv">
            <option value="autocad" selected>AutoCAD (0°=+X, CCW)</option>
            <option value="robot">Robot (0°=+Y, CW)</option>
          </select>
          <span class="pb-sep"></span>
          <button class="pb-btn pb-btn-primary" data-act="apply">✓ Apply to Chassis</button>
          <button class="pb-btn" data-act="dxf">📐 DXF</button>
          <button class="pb-btn" data-act="svg">🖨️ SVG</button>
        </div>
        <div class="pb-main">
          <div class="pb-canvas-wrap">
            <canvas id="pb-canvas"></canvas>
            <div class="pb-status" data-status>Siap. Klik kanvas atau ketik perintah.</div>
          </div>
          <aside class="pb-side">
            <div class="pb-cmd">
              <label>Command Line <small>(contoh: <code>@30&lt;0</code>, <code>@40,20</code>, <code>ARC 50,30 R20</code>)</small></label>
              <div class="pb-cmd-row">
                <input type="text" data-cmd placeholder="ketik perintah, Enter untuk eksekusi" autocomplete="off" spellcheck="false">
                <button class="pb-btn" data-act="exec">↵</button>
              </div>
              <div class="pb-cmd-history" data-cmdhist></div>
            </div>
            <div class="pb-table-wrap">
              <label>Daftar Segmen <small>(klik baris untuk edit)</small></label>
              <table class="pb-table" data-segtable>
                <thead><tr><th>#</th><th>Tipe</th><th>Dari (X,Y)</th><th>Ke (X,Y)</th><th>R</th><th>Panjang</th><th></th></tr></thead>
                <tbody></tbody>
              </table>
            </div>
            <div class="pb-stats" data-stats></div>
          </aside>
        </div>
      `;
      // cache refs
      this.$ = sel => this.mount.querySelector(sel);
      this.canvas = this.$('#pb-canvas');
      this.$status = this.$('[data-status]');
      this.$cmd = this.$('[data-cmd]');
      this.$cmdHist = this.$('[data-cmdhist]');
      this.$segTable = this.$('[data-segtable] tbody');
      this.$stats = this.$('[data-stats]');
    }

    _initPaper() {
      // Pastikan paper.js sudah dimuat
      if (typeof paper === 'undefined') {
        this._setStatus('⚠️ paper.js belum dimuat. Tambahkan <script src="https://cdn.jsdelivr.net/npm/paper@0.12.17/dist/paper-full.min.js"> sebelum polygon-builder.js', true);
        return;
      }
      this.paper = new paper.PaperScope();
      this.paper.setup(this.canvas);
      this.scope = this.paper;
      this._resizeCanvas();
      window.addEventListener('resize', () => this._resizeCanvas());
    }

    _resizeCanvas() {
      const wrap = this.$('.pb-canvas-wrap');
      const w = wrap.clientWidth;
      const h = Math.max(420, wrap.clientHeight || 520);
      this.canvas.width = w;
      this.canvas.height = h;
      if (this.scope) {
        this.scope.view.viewSize = new this.scope.Size(w, h);
        this._resetView();
        this._render();
      }
    }

    _resetView() {
      // Pusat kanvas = origin (0,0) dunia, Y-up
      const w = this.canvas.width, h = this.canvas.height;
      this.viewCenter = { x: w / 2, y: h / 2 };
      this.scale = PB_CONFIG.PX_PER_MM;
    }

    /* Konversi dunia (mm, Y-up) <-> layar (px, Y-down) */
    worldToScreen(p) {
      return {
        x: this.viewCenter.x + p.x * this.scale,
        y: this.viewCenter.y - p.y * this.scale
      };
    }
    screenToWorld(sx, sy) {
      return {
        x: (sx - this.viewCenter.x) / this.scale,
        y: (this.viewCenter.y - sy) / this.scale
      };
    }

    /* ---------- Event binding ---------- */
    _bindEvents() {
      // Toolbar buttons
      this.mount.addEventListener('click', e => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        this._handleAction(act);
      });
      // Toggles
      this.mount.addEventListener('change', e => {
        const tog = e.target.dataset.tog;
        if (!tog) return;
        this[tog === 'snap' ? 'snapEnabled' : tog === 'ortho' ? 'orthoLock' : 'showPreview'] = e.target.checked;
        this._render();
      });
      // Selects
      this.$('[data-sel="grid"]').addEventListener('change', e => {
        this.gridSize = parseFloat(e.target.value);
        this._render();
      });
      this.$('[data-sel="conv"]').addEventListener('change', e => {
        this.builder.convention = e.target.value;
        this._render();
      });
      // Command line
      this.$cmd.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._execCommandFromInput();
        } else if (e.key === 'Escape') {
          this.$cmd.value = '';
        }
      });
      this.$('[data-act="exec"]').addEventListener('click', () => this._execCommandFromInput());

      // Canvas interaction
      this.canvas.addEventListener('mousedown', e => this._onCanvasMouseDown(e));
      this.canvas.addEventListener('mousemove', e => this._onCanvasMouseMove(e));
      this.canvas.addEventListener('wheel', e => this._onCanvasWheel(e), { passive: false });
      this.canvas.addEventListener('contextmenu', e => e.preventDefault());
      // Keyboard
      window.addEventListener('keydown', e => this._onKeyDown(e));

      // Segment table edit
      this.$segTable.addEventListener('click', e => {
        const del = e.target.closest('[data-del]');
        if (del) {
          const idx = parseInt(del.dataset.del, 10);
          this._deleteSegment(idx);
        }
      });
    }

    _handleAction(act) {
      let res;
      switch (act) {
        case 'mirror': res = this.builder.execCommand({ type: 'MIRROR' }); break;
        case 'close': res = this.builder.execCommand({ type: 'CLOSE' }); break;
        case 'undo': res = this.builder.execCommand({ type: 'UNDO' }); break;
        case 'redo': res = { ok: this.builder.redo(), msg: 'Redo' }; break;
        case 'clear': this.builder.clear(); res = { ok: true, msg: 'Dihapus' }; break;
        case 'apply': this._applyToChassis(); return;
        case 'dxf': this._exportDXF(); return;
        case 'svg': this._exportSVG(); return;
      }
      if (res) this._setStatus((res.ok ? '✓ ' : '✗ ') + res.msg, !res.ok);
      this._render();
      this._updateStats();
    }

    _execCommandFromInput() {
      const raw = this.$cmd.value.trim();
      if (!raw) return;
      const cmd = CommandParser.parse(raw, this.builder.convention);
      const res = this.builder.execCommand(cmd);
      this._setStatus((res.ok ? '✓ ' : '✗ ') + res.msg + ' — ' + raw, !res.ok);
      this._appendCmdHistory(raw, res.ok);
      this.$cmd.value = '';
      this._render();
      this._updateStats();
    }

    _appendCmdHistory(raw, ok) {
      const div = document.createElement('div');
      div.className = 'pb-cmdhist-item ' + (ok ? 'ok' : 'err');
      div.textContent = (ok ? '✓ ' : '✗ ') + raw;
      div.addEventListener('click', () => { this.$cmd.value = raw; this.$cmd.focus(); });
      this.$cmdHist.prepend(div);
      while (this.$cmdHist.children.length > 12) this.$cmdHist.lastChild.remove();
    }

    /* ---------- Canvas interaction ---------- */
    _onCanvasMouseDown(e) {
      if (!this.scope) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      let w = this.screenToWorld(sx, sy);

      // Klik kanan / tengah = pan (sederhana: reset view)
      if (e.button === 2) { this._resetView(); this._render(); return; }

      if (this.snapEnabled) w = Geo.snapToGrid(w.x, w.y, this.gridSize);

      // Jika belum ada titik, jadikan titik awal
      if (!this.builder.vertices.length) {
        const res = this.builder.execCommand({ type: 'ABS', x: w.x, y: w.y });
        this._setStatus('✓ Titik awal: (' + w.x.toFixed(1) + ', ' + w.y.toFixed(1) + ')');
      } else {
        // Tambah garis ke titik yang diklik
        const res = this.builder.execCommand({ type: 'ABS', x: w.x, y: w.y });
        if (res.ok) this._setStatus('✓ Garis ke (' + w.x.toFixed(1) + ', ' + w.y.toFixed(1) + ')');
      }
      this._render();
      this._updateStats();
    }

    _onCanvasMouseMove(e) {
      if (!this.scope) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      let w = this.screenToWorld(sx, sy);
      if (this.snapEnabled) w = Geo.snapToGrid(w.x, w.y, this.gridSize);
      this._mouseWorld = w;

      let angleDeg = 0, length = 0;
      const last = this.builder.lastPoint();
      if (last) {
        const dx = w.x - last.x, dy = w.y - last.y;
        length = Math.hypot(dx, dy);
        // sudut sesuai konvensi
        if (this.builder.convention === 'robot') {
          angleDeg = Geo.rad2deg(Math.atan2(dx, dy)); // 0° = +Y
        } else {
          angleDeg = Geo.rad2deg(Math.atan2(dy, dx)); // 0° = +X
        }
        if (this.orthoLock && length > 0.1) {
          // snap ke ortho terdekat
          const snapped = this._snapToOrtho(last, w);
          w = snapped;
        }
      }
      this._setStatus(`X: ${w.x.toFixed(1)} mm  Y: ${w.y.toFixed(1)} mm` +
        (last ? `  |  L: ${length.toFixed(1)} mm  θ: ${angleDeg.toFixed(1)}°` : '') +
        (this.orthoLock ? '  [ORTHO]' : '') +
        (this.snapEnabled ? `  [GRID ${this.gridSize}mm]` : ''));
      this._renderPreview(w);
    }

    _snapToOrtho(from, to) {
      const dx = to.x - from.x, dy = to.y - from.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return to;
      let angRad = Math.atan2(dy, dx);
      let angDeg = Geo.rad2deg(angRad);
      // cari kelipatan 15° terdekat
      const snapped = Math.round(angDeg / 15) * 15;
      const rad = Geo.deg2rad(snapped);
      return { x: from.x + len * Math.cos(rad), y: from.y + len * Math.sin(rad) };
    }

    _onCanvasWheel(e) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      this.scale *= factor;
      this.scale = Math.max(0.5, Math.min(40, this.scale));
      this._render();
    }

    _onKeyDown(e) {
      if (document.activeElement === this.$cmd) return;
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); this._handleAction('undo'); }
      else if (e.ctrlKey && e.key === 'y') { e.preventDefault(); this._handleAction('redo'); }
      else if (e.key === 'c' || e.key === 'C') this._handleAction('close');
      else if (e.key === 'm' || e.key === 'M') this._handleAction('mirror');
      else if (e.key === 'Escape') { this.$cmd.value = ''; this.$cmd.blur(); }
    }

    /* ---------- Rendering (paper.js) ---------- */
    _render() {
      if (!this.scope) return;
      this.scope.project.clear();
      this._drawGrid();
      this._drawAxes();
      this._drawSegments();
      this._drawVertices();
      if (this._mouseWorld && this.builder.vertices.length && !this.builder.isClosed) {
        this._renderPreview(this._mouseWorld);
      }
      this.scope.view.draw();
    }

    _drawGrid() {
      const P = this.scope;
      const w = this.canvas.width, h = this.canvas.height;
      const minorPx = this.gridSize * this.scale;
      if (minorPx < 4) return; // terlalu rapat
      const originScreen = this.worldToScreen({ x: 0, y: 0 });
      const color = new P.Color(0.85, 0.88, 0.92);
      const colorMajor = new P.Color(0.7, 0.75, 0.82);
      // vertikal
      const startX = originScreen.x % minorPx;
      for (let x = startX; x < w; x += minorPx) {
        const isMajor = Math.abs(Math.round((x - originScreen.x) / minorPx) % (PB_CONFIG.GRID_MAJOR_MM / this.gridSize)) < 0.01;
        const seg = new P.Path.Line(new P.Point(x, 0), new P.Point(x, h));
        seg.strokeColor = isMajor ? colorMajor : color;
        seg.strokeWidth = isMajor ? 0.8 : 0.4;
      }
      const startY = originScreen.y % minorPx;
      for (let y = startY; y < h; y += minorPx) {
        const isMajor = Math.abs(Math.round((y - originScreen.y) / minorPx) % (PB_CONFIG.GRID_MAJOR_MM / this.gridSize)) < 0.01;
        const seg = new P.Path.Line(new P.Point(0, y), new P.Point(w, y));
        seg.strokeColor = isMajor ? colorMajor : color;
        seg.strokeWidth = isMajor ? 0.8 : 0.4;
      }
    }

    _drawAxes() {
      const P = this.scope;
      const w = this.canvas.width, h = this.canvas.height;
      const o = this.worldToScreen({ x: 0, y: 0 });
      const xAxis = new P.Path.Line(new P.Point(0, o.y), new P.Point(w, o.y));
      xAxis.strokeColor = new P.Color(0.85, 0.2, 0.2);
      xAxis.strokeWidth = 1;
      const yAxis = new P.Path.Line(new P.Point(o.x, 0), new P.Point(o.x, h));
      yAxis.strokeColor = new P.Color(0.2, 0.6, 0.2);
      yAxis.strokeWidth = 1;
      // label
      const lx = new P.PointText(new P.Point(w - 14, o.y - 6));
      lx.content = '+X'; lx.fillColor = 'red'; lx.fontSize = 11;
      const ly = new P.PointText(new P.Point(o.x + 6, 14));
      ly.content = '+Y'; ly.fillColor = 'green'; ly.fontSize = 11;
      const lo = new P.PointText(new P.Point(o.x + 4, o.y + 12));
      lo.content = '0,0'; lo.fillColor = '#555'; lo.fontSize = 10;
    }

    _drawSegments() {
      const P = this.scope;
      for (const seg of this.builder.segments) {
        const a = this.worldToScreen(seg.from);
        const b = this.worldToScreen(seg.to);
        if (seg.type === 'line') {
          const path = new P.Path.Line(new P.Point(a.x, a.y), new P.Point(b.x, b.y));
          path.strokeColor = new P.Color(0.1, 0.3, 0.7);
          path.strokeWidth = 1.6;
        } else if (seg.type === 'arc') {
          // diskretisasi untuk visualisasi
          const pts = Geo.discretizeArc(seg.from, seg.to, seg.radius, seg.bulge);
          const path = new P.Path();
          for (const p of pts) {
            const s = this.worldToScreen(p);
            path.add(new P.Point(s.x, s.y));
          }
          path.strokeColor = new P.Color(0.7, 0.2, 0.6);
          path.strokeWidth = 1.6;
        }
      }
    }

    _drawVertices() {
      const P = this.scope;
      this.builder.vertices.forEach((v, i) => {
        const s = this.worldToScreen(v);
        const c = new P.Path.Circle(new P.Point(s.x, s.y), i === 0 ? 5 : 3.5);
        c.fillColor = i === 0 ? new P.Color(0.1, 0.7, 0.3) : new P.Color(0.2, 0.4, 0.9);
        c.strokeColor = 'white';
        c.strokeWidth = 1;
        const lbl = new P.PointText(new P.Point(s.x + 6, s.y - 6));
        lbl.content = `P${i} (${v.x.toFixed(1)},${v.y.toFixed(1)})`;
        lbl.fillColor = '#333';
        lbl.fontSize = 10;
      });
    }

    _renderPreview(nextWorld) {
      // hapus preview lama
      if (this._previewGroup) { this._previewGroup.remove(); this._previewGroup = null; }
      if (!this.showPreview || !this.builder.vertices.length || this.builder.isClosed) return;
      const P = this.scope;
      const last = this.builder.lastPoint();
      const a = this.worldToScreen(last);
      const b = this.worldToScreen(nextWorld);
      const g = new P.Group();
      const line = new P.Path.Line(new P.Point(a.x, a.y), new P.Point(b.x, b.y));
      line.strokeColor = new P.Color(0.9, 0.5, 0.1, 0.7);
      line.strokeWidth = 1;
      line.dashArray = [4, 3];
      g.addChild(line);
      // label panjang + sudut
      const dx = nextWorld.x - last.x, dy = nextWorld.y - last.y;
      const len = Math.hypot(dx, dy);
      let ang;
      if (this.builder.convention === 'robot') ang = Geo.rad2deg(Math.atan2(dx, dy));
      else ang = Geo.rad2deg(Math.atan2(dy, dx));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const lbl = new P.PointText(new P.Point(mid.x + 6, mid.y - 6));
      lbl.content = `${len.toFixed(1)}mm ∠${ang.toFixed(1)}°`;
      lbl.fillColor = new P.Color(0.9, 0.4, 0.1);
      lbl.fontSize = 11;
      g.addChild(lbl);
      this._previewGroup = g;
      this.scope.view.draw();
    }

    /* ---------- Tabel segmen ---------- */
    _updateStats() {
      const s = this.builder.stats();
      this.$stats.innerHTML = `
        <div><b>Vertices:</b> ${s.vertexCount}</div>
        <div><b>Segmen:</b> ${s.segmentCount} (${s.segmentCount - (s.isClosed ? 0 : 0)} garis/arc)</div>
        <div><b>Titik polyline:</b> ${s.polylinePoints} (setelah diskretisasi arc)</div>
        <div><b>Keliling:</b> ${s.perimeter.toFixed(1)} mm</div>
        <div><b>BBox:</b> ${s.bbox.w.toFixed(1)} × ${s.bbox.h.toFixed(1)} mm</div>
        <div><b>Status:</b> ${s.isClosed ? '🟢 Tertutup (siap extrude)' : '🟡 Terbuka'}</div>
      `;
      this._renderSegTable();
      if (this.onStatsChange) this.onStatsChange(s);
    }

    _renderSegTable() {
      const rows = this.builder.segments.map((seg, i) => {
        const a = seg.from, b = seg.to;
        const len = Geo.dist(a, b);
        const rCell = seg.type === 'arc' ? `R${seg.radius.toFixed(1)}` : '—';
        return `<tr>
          <td>${i + 1}</td>
          <td>${seg.type === 'arc' ? '⌒ Arc' : '— Garis'}</td>
          <td>${a.x.toFixed(1)}, ${a.y.toFixed(1)}</td>
          <td>${b.x.toFixed(1)}, ${b.y.toFixed(1)}</td>
          <td>${rCell}</td>
          <td>${len.toFixed(1)} mm</td>
          <td><button data-del="${i}" title="Hapus segmen">✕</button></td>
        </tr>`;
      }).join('');
      this.$segTable.innerHTML = rows || '<tr><td colspan="7" style="text-align:center;color:#888">Belum ada segmen</td></tr>';
    }

    _deleteSegment(idx) {
      if (idx < 0 || idx >= this.builder.segments.length) return;
      // rebuild dari awal: hapus segmen ke-idx, lalu reconstruct vertices
      this.builder._pushHistory();
      const segs = this.builder.segments.slice();
      segs.splice(idx, 1);
      // reconstruct vertices dari segmen yang tersisa
      const verts = [];
      if (segs.length) {
        verts.push({ x: segs[0].from.x, y: segs[0].from.y });
        for (const s of segs) verts.push({ x: s.to.x, y: s.to.y });
      }
      this.builder.segments = segs;
      this.builder.vertices = verts;
      this.builder.isClosed = false;
      this._render();
      this._updateStats();
      this._setStatus('✓ Segmen #' + (idx + 1) + ' dihapus');
    }

    /* ---------- Ekspor ---------- */
    _applyToChassis() {
      if (!this.builder.isClosed) {
        this._setStatus('✗ Poligon harus ditutup dulu (klik ⤾ Close atau ketik C)', true);
        return;
      }
      const pts = this.builder.toPolyline();
      if (pts.length < 3) {
        this._setStatus('✗ Minimal 3 titik untuk poligon valid', true);
        return;
      }
      // Panggil callback integrasi — existing akan menerima pts sebagai cadPolygons.outer
      if (typeof this.onApply === 'function') {
        this.onApply(pts, this.builder.stats());
        this._setStatus('✓ Poligon diterapkan ke sasis (' + pts.length + ' titik)');
      } else {
        // fallback: log saja
        console.log('[PolygonBuilder] Output polyline:', pts);
        this._setStatus('✓ onApply callback belum diset. Polyline dicetak ke console (F12).');
      }
    }

    _exportDXF() {
      if (typeof maker === 'undefined') {
        this._setStatus('✗ maker.js belum dimuat', true);
        return;
      }
      const pts = this.builder.toPolyline();
      if (!pts.length) { this._setStatus('✗ Tidak ada geometri', true); return; }
      // bangun polyline tertutup via maker.js
      const poly = pts.map(p => [p.x, p.y]);
      if (this.builder.isClosed) poly.push(poly[0]);
      const polyline = { polyLine: poly };
      const dxf = maker.exporter.toDXF({ polygons: [polyline] });
      this._download('custom_polygon.dxf', dxf, 'application/dxf');
      this._setStatus('✓ DXF diekspor (' + pts.length + ' titik)');
    }

    _exportSVG() {
      if (typeof maker === 'undefined') {
        this._setStatus('✗ maker.js belum dimuat', true);
        return;
      }
      const pts = this.builder.toPolyline();
      if (!pts.length) { this._setStatus('✗ Tidak ada geometri', true); return; }
      const poly = pts.map(p => [p.x, p.y]);
      if (this.builder.isClosed) poly.push(poly[0]);
      const bb = Geo.bbox(pts);
      const svg = maker.exporter.toSVG({
        polygons: [{ polyLine: poly }],
        viewBox: [bb.minX - 5, bb.minY - 5, bb.w + 10, bb.h + 10]
      });
      this._download('custom_polygon.svg', svg, 'image/svg+xml');
      this._setStatus('✓ SVG diekspor');
    }

    _download(filename, content, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
    }

    _setStatus(msg, isError = false) {
      this.$status.textContent = msg;
      this.$status.style.color = isError ? '#c33' : '#355';
    }
  }

  /* =========================================================
   *  6. EXPORT PUBLIC API
   * ========================================================= */
  global.RoboCAD = global.RoboCAD || {};
  global.RoboCAD.PolygonBuilder = PolygonBuilder;
  global.RoboCAD.PolygonUI = PolygonUI;
  global.RoboCAD.PB_CONFIG = PB_CONFIG;
  global.RoboCAD.Geo = Geo;
  global.RoboCAD.CommandParser = CommandParser;

})(window);
