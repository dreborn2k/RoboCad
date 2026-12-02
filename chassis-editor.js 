/**
 * Chassis Editor — Full CAD 2D Editor
 * Engine: paper.js
 */
(function() {
  'use strict';

  // ============================================================
  // STATE
  // ============================================================
  const state = {
    tool: 'select',
    gridSize: 5,
    showGrid: true,
    snap: { grid: true, object: false, endpoint: true, middle: false, perpendicular: false, ortho: false },
    filletRadius: 5,
    wheelDia: 65,
    wheelWidth: 26,
    objects: [],
    wheels: [],
    history: [],
    redoStack: [],
    selectedObject: null,
    drawingState: null
  };

  // ============================================================
  // INIT
  // ============================================================
  let scope;
  window.addEventListener('load', () => {
    if (typeof paper === 'undefined') {
      alert('paper.js belum dimuat');
      return;
    }
    scope = new paper.PaperScope();
    scope.setup(document.getElementById('editorCanvas'));
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    initUI();
    initTools();
    initKeyboard();
    render();
  });

  function resizeCanvas() {
    const wrap = document.querySelector('.canvas-wrap');
    scope.view.viewSize = new scope.Size(wrap.clientWidth, wrap.clientHeight);
    render();
  }

  // ============================================================
  // UI BINDINGS
  // ============================================================
  function initUI() {
    // Toolbar buttons
    document.querySelectorAll('[data-tool]').forEach(btn => {
      btn.addEventListener('click', () => setTool(btn.dataset.tool));
    });
    document.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => handleAction(btn.dataset.action));
    });
    // Snap checkboxes
    ['snapGrid', 'snapObject', 'snapEndpoint', 'snapMiddle', 'snapPerpendicular', 'orthoLock'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => {
          const key = id.replace('snap', '').replace('Lock', '').toLowerCase();
          state.snap[key] = el.checked;
          updateStatus();
        });
      }
    });
    // Settings
    document.getElementById('filletRadius').addEventListener('input', e => state.filletRadius = parseFloat(e.target.value));
    document.getElementById('gridSize').addEventListener('change', e => {
      state.gridSize = parseFloat(e.target.value);
      document.getElementById('statusGrid').textContent = state.gridSize + 'mm';
      render();
    });
    document.getElementById('wheelDia').addEventListener('input', e => state.wheelDia = parseFloat(e.target.value));
    document.getElementById('wheelWidth').addEventListener('input', e => state.wheelWidth = parseFloat(e.target.value));
    // Command line
    document.getElementById('cmdInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        executeCommand(e.target.value);
        e.target.value = '';
      }
    });
    document.getElementById('cmdExec').addEventListener('click', () => {
      const input = document.getElementById('cmdInput');
      executeCommand(input.value);
      input.value = '';
    });
    // Apply & Close
    document.getElementById('btnApplyToRoboCAD').addEventListener('click', applyToRoboCAD);
    document.getElementById('btnClose').addEventListener('click', () => window.close());
  }

  function setTool(toolName) {
    state.tool = toolName;
    state.drawingState = null;
    document.querySelectorAll('[data-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === toolName);
    });
    document.getElementById('currentTool').textContent = toolName.charAt(0).toUpperCase() + toolName.slice(1);
    document.getElementById('statusTool').textContent = toolName.charAt(0).toUpperCase() + toolName.slice(1);
    updateStatus();
  }

  function handleAction(action) {
    switch(action) {
      case 'new':
        if (confirm('Hapus semua objek?')) {
          state.objects = [];
          state.wheels = [];
          render();
        }
        break;
      case 'save':
        applyToRoboCAD();
        break;
      case 'export-dxf':
        exportDXF();
        break;
      case 'export-svg':
        exportSVG();
        break;
      case 'zoom-in':
        scope.view.zoom *= 1.2;
        break;
      case 'zoom-out':
        scope.view.zoom /= 1.2;
        break;
      case 'zoom-fit':
        scope.view.zoom = 1;
        scope.view.center = new scope.Point(0, 0);
        break;
      case 'toggle-grid':
        state.showGrid = !state.showGrid;
        render();
        break;
      case 'wheel-mirror':
        mirrorWheels();
        break;
    }
  }

  // ============================================================
  // TOOLS
  // ============================================================
  function initTools() {
    scope.view.onMouseDown = onMouseDown;
    scope.view.onMouseMove = onMouseMove;
    scope.view.onKeyDown = onKeyDown;
  }

  function onMouseDown(event) {
    const point = event.point;
    const snapped = snapPoint(point);

    switch(state.tool) {
      case 'line':
        if (!state.drawingState) {
          state.drawingState = { start: snapped };
        } else {
          addObject({ type: 'line', start: state.drawingState.start, end: snapped });
          state.drawingState = null;
        }
        break;
      case 'polyline':
        if (!state.drawingState) {
          state.drawingState = { points: [snapped] };
        } else {
          state.drawingState.points.push(snapped);
        }
        break;
      case 'rect':
        if (!state.drawingState) {
          state.drawingState = { start: snapped };
        } else {
          const end = snapped;
          addObject({
            type: 'rect',
            x: Math.min(state.drawingState.start.x, end.x),
            y: Math.min(state.drawingState.start.y, end.y),
            w: Math.abs(end.x - state.drawingState.start.x),
            h: Math.abs(end.y - state.drawingState.start.y)
          });
          state.drawingState = null;
        }
        break;
      case 'circle':
        if (!state.drawingState) {
          state.drawingState = { center: snapped };
        } else {
          const radius = snapped.subtract(state.drawingState.center).length;
          addObject({ type: 'circle', center: state.drawingState.center, radius });
          state.drawingState = null;
        }
        break;
      case 'arc3p':
        if (!state.drawingState) {
          state.drawingState = { points: [snapped] };
        } else {
          state.drawingState.points.push(snapped);
          if (state.drawingState.points.length === 3) {
            addObject({ type: 'arc3p', points: state.drawingState.points });
            state.drawingState = null;
          }
        }
        break;
      case 'wheel-place':
        state.wheels.push({ x: snapped.x, y: snapped.y, dia: state.wheelDia, width: state.wheelWidth });
        render();
        break;
      case 'delete':
        deleteObjectAt(point);
        break;
    }
    render();
  }

  function onMouseMove(event) {
    const point = event.point;
    const snapped = snapPoint(point);
    document.getElementById('cursorX').textContent = snapped.x.toFixed(1) + ' mm';
    document.getElementById('cursorY').textContent = snapped.y.toFixed(1) + ' mm';
    if (state.drawingState && state.drawingState.start) {
      const len = snapped.subtract(state.drawingState.start).length;
      const ang = Math.atan2(snapped.y - state.drawingState.start.y, snapped.x - state.drawingState.start.x) * 180 / Math.PI;
      document.getElementById('cursorLength').textContent = len.toFixed(1) + ' mm';
      document.getElementById('cursorAngle').textContent = ang.toFixed(1) + '°';
    }
    render();
  }

  function onKeyDown(event) {
    if (event.key === 'escape') {
      state.drawingState = null;
      render();
    } else if (event.key === 'enter' && state.tool === 'polyline' && state.drawingState) {
      addObject({ type: 'polyline', points: state.drawingState.points });
      state.drawingState = null;
      render();
    }
  }

  // ============================================================
  // OBJECTS
  // ============================================================
  function addObject(obj) {
    state.objects.push(obj);
    pushHistory();
    updateObjectList();
    updateStatus();
  }

  function deleteObjectAt(point) {
    // Simple hit test
    for (let i = state.objects.length - 1; i >= 0; i--) {
      const obj = state.objects[i];
      if (hitTest(obj, point)) {
        state.objects.splice(i, 1);
        pushHistory();
        updateObjectList();
        updateStatus();
        return;
      }
    }
  }

  function hitTest(obj, point) {
    // Simplified hit test
    if (obj.type === 'line') {
      const dist = distanceToLine(point, obj.start, obj.end);
      return dist < 5 / scope.view.zoom;
    } else if (obj.type === 'circle') {
      const dist = point.subtract(obj.center).length;
      return Math.abs(dist - obj.radius) < 5 / scope.view.zoom;
    }
    return false;
  }

  function distanceToLine(p, a, b) {
    const ab = b.subtract(a);
    const ap = p.subtract(a);
    const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.dot(ab)));
    const proj = a.add(ab.multiply(t));
    return p.subtract(proj).length;
  }

  // ============================================================
  // SNAP
  // ============================================================
  function snapPoint(point) {
    let result = point.clone();
    if (state.snap.grid) {
      result.x = Math.round(result.x / state.gridSize) * state.gridSize;
      result.y = Math.round(result.y / state.gridSize) * state.gridSize;
    }
    if (state.snap.endpoint) {
      // Find nearest endpoint
      let minDist = 10 / scope.view.zoom;
      let nearest = null;
      state.objects.forEach(obj => {
        if (obj.type === 'line') {
          const d1 = point.subtract(obj.start).length;
          const d2 = point.subtract(obj.end).length;
          if (d1 < minDist) { minDist = d1; nearest = obj.start; }
          if (d2 < minDist) { minDist = d2; nearest = obj.end; }
        }
      });
      if (nearest) result = nearest.clone();
    }
    return result;
  }

  // ============================================================
  // RENDER
  // ============================================================
  function render() {
    scope.project.clear();
    if (state.showGrid) drawGrid();
    drawAxes();
    drawObjects();
    drawWheels();
    drawPreview();
    scope.view.draw();
  }

  function drawGrid() {
    const bounds = scope.view.bounds;
    const minorPx = state.gridSize * scope.view.zoom;
    const majorPx = state.gridSize * 5 * scope.view.zoom;
    if (minorPx < 2) return;

    const startX = Math.floor(bounds.left / state.gridSize) * state.gridSize;
    const endX = Math.ceil(bounds.right / state.gridSize) * state.gridSize;
    const startY = Math.floor(bounds.bottom / state.gridSize) * state.gridSize;
    const endY = Math.ceil(bounds.top / state.gridSize) * state.gridSize;

    for (let x = startX; x <= endX; x += state.gridSize) {
      const isMajor = Math.abs(x % (state.gridSize * 5)) < 0.01;
      const line = new scope.Path.Line(new scope.Point(x, bounds.top), new scope.Point(x, bounds.bottom));
      line.strokeColor = isMajor ? new scope.Color(0.7, 0.75, 0.82) : new scope.Color(0.88, 0.9, 0.93);
      line.strokeWidth = isMajor ? 0.8 : 0.4;
    }
    for (let y = startY; y <= endY; y += state.gridSize) {
      const isMajor = Math.abs(y % (state.gridSize * 5)) < 0.01;
      const line = new scope.Path.Line(new scope.Point(bounds.left, y), new scope.Point(bounds.right, y));
      line.strokeColor = isMajor ? new scope.Color(0.7, 0.75, 0.82) : new scope.Color(0.88, 0.9, 0.93);
      line.strokeWidth = isMajor ? 0.8 : 0.4;
    }
  }

  function drawAxes() {
    const bounds = scope.view.bounds;
    const xAxis = new scope.Path.Line(new scope.Point(bounds.left, 0), new scope.Point(bounds.right, 0));
    xAxis.strokeColor = new scope.Color(0.85, 0.2, 0.2, 0.5);
    xAxis.strokeWidth = 1;
    const yAxis = new scope.Path.Line(new scope.Point(0, bounds.top), new scope.Point(0, bounds.bottom));
    yAxis.strokeColor = new scope.Color(0.2, 0.6, 0.2, 0.5);
    yAxis.strokeWidth = 1;
  }

  function drawObjects() {
    state.objects.forEach(obj => {
      if (obj.type === 'line') {
        const path = new scope.Path.Line(obj.start, obj.end);
        path.strokeColor = new scope.Color(0.1, 0.3, 0.7);
        path.strokeWidth = 1.5;
      } else if (obj.type === 'polyline') {
        const path = new scope.Path();
        obj.points.forEach(p => path.add(p));
        path.strokeColor = new scope.Color(0.1, 0.3, 0.7);
        path.strokeWidth = 1.5;
      } else if (obj.type === 'rect') {
        const rect = new scope.Path.Rectangle(new scope.Point(obj.x, obj.y), new scope.Size(obj.w, obj.h));
        rect.strokeColor = new scope.Color(0.1, 0.3, 0.7);
        rect.strokeWidth = 1.5;
      } else if (obj.type === 'circle') {
        const circle = new scope.Path.Circle(obj.center, obj.radius);
        circle.strokeColor = new scope.Color(0.1, 0.3, 0.7);
        circle.strokeWidth = 1.5;
      } else if (obj.type === 'arc3p') {
        // Simplified arc rendering
        const path = new scope.Path();
        path.add(obj.points[0]);
        path.add(obj.points[1]);
        path.add(obj.points[2]);
        path.strokeColor = new scope.Color(0.7, 0.2, 0.6);
        path.strokeWidth = 1.5;
      }
    });
  }

  function drawWheels() {
    state.wheels.forEach(w => {
      const rect = new scope.Path.Rectangle(
        new scope.Point(w.x - w.width / 2, w.y - w.dia / 2),
        new scope.Size(w.width, w.dia)
      );
      rect.fillColor = new scope.Color(0.12, 0.16, 0.22, 0.85);
      rect.strokeColor = new scope.Color(0.06, 0.09, 0.16);
      rect.strokeWidth = 1.2;
    });
  }

  function drawPreview() {
    if (!state.drawingState) return;
    const mouse = scope.project.activeLayer.hitTest(scope.view.bounds.center);
    // Draw preview based on tool
    if (state.tool === 'line' && state.drawingState.start) {
      // Preview line will be drawn on mouse move
    }
  }

  // ============================================================
  // HISTORY
  // ============================================================
  function pushHistory() {
    state.history.push(JSON.stringify({ objects: state.objects, wheels: state.wheels }));
    if (state.history.length > 50) state.history.shift();
    state.redoStack = [];
  }

  function undo() {
    if (!state.history.length) return;
    state.redoStack.push(JSON.stringify({ objects: state.objects, wheels: state.wheels }));
    const prev = JSON.parse(state.history.pop());
    state.objects = prev.objects;
    state.wheels = prev.wheels;
    render();
    updateObjectList();
    updateStatus();
  }

  function redo() {
    if (!state.redoStack.length) return;
    state.history.push(JSON.stringify({ objects: state.objects, wheels: state.wheels }));
    const next = JSON.parse(state.redoStack.pop());
    state.objects = next.objects;
    state.wheels = next.wheels;
    render();
    updateObjectList();
    updateStatus();
  }

  // ============================================================
  // COMMAND LINE
  // ============================================================
  function executeCommand(cmd) {
    if (!cmd) return;
    const hist = document.getElementById('cmdHistory');
    const div = document.createElement('div');
    div.className = 'cmd-item ok';
    div.textContent = '✓ ' + cmd;
    hist.prepend(div);
    while (hist.children.length > 20) hist.lastChild.remove();
    // Parse command
    // ... (implement command parsing like @30<0, etc.)
  }

  // ============================================================
  // KEYBOARD
  // ============================================================
  function initKeyboard() {
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); }
      else if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redo(); }
      else if (e.ctrlKey && e.key === 's') { e.preventDefault(); applyToRoboCAD(); }
      else if (e.key === 'l' || e.key === 'L') setTool('line');
      else if (e.key === 'p' || e.key === 'P') setTool('polyline');
      else if (e.key === 'r' || e.key === 'R') setTool('rect');
      else if (e.key === 'c' || e.key === 'C') setTool('circle');
      else if (e.key === 'a' || e.key === 'A') setTool('arc3p');
      else if (e.key === 's' || e.key === 'S') setTool('select');
      else if (e.key === 'Delete') setTool('delete');
      else if (e.key === 'Escape') { state.drawingState = null; render(); }
      else if (e.key === 'g' || e.key === 'G') { state.showGrid = !state.showGrid; render(); }
      else if (e.key === 'f' || e.key === 'F') handleAction('zoom-fit');
      else if (e.key === '+' || e.key === '=') handleAction('zoom-in');
      else if (e.key === '-') handleAction('zoom-out');
    });
  }

  // ============================================================
  // EXPORT & APPLY
  // ============================================================
  function applyToRoboCAD() {
    // Convert objects to polyline
    const polyline = objectsToPolyline();
    const wheelPositions = state.wheels.map(w => ({ x: w.x, y: w.y, dia: w.dia, width: w.width }));
    
    // Send to parent window
    if (window.opener) {
      window.opener.postMessage({
        type: 'chassis-update',
        chassisPolyline: polyline,
        wheelPositions: wheelPositions
      }, '*');
      alert('✓ Chassis diterapkan ke RoboCAD');
    } else {
      alert('✓ Data siap diterapkan:\n\nPolyline: ' + polyline.length + ' points\nWheels: ' + wheelPositions.length);
      console.log('Chassis polyline:', polyline);
      console.log('Wheel positions:', wheelPositions);
    }
  }

  function objectsToPolyline() {
    // Convert all objects to single polyline (simplified)
    const pts = [];
    state.objects.forEach(obj => {
      if (obj.type === 'line') {
        pts.push({ x: obj.start.x, y: obj.start.y });
        pts.push({ x: obj.end.x, y: obj.end.y });
      } else if (obj.type === 'polyline') {
        obj.points.forEach(p => pts.push({ x: p.x, y: p.y }));
      } else if (obj.type === 'rect') {
        pts.push({ x: obj.x, y: obj.y });
        pts.push({ x: obj.x + obj.w, y: obj.y });
        pts.push({ x: obj.x + obj.w, y: obj.y + obj.h });
        pts.push({ x: obj.x, y: obj.y + obj.h });
        pts.push({ x: obj.x, y: obj.y });
      } else if (obj.type === 'circle') {
        // Discretize circle
        for (let a = 0; a < 360; a += 5) {
          const rad = a * Math.PI / 180;
          pts.push({ x: obj.center.x + obj.radius * Math.cos(rad), y: obj.center.y + obj.radius * Math.sin(rad) });
        }
      }
    });
    return pts;
  }

  function exportDXF() {
    alert('Export DXF — implementasi dengan maker.js');
  }

  function exportSVG() {
    alert('Export SVG — implementasi dengan maker.js');
  }

  function mirrorWheels() {
    const mirrored = state.wheels.map(w => ({ x: -w.x, y: w.y, dia: w.dia, width: w.width }));
    state.wheels = state.wheels.concat(mirrored);
    render();
  }

  // ============================================================
  // UI UPDATES
  // ============================================================
  function updateObjectList() {
    const list = document.getElementById('objectList');
    if (!state.objects.length) {
      list.innerHTML = '<div class="obj-empty">No objects yet</div>';
      return;
    }
    list.innerHTML = state.objects.map((obj, i) => 
      `<div class="obj-item">${i + 1}. ${obj.type}</div>`
    ).join('');
  }

  function updateStatus() {
    document.getElementById('statusObjects').textContent = state.objects.length;
    document.getElementById('statusWheels').textContent = state.wheels.length;
    const snaps = [];
    if (state.snap.grid) snaps.push('Grid');
    if (state.snap.endpoint) snaps.push('Endpoint');
    if (state.snap.object) snaps.push('Object');
    if (state.snap.middle) snaps.push('Middle');
    document.getElementById('statusSnap').textContent = snaps.join(', ') || 'None';
  }

})();
