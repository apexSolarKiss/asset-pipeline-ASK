/* diagrams-static-H-engine.js
   Shared diagram engine for ASK-family system / architecture diagrams
   (architecture trees, topology maps, source-of-truth maps, and similar).
   Layout is horizontal, top-aligned cascade, or, opted into by a `layout`
   record on the root, a vertical stack (see STACK below). Pan + zoom on the
   canvas.

   Usage from page:
     window.DIAGRAMS.render(TREE);
   The page is expected to expose `.canvas-wrap`, `.stage > svg#svg`,
   and `.hud` with #zoomIn, #zoomOut, #zoomPct, #zoomFit. Style comes
   from diagrams.css (theme-aware via [data-theme]).

   render() is font-aware: it waits for the Inter / JetBrains Mono specs it
   measures with to load before computing column widths, so text never bleeds
   between columns on first paint. See renderWhenFontsReady at the bottom.
*/
(function () {
  /* FAIL-CLOSED on a partial re-vendor. diagrams-fit.js is a DS-owned support file that
     must be copied alongside this engine and loaded immediately BEFORE it. A silent
     legacy fallback is deliberately NOT provided: a consumer that vendored the engine
     without the helper would then look current while keeping the old panel-collision
     geometry. Fail visibly instead. */
  if (!window.DIAGRAM_FIT || typeof window.DIAGRAM_FIT.compute !== 'function') {
    throw new Error('Diagram fit support is missing. Load diagrams-fit.js before the diagram engine.');
  }
  /* The Fit's v3 placement options (balance, compactClearance) are not read by an older
     diagrams-fit.js, which would silently keep the old geometry. FAIL CLOSED instead. */
  if (!(window.DIAGRAM_FIT.VERSION >= 3)) {
    throw new Error('diagrams-fit.js is older than v3. Re-vendor it from design-system-ASK with this engine.');
  }
  /* The gesture carrier. diagrams-pointer.js is a generated mirror of patterns/_diagram-shared/,
     copied alongside this engine and loaded BEFORE it; with it, touch pans and pinches the
     drawing (see GESTURES below). A page that does not load it keeps the legacy mouse drag and
     wheel and is told so in the console, so a page generated from an older shell still draws and
     pans exactly as before. A copy older than v2 FAILS CLOSED: it cannot leave the panels laid
     over the canvas native, so it would pan the drawing from a panel. */
  const POINTER = window.DIAGRAM_POINTER || null;
  if (POINTER && !(typeof POINTER.attach === 'function' && POINTER.VERSION >= 2)) {
    throw new Error('diagrams-pointer.js is older than v2. Re-vendor it from design-system-ASK with this engine.');
  }
  /* FAIL-CLOSED on the text-layout carrier, for the same reason and on the same terms.
     diagrams-text-layout.js is a generated mirror of patterns/_diagram-shared/ and must be
     copied alongside this engine and loaded immediately BEFORE it. The interface is checked,
     not merely the global: a stale mirror that predates a method would otherwise pass a
     truthiness test and then fail deep inside layout, where the error names nothing useful.
     The check covers every CALLABLE member plus the declared TARGETS, including members
     this engine never calls itself — `measure` is the contract's measurement primitive,
     and SEQ gates `rendersTag` although it renders no tags. A mirror missing any of them
     is incomplete, and an incomplete mirror should fail here rather than in whichever
     consumer does use the missing member. VERSION and EXCLUDED are published metadata,
     not gated: nothing branches on them, so a mirror lacking them would still behave
     correctly and failing closed on them would be ceremony. */
  if (!window.DIAGRAM_TEXT_LAYOUT
      || typeof window.DIAGRAM_TEXT_LAYOUT.measure !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.layoutRole !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.roleFor !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.rendersNote !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.rendersTag !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.hasRenderedSecondary !== 'function'
      || typeof window.DIAGRAM_TEXT_LAYOUT.emit !== 'function') {
    throw new Error('Diagram text-layout support is missing or incomplete. Load diagrams-text-layout.js before the diagram engine.');
  }
  /* The helper DECLARES which patterns it serves. Check membership rather than
     trusting the filename: a mirror can be complete, load cleanly, and still be
     the wrong member — vendored from a sibling plane, or from a future version
     that dropped this pattern. That case passes an interface check and fails
     nowhere, so it is the one the metadata exists to catch. */
  if (!Array.isArray(window.DIAGRAM_TEXT_LAYOUT.TARGETS)
      || window.DIAGRAM_TEXT_LAYOUT.TARGETS.indexOf('diagram-static-H') === -1) {
    throw new Error('Diagram text-layout support does not declare diagram-static-H as a target'
      + ' (declared: ' + JSON.stringify(window.DIAGRAM_TEXT_LAYOUT.TARGETS) + ').'
      + ' Re-vendor diagrams-text-layout.js from patterns/_diagram-shared/.');
  }
  const TL = window.DIAGRAM_TEXT_LAYOUT;
  /* This engine's identity in the shared contract. Role caps, line heights and
     the rendered-secondary predicate are RESOLVED BY THE HELPER against it —
     this file deliberately keeps no copy of any of them. */
  const TARGET = 'diagram-static-H';
  /* ---------- layout constants ---------- */
  const GAP_WITHIN  = 6;    // vertical gap between sibling boxes of the SAME parent (within a group)
  const GAP_BETWEEN = 18;   // vertical gap at a group / section boundary (parent change) — keeps groups distinct
  const GAP_COL = 36;
  const BOX_PAD_X = 14;
  const BOX_H = 26;
  const BOX_H_NOTE = 44;
  const ROOT_BOX_H = 50;
  const ROOT_PAD_X = 22;
  const PAGE_PAD_X = 64;
  const PAGE_PAD_Y = 48;

  const FONT_LABEL       = '400 13px "Inter", system-ui, sans-serif';
  const FONT_LABEL_LIGHT = '300 13px "Inter", system-ui, sans-serif';
  const FONT_LABEL_ROOT  = '500 14px "Inter", system-ui, sans-serif';
  const FONT_NOTE        = '300 10px "JetBrains Mono", monospace';
  const FONT_SECTION     = '500 10px "JetBrains Mono", monospace';
  const FONT_TAG         = '300 9px "JetBrains Mono", monospace';

  // CSS letter-spacing (em) the SVG text carries but canvas.measureText drops.
  // Each constant = letter-spacing(em) × the font-size it is measured at, and MUST
  // mirror diagrams.css. Change one there → change it here.
  const LS_SECTION = 1.8;   // .node-label.section  letter-spacing:0.18em × font-size:10px  (FONT_SECTION)
  const LS_TAG     = 1.44;  // .section-tag         letter-spacing:0.16em × font-size:9px   (FONT_TAG)
  const LS_NOTE    = 0.2;   // .node-note           letter-spacing:0.02em × font-size:10px  (FONT_NOTE)

  /* Role caps and line heights are NOT defined here. They live in
     diagrams-text-layout.js and are requested by role, because three engines
     each holding their own copy is precisely the divergence the shared contract
     exists to remove. */

  /* Text measurement lives ENTIRELY in diagrams-text-layout.js. This engine
     keeps no local canvas context and no local measure(): a second
     measurement path is exactly how a shared contract silently forks, and a
     dead one is worse than none because it reads as available. */

  /* ADDED height of a wrapped run — 0 when it did not wrap.

     boxH already carries this growth, so a run anchored to the box BOTTOM or
     CENTRE must subtract its own growth: anchoring the FIRST baseline to a
     grown edge deposits the new height as dead space on one side and pushes
     the run's remaining lines out the other. A run anchored to the box TOP
     needs no correction, because it grows in the direction the box grew. */
  const gLabel = (n) => (n.lay && n.lay.label ? n.lay.label.addedHeight : 0);
  const gNote  = (n) => (n.lay && n.lay.note  ? n.lay.note.addedHeight  : 0);
  const gTag   = (n) => (n.lay && n.lay.tag   ? n.lay.tag.addedHeight   : 0);

  function fontFor(node) {
    const status = node.status || 'earned';
    const kind = node.kind || 'node';
    if (kind === 'root') return FONT_LABEL_ROOT;
    if (kind === 'section') return FONT_SECTION;
    if (status === 'held' || status === 'legacy') return FONT_LABEL_LIGHT;
    return FONT_LABEL;
  }

  const svgNS = 'http://www.w3.org/2000/svg';
  function el(name, attrs = {}, children = []) {
    const e = document.createElementNS(svgNS, name);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) e.setAttribute(k, v);
    }
    for (const c of children) {
      if (typeof c === 'string') e.appendChild(document.createTextNode(c));
      else if (c) e.appendChild(c);
    }
    return e;
  }

  /* ---------- STACK // the opt-in vertical stack ----------
     A root and ONE depth of sibling children, drawn as a single readable column:
     the root box spans the stack, the children sit beneath it (root: 'above') or
     above it (root: 'below'), indented on the bracket's side, and one bracket
     joins the root to every child. It is selected ONLY by a `layout` record on
     the root:

       { kind: 'root', label, note?,
         layout: { form: 'stack', root: 'above' | 'below', bracket?: 'left' | 'right', width? },
         children: [ { label, note?, status? }, ... ] }

     `bracket` is the side the bracket runs down, chosen independently of `root`.
     On the left, the default when it is omitted, the children are indented from
     the left and each joins the bracket at its left edge. On the right the
     geometry is mirrored: the children sit flush with the root box's left edge,
     the gutter is on the right, and each joins the bracket at its right edge.
     Only box and connector positions mirror. Text stays left-aligned, and the
     children keep the source's order and the same wrapping on either side. The
     side is the source's choice; it is never inferred from box sizes, which move
     with wording and width.

     `width` is the drawing's whole width in px, pads included. When it is given,
     each label and note wraps at the narrower of its role cap and the room its
     box leaves, through the helper's `maxWidth`, so a narrow figure keeps its type
     size instead of shrinking a wide drawing until the text is miniature. Without
     it the stack takes its natural width at the ordinary role caps. A tree whose
     root has no `layout` key takes the cascade below, unchanged — this block adds
     a path, it does not touch that one, and it reads `layout` on the root only.

     The bracket is STRUCTURAL: one root, these children. It draws no arrowhead and
     claims no order, cause, time or rank among the children, on either side;
     their sequence is the source's. Boxes, labels, notes, statuses and edge
     classes are the cascade's own, so fill, outline and text hierarchy come from
     diagrams.css unchanged in both themes.

     The layout record FAILS CLOSED: an unknown key, an unknown form,
     orientation or bracket side, a width out of range, a missing child, a
     grandchild, a section, a group or a tag throws a named error rather than
     drawing something nobody asked for. */
  const STACK_PAD = 16;          // page pad on all four sides
  const STACK_SPINE_X = 18;      // the bracket's spine, inside the root box's edge on the bracket's side
  const STACK_INDENT = 36;       // the children's gutter on the bracket's side, from the root box's edge there
  const STACK_MIN_WIDTH = 240;   // at 240 a child's text gets 144px: 240 - 2x16 pad - 36 indent - 2x14 box pad
  const STACK_MAX_WIDTH = 1600;
  const STACK_KEYS = ['form', 'root', 'bracket', 'width'];

  function stackSpec(TREE) {
    if (!TREE || TREE.layout === undefined) return null;
    const fail = (why) => { throw new Error('diagram-static-H stack layout: ' + why + '.'); };
    const L = TREE.layout;
    if (!L || typeof L !== 'object' || Array.isArray(L)) fail('`layout` must be an object');
    for (const k of Object.keys(L)) {
      if (STACK_KEYS.indexOf(k) === -1) fail('unknown key "' + k + '" (allowed: ' + STACK_KEYS.join(', ') + ')');
    }
    if (L.form !== 'stack') fail('`form` must be "stack"');
    if (L.root !== 'above' && L.root !== 'below') fail('`root` must be "above" or "below"');
    if (L.bracket !== undefined && L.bracket !== 'left' && L.bracket !== 'right') {
      fail('`bracket` must be "left" or "right"');
    }
    if (L.width !== undefined && !(typeof L.width === 'number' && isFinite(L.width)
        && L.width >= STACK_MIN_WIDTH && L.width <= STACK_MAX_WIDTH)) {
      fail('`width` must be a number from ' + STACK_MIN_WIDTH + ' to ' + STACK_MAX_WIDTH);
    }
    if ((TREE.kind || 'node') !== 'root') fail('`layout` belongs on the `kind: \'root\'` record');
    const isLabel = (s) => typeof s === 'string' && s.length > 0;
    if (!isLabel(TREE.label)) fail('the root needs a label');
    if (TREE.tag !== undefined) fail('`tag` is not drawn in a stack');
    if (!Array.isArray(TREE.children) || TREE.children.length === 0) fail('a stack needs at least one child');
    /* An indexed loop, not forEach: forEach skips a hole in a sparse array, so an
       accidental `[a, , b]` would pass here and fail later, mid-draw, unnamed. */
    for (let i = 0; i < TREE.children.length; i++) {
      const c = TREE.children[i];
      const at = 'child ' + (i + 1);
      if (!c || typeof c !== 'object' || Array.isArray(c)) fail(at + ' is not a record');
      if ((c.kind || 'node') !== 'node') fail(at + ' has kind "' + c.kind + '"; a stack child is an ordinary node');
      if (!isLabel(c.label)) fail(at + ' needs a label');
      if (c.tag !== undefined) fail(at + ': `tag` is not drawn in a stack');
      if (c.layout !== undefined) fail(at + ': `layout` belongs on the root only');
      if (c.children !== undefined && !(Array.isArray(c.children) && c.children.length === 0)) {
        fail(at + ' has children; a stack is one depth');
      }
    }
    return { root: L.root, bracket: L.bracket === undefined ? 'left' : L.bracket, width: L.width };
  }

  function layoutStack(TREE, spec) {
    const items = [TREE].concat(TREE.children);
    const right = spec.bracket === 'right';
    /* Each string's cap is the room its own box leaves. A fixed width sets it
       through maxWidth; a natural stack lets the role cap alone decide. */
    const boxW = spec.width === undefined ? null : spec.width - STACK_PAD * 2;
    const roomFor = (node) => {
      if (boxW === null) return undefined;
      return node === TREE ? boxW - ROOT_PAD_X * 2 : boxW - STACK_INDENT - BOX_PAD_X * 2;
    };
    const lays = items.map((node) => {
      const room = roomFor(node);
      const spec1 = (role, text, font, ls) => {
        const s = { target: TARGET, role, text, font, letterSpacing: ls };
        if (room !== undefined) s.maxWidth = room;
        const lay = TL.layoutRole(s);
        /* A helper older than 2.1.0 ignores maxWidth and would hand back the role
           cap, overflowing the box. Fail closed on the behavior, not the label. */
        if (room !== undefined && !(lay.cap <= room)) {
          throw new Error('diagram-static-H stack layout: diagrams-text-layout.js ignored maxWidth.'
            + ' Re-vendor it (2.1.0 or later) from patterns/_diagram-shared/ with this engine.');
        }
        return lay;
      };
      return {
        label: spec1(TL.roleFor(TARGET, node), node.label, fontFor(node), 0),
        note: TL.rendersNote(TARGET, node) ? spec1('note', node.note, FONT_NOTE, LS_NOTE) : null,
        tag: null,
      };
    });
    const contentW = (lay) => Math.max(lay.label.width, lay.note ? lay.note.width : 0);
    const W = boxW !== null ? boxW : Math.max.apply(null, items.map((node, i) => (node === TREE
      ? contentW(lays[i]) + ROOT_PAD_X * 2
      : STACK_INDENT + contentW(lays[i]) + BOX_PAD_X * 2)));

    const nodes = items.map((node, i) => {
      const kind = node === TREE ? 'root' : 'node';
      const hasNote = TL.hasRenderedSecondary(TARGET, node);
      const lay = lays[i];
      const baseH = kind === 'root' ? ROOT_BOX_H : (hasNote ? BOX_H_NOTE : BOX_H);
      const boxH = baseH + lay.label.addedHeight + (lay.note ? lay.note.addedHeight : 0);
      return {
        ...node, kind, status: node.status || 'earned', hasNote, lay,
        x: STACK_PAD + (kind === 'root' || right ? 0 : STACK_INDENT),
        boxW: kind === 'root' ? W : W - STACK_INDENT,
        boxH, baseH, y: 0, centerY: 0,
      };
    });
    const root = nodes[0];
    const kids = nodes.slice(1);
    const order = spec.root === 'above' ? [root].concat(kids) : kids.concat([root]);
    let y = STACK_PAD;
    order.forEach((n, i) => {
      if (i > 0) y += (n === root || order[i - 1] === root) ? GAP_BETWEEN : GAP_WITHIN;
      n.y = y;
      n.centerY = y + n.boxH / 2;
      y += n.boxH;
    });

    /* The spine runs STACK_SPINE_X inside the root box's edge on the bracket's
       side. It starts at the root's edge that faces the children, and each child
       joins it at its own edge on that side. */
    const spineX = right ? root.x + root.boxW - STACK_SPINE_X : root.x + STACK_SPINE_X;
    const spineFrom = spec.root === 'above' ? root.y + root.boxH : root.y;
    const edges = kids.map((c, i) => ({
      from: 0, to: i + 1,
      d: `M ${spineX} ${spineFrom} L ${spineX} ${c.centerY} L ${right ? c.x + c.boxW : c.x} ${c.centerY}`,
    }));
    return { nodes, edges, width: W + STACK_PAD * 2, height: y + STACK_PAD };
  }

  function render(TREE) {
    const stack = stackSpec(TREE);
    if (stack) return draw(layoutStack(TREE, stack));

    /* ---------- pre-measure per-depth widths ---------- */
    const colMaxW = {};
    const LAY = new Map();          // source node -> resolved line layouts
    let anyWrapped = false;         // true once any governed string breaks
    function preMeasure(node, depth) {
      const kind = node.kind || 'node';
      const padX = kind === 'root' ? ROOT_PAD_X : BOX_PAD_X;
      const displayLabel = kind === 'section' ? '/ ' + node.label.toUpperCase() : node.label;
      /* Measured through the helper so a non-wrapping string returns EXACTLY what
         the local measure() returned before this file consumed the plane — that
         parity is the first no-wrap gate. The width a column needs is the widest
         RESULTING line, never the cap and never the unwrapped width. */
      const labelLay = TL.layoutRole({ target: TARGET, role: TL.roleFor(TARGET, node),
        text: displayLabel, font: fontFor(node),
        letterSpacing: kind === 'section' ? LS_SECTION : 0 });
      const labelW = labelLay.width;
      // Only measure notes for kinds that actually render them. The section branch
      // renders label + tag + rule but NOT the note, so a section note must not affect
      // column width — otherwise an invisible note stretches the column and its connector
      // spans (see the regression case in diagram-static-H.source.js). Section tags ARE
      // rendered, so they are still measured just below.
      let noteW = 0, noteLay = null, tagLay = null;
      if (TL.rendersNote(TARGET, node)) {
        noteLay = TL.layoutRole({ target: TARGET, role: 'note',
          text: node.note, font: FONT_NOTE, letterSpacing: LS_NOTE });
        noteW = noteLay.width;
      }
      if (TL.rendersTag(TARGET, node)) {
        tagLay = TL.layoutRole({ target: TARGET, role: 'sectionTag',
          text: '// ' + node.tag, font: FONT_TAG, letterSpacing: LS_TAG });
        noteW = Math.max(noteW, tagLay.width);
      }
      /* Cache the resolved lines on the SOURCE node so place() and render() reuse
         the identical break decision. Re-running the break later would risk a
         different result if anything about the context changed, and the whole
         contract rests on one deterministic answer per string. */
      LAY.set(node, { label: labelLay, note: noteLay, tag: tagLay });
      const contentW = Math.max(labelW, noteW);
      const totalW = contentW + padX * 2;
      colMaxW[depth] = Math.max(colMaxW[depth] || 0, totalW);
      if (labelLay.wrapped || (noteLay && noteLay.wrapped) || (tagLay && tagLay.wrapped)) anyWrapped = true;
      for (const c of (node.children || [])) preMeasure(c, depth + 1);
    }
    preMeasure(TREE, 0);

    const maxDepth = Math.max(...Object.keys(colMaxW).map(Number));
    const colX = {};
    let xCursor = PAGE_PAD_X;
    for (let d = 0; d <= maxDepth; d++) {
      colX[d] = xCursor;
      xCursor += colMaxW[d] + GAP_COL;
    }
    const width  = xCursor + PAGE_PAD_X - GAP_COL;

    /* ---------- place nodes (top-aligned cascade) ----------
       Vertical positions come from a LEAF CURSOR, not a uniform row pitch: each
       leaf advances the cursor by its own height plus a gap, and that gap is
       GAP_WITHIN between siblings of the same parent but GAP_BETWEEN whenever the
       parent changes (a group / section boundary). So clustered siblings sit
       tight while groups open up — the groups read as distinct. Internal nodes
       stay top-aligned to their first child. */
    const nodes = [];
    const edges = [];
    let yCursor = PAGE_PAD_Y;
    /* The SECOND cursor. yCursor consumes baseH and produces L, the exact anchor
       today's renderer makes. a0Cursor consumes boxH and produces A0, the
       provisional skeleton once wrapped leaf heights enter. A0 is NOT the legacy
       render once any growth is non-zero, and nothing here calls it that. */
    let a0Cursor = PAGE_PAD_Y;
    let prevLeafParent;            // parent idx of the previously placed leaf (undefined before the first)
    let lastLeafIdx = null;        // previous leaf in TRAVERSAL order — may be at another depth
    function place(node, depth, parent) {
      const kind = node.kind || 'node';
      const status = node.status || 'earned';
      // Whether this node RENDERS a second line under its label — resolved by the
      // helper, on the same terms preMeasure used for width, so measured and
      // rendered content cannot drift apart on either axis.
      const hasNote = TL.hasRenderedSecondary(TARGET, node);
      /* TWO HEIGHTS, deliberately. baseH is what the CURRENT renderer produces and
         is what the legacy anchors L are measured from; boxH additionally carries
         wrapped growth. At no wrap they are equal, which is why the solver below
         resolves to L exactly rather than approximately. */
      const baseH = kind === 'root' ? ROOT_BOX_H : (hasNote ? BOX_H_NOTE : BOX_H);
      const lay = LAY.get(node) || {};
      const grow = (lay.label ? lay.label.addedHeight : 0)
                 + (lay.note ? lay.note.addedHeight : 0)
                 + (lay.tag ? lay.tag.addedHeight : 0);
      const boxH = baseH + grow;
      const boxW = colMaxW[depth];
      const x = colX[depth];

      const idx = nodes.length;
      const rec = {
        ...node, depth, x, boxW, boxH, baseH, hasNote, lay,
        status, kind, childIndices: [], centerY: 0, y: 0, L: 0, A0: 0,
        leafGap: 0, prevLeafIdx: null,
      };
      nodes.push(rec);
      if (parent !== null && parent !== undefined) {
        edges.push({ from: parent, to: idx });
        nodes[parent].childIndices.push(idx);
      }

      if (!node.children || node.children.length === 0) {
        /* Leaf. Both cursors advance under the SAME existing gap predicate —
           tight within a group, wider across a boundary. A wrapped leaf needs no
           new rule: a0Cursor already consumes boxH, so a taller leaf displaces
           what follows by exactly its own growth. When every growth is 0,
           boxH === baseH and A0 === L for every node, by construction. */
        const gap = (prevLeafParent === undefined)
          ? 0
          : ((parent === prevLeafParent) ? GAP_WITHIN : GAP_BETWEEN);
        yCursor  += gap;
        a0Cursor += gap;
        rec.y = yCursor;
        rec.L  = yCursor  + baseH / 2;        // the EXACT legacy anchor
        rec.A0 = a0Cursor + boxH  / 2;        // the provisional wrapped anchor
        rec.centerY = rec.L;
        rec.leafGap = gap;                    // the gap that applied BEFORE this leaf
        rec.prevLeafIdx = lastLeafIdx;        // adjacency in TRAVERSAL order
        yCursor  += baseH;
        a0Cursor += boxH;
        lastLeafIdx = idx;
        prevLeafParent = parent;
      } else {
        for (const c of node.children) place(c, depth + 1, idx);
        rec.L  = nodes[rec.childIndices[0]].L;             // top-aligned to first child
        rec.A0 = nodes[rec.childIndices[0]].A0;            // the same relation on A0
        rec.centerY = rec.L;
        rec.y = rec.centerY - boxH / 2;
      }
      return idx;
    }
    place(TREE, 0, null);

    /* ---------- legacy envelope, recorded from the CURRENT renderer ---------- */
    const legacyHeight = yCursor + PAGE_PAD_Y;
    let legacyTop = Infinity, legacyBottom = -Infinity;
    for (const n of nodes) {
      legacyTop = Math.min(legacyTop, n.L - n.baseH / 2);
      legacyBottom = Math.max(legacyBottom, n.L + n.baseH / 2);
    }

    let height;
    if (!anyWrapped) {
      /* NO WRAP TAKES THE LEGACY PATH ITSELF, not a path that agrees with it.
         boxH === baseH here, so A === L, topShift === 0 and finalHeight ===
         legacyHeight are facts about which code ran, not claims to be checked
         afterwards. That is the whole reason the two heights are tracked apart. */
      for (const n of nodes) { n.centerY = n.L; n.y = n.centerY - n.boxH / 2; }
      height = legacyHeight;
    } else {
      /* ---------- PASS 3 // solve anchors under the legacy separations ----------
         Pass numbering follows the approved model exactly, so engine and
         document can be cross-read without a collision: PASS 0 measures, PASS 1
         builds the A0 leaf-cursor skeleton, PASS 2 is the separations the
         current renderer provides, PASS 3 solves, PASS 4 sets the envelope.
         constraint   A[b] - A[a] >= legacySep(a,b) + ( boxH[a] + boxH[b] ) / 2
         legacySep    ( L[b] - baseH[b]/2 ) - ( L[a] + baseH[a]/2 )      SIGNED

         The sign is kept. An existing overlap is NOT clamped to zero inside a
         max(): that would repair legacy geometry anonymously, under cover of a
         wrapping change nobody asked to change spacing. The U5-entry census
         measured every governed same-depth pair across the H surfaces and found
         none negative, so no pair carries a repair override and none is
         implemented — there is deliberately no repair set in this file to grep
         for. The bound is the censused set, not a claim about trees this engine
         has never been given. */

      /* Anchor equality is a CONSTRAINT, not a post-step: an internal node is
         top-aligned to its first child, so the two anchors are one unknown.
         Contracting equality classes first is what keeps the constraint graph
         acyclic — solving over the raw node graph would have to reconcile a
         two-way relation with a longest-path walk that assumes one direction. */
      const uf = nodes.map((_, i) => i);
      const find = (i) => { while (uf[i] !== i) { uf[i] = uf[uf[i]]; i = uf[i]; } return i; };
      const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) uf[rb] = ra; };
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].childIndices.length) union(i, nodes[i].childIndices[0]);
      }

      const byDepth = new Map();
      nodes.forEach((n, i) => {
        if (!byDepth.has(n.depth)) byDepth.set(n.depth, []);
        byDepth.get(n.depth).push(i);
      });

      /* TWO CONSTRAINT FAMILIES. Neither subsumes the other, and the drawing is
         wrong without both:

           same-depth adjacency   two boxes in one column may be separated by
                                  many leaves in traversal order
           adjacent leaves        two leaves adjacent in traversal order may sit
                                  at DIFFERENT depths, where no same-depth pair
                                  constraint exists at all

         A wrapped leaf inside a group followed by a leaf in the next group is
         exactly the second case: no column edge joins them, so without the leaf
         family the established gap silently shrinks as the first leaf grows, and
         PASS 4 cannot restore a relative gap PASS 3 never constrained. */
      const edges3 = [];
      for (const [, idxs] of byDepth) {
        const col = idxs.slice().sort((p, q) =>
          (nodes[p].L - nodes[q].L) || (p - q));
        for (let k = 0; k + 1 < col.length; k++) {
          const a = nodes[col[k]], b = nodes[col[k + 1]];
          const legacySep = (b.L - b.baseH / 2) - (a.L + a.baseH / 2);
          edges3.push({
            from: find(col[k]), to: find(col[k + 1]),
            w: legacySep + (a.boxH + b.boxH) / 2,
          });
        }
      }
      /* A[next leaf] - A[prev leaf] >= gap + ( boxH[next] + boxH[prev] ) / 2,
         where gap is the EXISTING prevLeafParent predicate that placed them —
         GAP_WITHIN inside a group, GAP_BETWEEN across a boundary. The leaf
         cursor satisfies this with equality by construction, which is why it is
         tight at L when nothing wraps. */
      for (let i = 0; i < nodes.length; i++) {
        const b = nodes[i];
        if (b.prevLeafIdx === null || b.prevLeafIdx === undefined) continue;
        const a = nodes[b.prevLeafIdx];
        edges3.push({
          from: find(b.prevLeafIdx), to: find(i),
          w: b.leafGap + (a.boxH + b.boxH) / 2,
        });
      }

      /* Pointwise-minimal solution by relaxation in topological order, seeded at
         A0 — the constraint A[n] >= A0[n] IS the seed. Seeding at the provisional
         wrapped skeleton rather than at zero is what makes an unconstrained class
         stay exactly where the skeleton put it; and because A0 === L for every
         node when nothing wraps, the no-wrap floor is reached exactly.

         The class seed takes the MAX over its members: A0 is a floor, so a class
         must clear the highest floor any member carries. Members of an anchor
         class share an A0 by construction, so max and min coincide today — the
         max is written because it is the one that stays correct if they ever
         do not. */
      const A = new Map();
      for (let i = 0; i < nodes.length; i++) {
        const r = find(i);
        if (!A.has(r) || nodes[i].A0 > A.get(r)) A.set(r, nodes[i].A0);
      }
      const outs = new Map(), indeg = new Map();
      for (const c of A.keys()) { outs.set(c, []); indeg.set(c, 0); }
      for (const e of edges3) {
        /* Both endpoints resolved to ONE anchor variable, so there is nothing to
           order and no constraint to lose: an equality class is a first-child
           chain, which holds at most one node per depth and at most one leaf,
           so neither family can generate a real self-edge. */
        if (e.from === e.to) continue;
        outs.get(e.from).push(e);
        indeg.set(e.to, indeg.get(e.to) + 1);
      }
      const queue = [...A.keys()].filter((c) => indeg.get(c) === 0);
      const order = [];
      while (queue.length) {
        const c = queue.shift();
        order.push(c);
        for (const e of outs.get(c)) {
          if (A.get(e.to) < A.get(c) + e.w) A.set(e.to, A.get(c) + e.w);
          indeg.set(e.to, indeg.get(e.to) - 1);
          if (indeg.get(e.to) === 0) queue.push(e.to);
        }
      }
      /* FAIL CLOSED on a cycle rather than iterate to a fixed point. A cycle means
         the equality classes and the same-depth ordering disagree about direction,
         which is a structural fault in the source — silently relaxing it would
         move geometry for a reason no one could later reconstruct. */
      if (order.length !== A.size) {
        throw new Error('Diagram H layout: cyclic anchor constraints after equality contraction.');
      }

      /* ---------- PASS 4 // final envelope ----------
         PASS 3 fixes relative positions and says nothing about containment. The
         legacy height came from the leaf cursor, which PASS 3 has just
         invalidated, and nothing yet stopped a grown box crossing the top edge. */
      let preliminaryTop = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        preliminaryTop = Math.min(preliminaryTop, A.get(find(i)) - nodes[i].boxH / 2);
      }
      const topShift = Math.max(0, legacyTop - preliminaryTop);
      let finalBottom = -Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.centerY = A.get(find(i)) + topShift;
        n.y = n.centerY - n.boxH / 2;
        finalBottom = Math.max(finalBottom, n.centerY + n.boxH / 2);
      }
      /* The bottom margin is CARRIED, not recomputed, so an existing margin —
         including an unusual one — survives instead of being normalized. */
      height = legacyHeight + Math.max(0, finalBottom - legacyBottom);
    }
    return draw({ nodes, edges, width, height });
  }

  /* Drawing and pan/zoom, shared by the cascade and the stack. Both layouts hand
     over the same node and edge records; an edge that carries its own path `d`
     (the stack's bracket) is drawn as given, and every other edge takes the
     cascade's elbow, exactly as before. */
  function draw({ nodes, edges, width, height }) {
    /* ---------- render ---------- */
    const svg = document.getElementById('svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const edgeLayer = el('g', { class: 'edges' });
    const nodeLayer = el('g', { class: 'nodes' });
    svg.appendChild(edgeLayer);
    svg.appendChild(nodeLayer);

    for (const e of edges) {
      const p = nodes[e.from];
      const c = nodes[e.to];
      const pX = p.x + p.boxW;
      const pY = p.centerY;
      const cX = c.x;
      const cY = c.centerY;
      const midX = (pX + cX) / 2;
      const cls = c.status === 'held' ? 'edge held'
                : c.status === 'legacy' ? 'edge legacy'
                : 'edge';
      edgeLayer.appendChild(el('path', {
        d: e.d || `M ${pX} ${pY} L ${midX} ${pY} L ${midX} ${cY} L ${cX} ${cY}`,
        class: cls,
      }));
    }

    for (const n of nodes) {
      if (n.kind === 'section') {
        const secText = el('text', {
          x: n.x + BOX_PAD_X,
          y: n.hasNote ? n.y + 14 : n.centerY - gLabel(n) / 2,
          class: 'node-label section',
        });
        TL.emit(secText, n.lay.label.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.label.lineHeight });
        nodeLayer.appendChild(secText);
        if (TL.rendersTag(TARGET, n)) {
          const tagText = el('text', {
            x: n.x + BOX_PAD_X,
            y: n.y + n.boxH - 12 - gTag(n),
            class: 'section-tag',
          });
          TL.emit(tagText, n.lay.tag.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.tag.lineHeight });
          nodeLayer.appendChild(tagText);
        }
        nodeLayer.appendChild(el('line', {
          x1: n.x, y1: n.y + n.boxH,
          x2: n.x + n.boxW, y2: n.y + n.boxH,
          class: 'section-rule',
          'stroke-opacity': 0.4,
        }));
        continue;
      }

      if (n.kind === 'root') {
        nodeLayer.appendChild(el('rect', {
          x: n.x, y: n.y,
          width: n.boxW, height: n.boxH,
          rx: 4, ry: 4,
          class: 'node-box root',
        }));
        const rootText = el('text', {
          x: n.x + ROOT_PAD_X,
          y: n.hasNote ? n.y + 19 : n.centerY - gLabel(n) / 2,
          class: 'node-label root',
        });
        TL.emit(rootText, n.lay.label.lines, { x: n.x + ROOT_PAD_X, lineHeight: n.lay.label.lineHeight });
        nodeLayer.appendChild(rootText);
        if (TL.rendersNote(TARGET, n)) {
          const rootNote = el('text', {
            x: n.x + ROOT_PAD_X,
            y: n.y + n.boxH - 12 - gNote(n),
            class: 'node-note',
          });
          TL.emit(rootNote, n.lay.note.lines, { x: n.x + ROOT_PAD_X, lineHeight: n.lay.note.lineHeight });
          nodeLayer.appendChild(rootNote);
        }
        continue;
      }

      if (n.kind === 'group') {
        nodeLayer.appendChild(el('rect', {
          x: n.x, y: n.y,
          width: n.boxW, height: n.boxH,
          rx: 4, ry: 4,
          class: 'node-box',
          'fill-opacity': 0.5,
        }));
        const grpText = el('text', {
          x: n.x + BOX_PAD_X,
          y: n.hasNote ? n.y + 16 : n.centerY - gLabel(n) / 2,
          class: 'node-label',
        });
        TL.emit(grpText, n.lay.label.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.label.lineHeight });
        nodeLayer.appendChild(grpText);
        if (TL.rendersNote(TARGET, n)) {
          const grpNote = el('text', {
            x: n.x + BOX_PAD_X,
            y: n.y + n.boxH - 10 - gNote(n),
            class: 'node-note',
          });
          TL.emit(grpNote, n.lay.note.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.note.lineHeight });
          nodeLayer.appendChild(grpNote);
        }
        continue;
      }

      const boxClass   = 'node-box'   + (n.status === 'held' ? ' held' : n.status === 'legacy' ? ' legacy' : '');
      const labelClass = 'node-label' + (n.status === 'held' ? ' held' : n.status === 'legacy' ? ' legacy' : '');
      nodeLayer.appendChild(el('rect', {
        x: n.x, y: n.y,
        width: n.boxW, height: n.boxH,
        rx: 4, ry: 4,
        class: boxClass,
      }));
      const nodeText = el('text', {
        x: n.x + BOX_PAD_X,
        y: n.hasNote ? n.y + 16 : n.centerY - gLabel(n) / 2,
        class: labelClass,
      });
      TL.emit(nodeText, n.lay.label.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.label.lineHeight });
      nodeLayer.appendChild(nodeText);
      if (TL.rendersNote(TARGET, n)) {
        const noteClass = 'node-note' + (n.status === 'legacy' ? ' legacy' : '');
        const nodeNote = el('text', {
          x: n.x + BOX_PAD_X,
          y: n.y + n.boxH - 10 - gNote(n),
          class: noteClass,
        });
        TL.emit(nodeNote, n.lay.note.lines, { x: n.x + BOX_PAD_X, lineHeight: n.lay.note.lineHeight });
        nodeLayer.appendChild(nodeNote);
      }
    }

    /* ---------- pan / zoom ---------- */
    const canvasWrap = document.getElementById('canvasWrap');
    const stage = document.getElementById('stage');
    const zoomPct = document.getElementById('zoomPct');
    let tx = 0, ty = 0, scale = 1;

    /* Interaction floor. The ordinary zoom-out floor is this pattern's historical
       BASE_MIN_SCALE. But the panel-aware fit can legitimately land BELOW it on a
       constrained viewport (a tall diagram that collides with the chrome fits smaller
       than it used to), and a fixed floor above the fitted scale makes "zoom out"
       INCREASE the scale — the control reverses direction. So the live floor is the
       lower of the base floor and the most recent Fit. Fit itself is never clamped:
       clamping it would restore the panel collision this engine exists to avoid. */
    const BASE_MIN_SCALE = 0.15;
    let fittedMinScale = BASE_MIN_SCALE;
    /* FIT MODE. The view is "at Fit" after a fit and until the reader zooms, drags or
       wheels. Only a view at Fit follows a resize or a change in the chrome
       (`diagram-chrome-change`, from diagrams-chrome.js: a panel opening or closing, the
       compact layout switching on or off, its control band changing). A reader's own pan
       and zoom is never reset by a browser-toolbar resize or a disclosure. */
    let atFit = true;
    function apply() {
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      zoomPct.textContent = Math.round(scale * 100) + '%';
    }
    /* Shared DS fit contract (diagrams-fit.js): reserves the measured caption/legend
       and HUD bands, then centres in the remainder. With no visible panels both bands
       are 0 and this is arithmetically identical to the previous formula. clearance is
       TOTAL (the value formerly subtracted from the viewport), not per-side padding.
       v3 options: `balance` centres the drawing vertically between the chrome above and
       below it at the fitted scale, rather than on the whole canvas; `compactClearance`
       is the smaller total clearance used while the responsive chrome is compact. */
    const fitResult = () => window.DIAGRAM_FIT.compute({
      wrap: canvasWrap,
      bounds: { minX: 0, minY: 0, maxX: width, maxY: height },
      clearanceX: 80, clearanceY: 80, maxScale: 1.2, gutter: 26,
      balance: true, compactClearance: 32
    });
    function applyFit(f) {
      fittedMinScale = Math.min(BASE_MIN_SCALE, f.scale);
      scale = f.scale; tx = f.tx; ty = f.ty;
      atFit = true;
      apply();
    }
    /* The page's responsive chrome (diagrams-chrome.js), where it has one: its open compact
       panel, the Fit the reader returns to when that panel closes, and its one truthful way
       to close it. */
    const chrome = window.DIAGRAM_CHROME || null;
    /* FAIL-CLOSED with the chrome, on the same terms as the carriers above: the chrome
       declares its control area's edge, which only diagrams-fit.js v2 reads. An older copy
       would count an open compact panel as top chrome. */
    if (chrome && !(window.DIAGRAM_FIT.VERSION >= 2)) {
      throw new Error('The responsive chrome needs the current diagrams-fit.js. Re-vendor it with diagrams-chrome.js.');
    }
    const panelOpen = () => !!(chrome && chrome.openPanel(canvasWrap));
    const closedFit = () => (chrome ? chrome.withoutOpenPanel(canvasWrap, fitResult) : fitResult());
    /* The Fit while a compact panel is open. The drawing moves clear of the panel only where
       it keeps the size it has with the panel closed; otherwise it keeps that closed-panel
       Fit, and the panel, which the reader opened, overlays it until it closes. */
    const keepsSize = (f, c) => f.clear && f.scale >= c.scale * (1 - 1e-6);
    const fitAround = () => {
      const f = fitResult();
      if (!panelOpen()) return f;
      const c = closedFit();
      return keepsSize(f, c) ? f : c;
    };
    /* FIT, the reader's request, always ends at a usable fitted view: when the open compact
       panel would cover the drawing, Fit closes it through the chrome's state controller
       (trigger and panel together) and fits against the chrome that remains. */
    function fit() {
      if (panelOpen()) {
        const f = fitResult();
        if (keepsSize(f, closedFit())) { applyFit(f); return; }
        chrome.close(canvasWrap);
      }
      applyFit(fitResult());
    }
    fit();
    /* An automatic refit (a resize or a chrome change) applies only to a view at Fit, and
       follows the same rule: clear of an open panel at the closed-panel size, or that
       closed-panel Fit with the panel overlaying it. A reader's own pan and zoom stay. */
    const refitAtFit = () => {
      if (!atFit) return;
      applyFit(fitAround());
    };
    window.addEventListener('resize', refitAtFit);
    canvasWrap.addEventListener('diagram-chrome-change', refitAtFit);

    /* The view leaves Fit only when the reader actually moves it: a zoom already at its limit
       changes nothing, and a press that travels less than DRAG_START is a tap, not a pan. */
    const DRAG_START = 3;
    const zoomTo = (s) => { if (s === scale) return; scale = s; atFit = false; apply(); };
    document.getElementById('zoomIn').onclick  = () => zoomTo(Math.min(scale * 1.2, 4));
    document.getElementById('zoomOut').onclick = () => zoomTo(Math.max(scale / 1.2, fittedMinScale));
    document.getElementById('zoomFit').onclick = fit;

    if (POINTER) {
      /* GESTURES, through the shared DS pointer controller: one pointer pans from anywhere on the
         drawing region, nodes included; two pinch about their centroid; a wheel zooms about the
         pointer, one 1.1 step per event. The controller marks the canvas it owns, and diagrams.css
         gives that canvas `touch-action: none`, so a touch gesture there moves the drawing, never
         the page. A press that starts on a panel, the HUD or the chrome block stays native — the
         panels keep their taps and their own scrolling — and a wheel over one scrolls it unless it
         is a trackpad pinch (ctrlKey), which zooms the drawing. A press that stays inside the
         controller's tap slop is a tap, and a moved gesture swallows its own click, so the view
         leaves Fit only when the reader actually moves it. */
      const clampK = (k) => Math.max(fittedMinScale, Math.min(4, k));
      POINTER.attach({
        stage: canvasWrap,
        exclude: '.hud, .legend, .caption, .diagram-info',
        wheelStep: 1.1,
        clampK: clampK,
        getView: () => ({ k: scale, x: tx, y: ty }),
        setView: (v) => {
          /* A gesture that moves the view takes it off Fit; float noise from a still pinch does not. */
          if (Math.abs(v.k - scale) > 1e-9 * scale || Math.abs(v.x - tx) > 1e-6 || Math.abs(v.y - ty) > 1e-6) atFit = false;
          scale = v.k; tx = v.x; ty = v.y; apply();
        },
        zoomAt: (f, mx, my) => {
          const ns = clampK(scale * f);
          if (ns === scale) return;
          const k = ns / scale;
          tx = mx - (mx - tx) * k;
          ty = my - (my - ty) * k;
          scale = ns;
          atFit = false;
          apply();
        }
      });
    } else {
      /* LEGACY PATH, for a page without the gesture carrier: the mouse drag and wheel this engine
         has always had. Touch keeps the browser's own gestures there. */
      if (window.console) console.warn('diagrams-static-H-engine.js: load diagrams-pointer.js (v2) before the engine for touch pan and pinch.');
      let dragging = false, sx0, sy0, tx0, ty0;
      canvasWrap.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.hud, .legend, .caption, .diagram-info')) return;
        dragging = true;
        canvasWrap.classList.add('dragging');
        canvasWrap.setPointerCapture(ev.pointerId);
        sx0 = ev.clientX; sy0 = ev.clientY; tx0 = tx; ty0 = ty;
      });
      canvasWrap.addEventListener('pointermove', (ev) => {
        if (!dragging) return;
        const dx = ev.clientX - sx0, dy = ev.clientY - sy0;
        if (!dx && !dy) return;
        tx = tx0 + dx;
        ty = ty0 + dy;
        if (Math.abs(dx) >= DRAG_START || Math.abs(dy) >= DRAG_START) atFit = false;
        apply();
      });
      canvasWrap.addEventListener('pointerup', () => {
        dragging = false;
        canvasWrap.classList.remove('dragging');
      });
      canvasWrap.addEventListener('wheel', (ev) => {
        /* Over the chrome block a wheel scrolls an open panel and leaves the drawing alone; a
           pinch (a wheel carrying ctrlKey) still zooms the drawing, never the page. */
        if (!ev.ctrlKey && ev.target.closest('.diagram-info')) return;
        ev.preventDefault();
        const rect = canvasWrap.getBoundingClientRect();
        const mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
        const factor = ev.deltaY > 0 ? 1 / 1.1 : 1.1;
        const newScale = Math.max(fittedMinScale, Math.min(4, scale * factor));
        if (newScale === scale) return;
        const k = newScale / scale;
        tx = mx - (mx - tx) * k;
        ty = my - (my - ty) * k;
        scale = newScale;
        atFit = false;
        apply();
      }, { passive: false });
    }
  }

  /* Public entry. Gate the first measure/layout on web-font load so per-column
     widths are computed against the ACTUAL fonts, not the fallback. Measuring
     before the fonts load underestimates text width, which lets long first-level
     (section) labels bleed into the next column. The specific font specs the
     engine measures with are loaded explicitly, then render proceeds — with a
     safe fallback if the Font Loading API is unavailable. */
  function renderWhenFontsReady(TREE) {
    stackSpec(TREE);   // a malformed stack layout throws HERE, at the page's call, not inside a font promise
    const fonts = (typeof document !== 'undefined') && document.fonts;
    if (!fonts || typeof fonts.load !== 'function') { render(TREE); return; }
    const needed = [
      '400 13px "Inter"', '300 13px "Inter"', '500 14px "Inter"',
      '300 10px "JetBrains Mono"', '500 10px "JetBrains Mono"',
    ];
    Promise.all(needed.map((f) => fonts.load(f).catch(() => null)))
      .then(() => render(TREE))
      .catch(() => render(TREE));
  }

  window.DIAGRAMS = { render: renderWhenFontsReady };
})();
