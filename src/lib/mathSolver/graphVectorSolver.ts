import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

export interface ParsedEdge {
  u: string;
  v: string;
  weight: number;
}

export interface VertexDegreeRow {
  vertex: string;
  degree: number;
  inDegree: number;
  outDegree: number;
  neighbors: string[];
}

export interface GraphDegreeResult extends SolverOutcome {
  vertices: string[];
  edges: ParsedEdge[];
  directed: boolean;
  rows: VertexDegreeRow[];
  totalDegreeSum: number;
  handshakingHolds: boolean;
  oddDegreeCount: number;
}

export interface DijkstraStepRow {
  step: number;
  current: string;
  distSnapshot: Record<string, string>;
  relaxed: string;
}

export interface DijkstraResult extends SolverOutcome {
  vertices: string[];
  path: string[];
  totalDistance: string;
  traceRows: DijkstraStepRow[];
}

export function parseGraphInputs(
  rawVertices: string,
  rawEdges: string
): { vertices: string[]; edges: ParsedEdge[]; error?: string } {
  const explicitVerts = rawVertices
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const edges: ParsedEdge[] = [];
  const edgeTokens = rawEdges
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const tok of edgeTokens) {
    // Matches A-B:4, A->B:4, A B 4, A-B (default weight 1)
    const m = tok.match(
      /^([A-Za-z0-9_]+)\s*(?:->|--|-|—)\s*([A-Za-z0-9_]+)(?:\s*[:=]\s*(-?\d*\.?\d+))?$/
    );
    if (!m) {
      return {
        vertices: [],
        edges: [],
        error: `Could not parse edge "${tok}". Use format like A-B:4 or A-B.`,
      };
    }
    const u = m[1];
    const v = m[2];
    const w = m[3] !== undefined ? Number(m[3]) : 1;
    if (!Number.isFinite(w)) {
      return {
        vertices: [],
        edges: [],
        error: `Invalid weight on edge "${tok}".`,
      };
    }
    edges.push({ u, v, weight: w });
  }

  const vertSet = new Set<string>(explicitVerts);
  for (const e of edges) {
    vertSet.add(e.u);
    vertSet.add(e.v);
  }
  const vertices = Array.from(vertSet);

  if (vertices.length === 0) {
    return {
      vertices: [],
      edges: [],
      error: 'Enter at least one edge (e.g. A-B:4, A-C:2, B-C:1).',
    };
  }

  return { vertices, edges };
}

export function solveGraphDegrees(
  rawVertices: string,
  rawEdges: string,
  directed: boolean
): GraphDegreeResult {
  const parsed = parseGraphInputs(rawVertices, rawEdges);
  if (parsed.error) {
    return {
      ok: false,
      error: parsed.error,
      steps: [],
      finalAnswer: '',
      vertices: [],
      edges: [],
      directed,
      rows: [],
      totalDegreeSum: 0,
      handshakingHolds: false,
      oddDegreeCount: 0,
    };
  }

  const { vertices, edges } = parsed;
  const deg = new Map<string, number>();
  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const v of vertices) {
    deg.set(v, 0);
    inDeg.set(v, 0);
    outDeg.set(v, 0);
    adj.set(v, []);
  }

  for (const e of edges) {
    if (directed) {
      outDeg.set(e.u, (outDeg.get(e.u) ?? 0) + 1);
      inDeg.set(e.v, (inDeg.get(e.v) ?? 0) + 1);
      deg.set(e.u, (deg.get(e.u) ?? 0) + 1);
      deg.set(e.v, (deg.get(e.v) ?? 0) + 1);
      adj.get(e.u)?.push(`${e.v}(${formatMathNumber(e.weight, false)})`);
    } else {
      if (e.u === e.v) {
        // Self-loop contributes 2 to degree
        deg.set(e.u, (deg.get(e.u) ?? 0) + 2);
        adj.get(e.u)?.push(`${e.u}(${formatMathNumber(e.weight, false)})`);
      } else {
        deg.set(e.u, (deg.get(e.u) ?? 0) + 1);
        deg.set(e.v, (deg.get(e.v) ?? 0) + 1);
        adj.get(e.u)?.push(`${e.v}(${formatMathNumber(e.weight, false)})`);
        adj.get(e.v)?.push(`${e.u}(${formatMathNumber(e.weight, false)})`);
      }
    }
  }

  const rows: VertexDegreeRow[] = vertices.map((v) => ({
    vertex: v,
    degree: deg.get(v) ?? 0,
    inDegree: inDeg.get(v) ?? 0,
    outDegree: outDeg.get(v) ?? 0,
    neighbors: adj.get(v) ?? [],
  }));

  const totalDegreeSum = rows.reduce((sum, r) => sum + r.degree, 0);
  const expected = 2 * edges.length;
  const handshakingHolds = totalDegreeSum === expected;
  const oddDegreeVertices = rows.filter((r) => r.degree % 2 !== 0);

  const steps: SolverStep[] = [
    {
      title: 'Count Vertices |V| and Edges |E|',
      detail: `Graph has |V| = ${vertices.length} vertices and |E| = ${edges.length} ${directed ? 'directed' : 'undirected'} edge(s).`,
      math: `V = {${vertices.join(', ')}}`,
    },
    {
      title: 'Compute Vertex Degrees',
      detail: directed
        ? rows.map((r) => `${r.vertex}: in=${r.inDegree}, out=${r.outDegree}`).join('  |  ')
        : rows.map((r) => `deg(${r.vertex}) = ${r.degree}`).join('  |  '),
    },
    {
      title: 'Verify Handshaking Theorem',
      detail: directed
        ? `Sum of in-degrees = ${rows.reduce((s, r) => s + r.inDegree, 0)}, Sum of out-degrees = ${rows.reduce((s, r) => s + r.outDegree, 0)} = |E| (${edges.length}), total degree = 2|E| = ${expected}.`
        : `Σ deg(v) = ${rows.map((r) => r.degree).join(' + ')} = ${totalDegreeSum}, and 2|E| = 2(${edges.length}) = ${expected}.`,
      math: `Σ deg(v) = ${totalDegreeSum} = 2|E|  (${handshakingHolds ? 'Verified' : 'Mismatch'})`,
    },
  ];

  if (!directed) {
    const eulerNote =
      oddDegreeVertices.length === 0
        ? '0 odd-degree vertices ⇒ Eulerian Circuit possible (if connected).'
        : oddDegreeVertices.length === 2
          ? `2 odd-degree vertices (${oddDegreeVertices.map((r) => r.vertex).join(', ')}) ⇒ Eulerian Path possible (if connected).`
          : `${oddDegreeVertices.length} odd-degree vertices (even count) ⇒ No Eulerian path/circuit.`;
    steps.push({
      title: 'Odd-Degree Vertices & Eulerian Check',
      detail: eulerNote,
    });
  }

  return {
    ok: true,
    formula: directed
      ? 'Σ deg⁺(v) = Σ deg⁻(v) = |E|,  Σ deg(v) = 2|E|'
      : 'Handshaking Lemma: Σ_{v∈V} deg(v) = 2|E|',
    steps,
    finalAnswer: `|V| = ${vertices.length}, |E| = ${edges.length}, Σ deg(v) = ${totalDegreeSum} = 2|E|`,
    vertices,
    edges,
    directed,
    rows,
    totalDegreeSum,
    handshakingHolds,
    oddDegreeCount: oddDegreeVertices.length,
  };
}

export function solveDijkstraShortestPath(params: {
  rawVertices: string;
  rawEdges: string;
  source: string;
  target: string;
  directed: boolean;
}): DijkstraResult {
  const { rawVertices, rawEdges, source, target, directed } = params;
  const parsed = parseGraphInputs(rawVertices, rawEdges);

  const fail = (msg: string): DijkstraResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    vertices: [],
    path: [],
    totalDistance: '',
    traceRows: [],
  });

  if (parsed.error) return fail(parsed.error);

  const { vertices, edges } = parsed;
  const src = source.trim();
  const dst = target.trim();

  if (!vertices.includes(src)) {
    return fail(`Source vertex "${src}" not found in graph vertices (${vertices.join(', ')}).`);
  }
  if (!vertices.includes(dst)) {
    return fail(`Target vertex "${dst}" not found in graph vertices (${vertices.join(', ')}).`);
  }

  for (const e of edges) {
    if (e.weight < 0) {
      return fail(
        `Dijkstra requires non-negative weights (found edge ${e.u}-${e.v} with weight ${e.weight}).`
      );
    }
  }

  const adj = new Map<string, Array<{ to: string; weight: number }>>();
  for (const v of vertices) adj.set(v, []);
  for (const e of edges) {
    adj.get(e.u)?.push({ to: e.v, weight: e.weight });
    if (!directed && e.u !== e.v) {
      adj.get(e.v)?.push({ to: e.u, weight: e.weight });
    }
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();

  for (const v of vertices) {
    dist.set(v, v === src ? 0 : Infinity);
    prev.set(v, null);
  }

  const traceRows: DijkstraStepRow[] = [];
  const steps: SolverStep[] = [
    {
      title: `Initialize Distances from Source "${src}"`,
      detail: `Set dist[${src}] = 0 and all other vertices = ∞.`,
      math: vertices
        .map((v) => `${v}:${v === src ? '0' : '∞'}`)
        .join('  '),
    },
  ];

  for (let stepIdx = 1; stepIdx <= vertices.length; stepIdx++) {
    let u: string | null = null;
    let best = Infinity;
    for (const v of vertices) {
      if (!visited.has(v)) {
        const d = dist.get(v) ?? Infinity;
        if (d < best) {
          best = d;
          u = v;
        }
      }
    }

    if (u === null || !Number.isFinite(best)) break;
    visited.add(u);

    const relaxedLogs: string[] = [];
    for (const edge of adj.get(u) ?? []) {
      if (visited.has(edge.to)) continue;
      const alt = best + edge.weight;
      const oldDist = dist.get(edge.to) ?? Infinity;
      if (alt < oldDist) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
        relaxedLogs.push(
          `${edge.to}: ${Number.isFinite(oldDist) ? formatMathNumber(oldDist, false) : '∞'} → ${formatMathNumber(alt, false)}`
        );
      }
    }

    const snapshot: Record<string, string> = {};
    for (const v of vertices) {
      const d = dist.get(v) ?? Infinity;
      snapshot[v] = Number.isFinite(d) ? formatMathNumber(d, false) : '∞';
    }

    traceRows.push({
      step: stepIdx,
      current: u,
      distSnapshot: snapshot,
      relaxed: relaxedLogs.length > 0 ? relaxedLogs.join(', ') : 'No updates',
    });

    if (u === dst) break;
  }

  const finalDist = dist.get(dst) ?? Infinity;
  if (!Number.isFinite(finalDist)) {
    steps.push({
      title: 'Target Unreachable',
      detail: `There is no path from ${src} to ${dst}.`,
    });
    return {
      ok: true,
      formula: "Dijkstra's Greedy Edge Relaxation",
      steps,
      finalAnswer: `Unreachable (${src} ↛ ${dst})`,
      vertices,
      path: [],
      totalDistance: '∞',
      traceRows,
    };
  }

  const path: string[] = [];
  let curr: string | null = dst;
  while (curr !== null) {
    path.unshift(curr);
    curr = prev.get(curr) ?? null;
  }

  const formattedTotal = formatMathNumber(finalDist, false);
  steps.push({
    title: 'Reconstruct Shortest Path via Predecessors',
    detail: `Backtrack from target "${dst}" to source "${src}".`,
    math: `${path.join(' → ')}  (Total Weight = ${formattedTotal})`,
  });

  return {
    ok: true,
    formula: 'd[v] = min(d[v], d[u] + w(u, v))',
    steps,
    finalAnswer: `${path.join(' → ')} (Distance = ${formattedTotal})`,
    vertices,
    path,
    totalDistance: formattedTotal,
    traceRows,
  };
}

export function solveVectorOperations(
  dim: 2 | 3,
  u: number[],
  v: number[]
): SolverOutcome {
  const ux = u[0] ?? 0;
  const uy = u[1] ?? 0;
  const uz = dim === 3 ? (u[2] ?? 0) : 0;

  const vx = v[0] ?? 0;
  const vy = v[1] ?? 0;
  const vz = dim === 3 ? (v[2] ?? 0) : 0;

  const fmtVec = (arr: number[]) =>
    `(${arr.slice(0, dim).map((n) => formatMathNumber(n, false)).join(', ')})`;

  const dot = ux * vx + uy * vy + uz * vz;
  const magU = Math.hypot(ux, uy, uz);
  const magV = Math.hypot(vx, vy, vz);

  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;

  const sumVec = [ux + vx, uy + vy, uz + vz];
  const diffVec = [ux - vx, uy - vy, uz - vz];

  const steps: SolverStep[] = [
    {
      title: 'Dot Product (u · v)',
      detail:
        dim === 3
          ? `(${formatMathNumber(ux, false)})(${formatMathNumber(vx, false)}) + (${formatMathNumber(uy, false)})(${formatMathNumber(vy, false)}) + (${formatMathNumber(uz, false)})(${formatMathNumber(vz, false)})`
          : `(${formatMathNumber(ux, false)})(${formatMathNumber(vx, false)}) + (${formatMathNumber(uy, false)})(${formatMathNumber(vy, false)})`,
      math: `u · v = ${formatMathNumber(dot, false)}${Math.abs(dot) < 1e-9 ? '  (Orthogonal / Perpendicular!)' : ''}`,
    },
    {
      title: 'Vector Magnitudes (‖u‖ and ‖v‖)',
      detail: 'Euclidean norm √(x² + y²' + (dim === 3 ? ' + z²)' : ')'),
      math: `‖u‖ = ${formatMathNumber(magU, false)}   |   ‖v‖ = ${formatMathNumber(magV, false)}`,
    },
  ];

  if (dim === 3) {
    steps.push({
      title: 'Cross Product (u × v)',
      detail: 'Expand 3×3 determinant along î, ĵ, k̂.',
      math: `u × v = (${formatMathNumber(cx, false)})î + (${formatMathNumber(cy, false)})ĵ + (${formatMathNumber(cz, false)})k̂ = (${formatMathNumber(cx, false)}, ${formatMathNumber(cy, false)}, ${formatMathNumber(cz, false)})`,
    });
  } else {
    steps.push({
      title: '2D Cross Product (z-component u₁v₂ − u₂v₁)',
      detail: 'Signed area of parallelogram spanned by u and v.',
      math: `u × v = (${formatMathNumber(cz, false)})k̂`,
    });
  }

  let angleStr = 'Undefined (zero vector)';
  if (magU > 1e-9 && magV > 1e-9) {
    const cosTheta = Math.max(-1, Math.min(1, dot / (magU * magV)));
    const rad = Math.acos(cosTheta);
    const deg = (rad * 180) / Math.PI;
    angleStr = `${formatMathNumber(deg, false)}° (${formatMathNumber(rad, false)} rad)`;
    steps.push({
      title: 'Angle Between Vectors (θ)',
      detail: `cos θ = (u · v) / (‖u‖·‖v‖) = ${formatMathNumber(dot, false)} / (${formatMathNumber(magU, false)}·${formatMathNumber(magV, false)}) = ${formatMathNumber(cosTheta, false)}`,
      math: `θ = arccos(${formatMathNumber(cosTheta, false)}) = ${angleStr}`,
    });
  }

  if (magU > 1e-9) {
    const unitU = [ux / magU, uy / magU, uz / magU];
    steps.push({
      title: 'Sum, Difference & Unit Vector û',
      detail: `u + v = ${fmtVec(sumVec)},  u − v = ${fmtVec(diffVec)}`,
      math: `û = u / ‖u‖ = (${unitU.slice(0, dim).map((n) => formatMathNumber(n, true)).join(', ')})`,
    });
  }

  return {
    ok: true,
    formula: 'u·v = Σuᵢvᵢ,  ‖u‖ = √(u·u),  cos θ = (u·v)/(‖u‖‖v‖)',
    steps,
    finalAnswer: `u·v = ${formatMathNumber(dot, false)} · ‖u‖ = ${formatMathNumber(magU, false)} · θ = ${angleStr}`,
  };
}

export interface GraphStructureResult extends SolverOutcome {
  vertices: string[];
  directed: boolean;
  adjacencyMatrix: number[][];
  hasCycle: boolean;
  cyclePath: string[];
  pathFound: string[];
}

export function solveGraphAdjacencyAndCycles(params: {
  rawVertices: string;
  rawEdges: string;
  directed: boolean;
  source?: string;
  target?: string;
}): GraphStructureResult {
  const { rawVertices, rawEdges, directed, source = '', target = '' } = params;
  const fail = (msg: string): GraphStructureResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    vertices: [],
    directed,
    adjacencyMatrix: [],
    hasCycle: false,
    cyclePath: [],
    pathFound: [],
  });

  const parsed = parseGraphInputs(rawVertices, rawEdges);
  if (parsed.error) return fail(parsed.error);

  const { vertices, edges } = parsed;
  const n = vertices.length;
  const idxMap = new Map<string, number>();
  vertices.forEach((v, i) => idxMap.set(v, i));

  const adjMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const adjList = new Map<string, string[]>();
  for (const v of vertices) adjList.set(v, []);

  for (const e of edges) {
    const ui = idxMap.get(e.u)!;
    const vi = idxMap.get(e.v)!;
    adjMatrix[ui][vi] = e.weight === 1 ? 1 : e.weight;
    if (!adjList.get(e.u)!.includes(e.v)) adjList.get(e.u)!.push(e.v);
    if (!directed && e.u !== e.v) {
      adjMatrix[vi][ui] = e.weight === 1 ? 1 : e.weight;
      if (!adjList.get(e.v)!.includes(e.u)) adjList.get(e.v)!.push(e.u);
    }
  }

  // Cycle Detection
  let hasCycle = false;
  let cyclePath: string[] = [];

  if (directed) {
    const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
    const stack: string[] = [];
    for (const v of vertices) state.set(v, 0);

    const dfsDir = (u: string): boolean => {
      state.set(u, 1);
      stack.push(u);
      for (const w of adjList.get(u) ?? []) {
        const st = state.get(w);
        if (st === 1) {
          const startIdx = stack.indexOf(w);
          cyclePath = [...stack.slice(startIdx), w];
          return true;
        }
        if (st === 0 && dfsDir(w)) return true;
      }
      stack.pop();
      state.set(u, 2);
      return false;
    };

    for (const v of vertices) {
      if (state.get(v) === 0 && dfsDir(v)) {
        hasCycle = true;
        break;
      }
    }
  } else {
    const visited = new Set<string>();
    const parent = new Map<string, string | null>();
    const stack: string[] = [];

    const dfsUndir = (u: string, p: string | null): boolean => {
      visited.add(u);
      parent.set(u, p);
      stack.push(u);
      for (const w of adjList.get(u) ?? []) {
        if (w === u) {
          cyclePath = [u, u];
          return true;
        }
        if (!visited.has(w)) {
          if (dfsUndir(w, u)) return true;
        } else if (w !== p) {
          const startIdx = stack.indexOf(w);
          if (startIdx >= 0) {
            cyclePath = [...stack.slice(startIdx), w];
            return true;
          }
        }
      }
      stack.pop();
      return false;
    };

    for (const v of vertices) {
      if (!visited.has(v) && dfsUndir(v, null)) {
        hasCycle = true;
        break;
      }
    }
  }

  // Path detection (BFS from source to target)
  const src = source.trim() || vertices[0];
  const dst = target.trim() || vertices[vertices.length - 1];
  let pathFound: string[] = [];
  if (vertices.includes(src) && vertices.includes(dst)) {
    const q: string[] = [src];
    const seen = new Set<string>([src]);
    const prev = new Map<string, string | null>([[src, null]]);
    while (q.length > 0) {
      const curr = q.shift()!;
      if (curr === dst) {
        let p: string | null = dst;
        while (p !== null) {
          pathFound.unshift(p);
          p = prev.get(p) ?? null;
        }
        break;
      }
      for (const nxt of adjList.get(curr) ?? []) {
        if (!seen.has(nxt)) {
          seen.add(nxt);
          prev.set(nxt, curr);
          q.push(nxt);
        }
      }
    }
  }

  const steps: SolverStep[] = [
    {
      title: `Construct ${n}×${n} Adjacency Matrix`,
      detail: directed
        ? 'Entry A[i][j] = weight (or 1) if directed edge i → j exists, else 0.'
        : 'Symmetric matrix: A[i][j] = A[j][i] = weight (or 1) if edge {i, j} exists.',
      math: `${n}×${n} matrix over V = {${vertices.join(', ')}}`,
    },
    {
      title: `Cycle Detection (${directed ? '3-Color DFS' : 'Parent-Tracked DFS'})`,
      detail: hasCycle
        ? `Cycle detected in the graph: ${cyclePath.join(' → ')}.`
        : 'No back-edges found — the graph is Acyclic (Tree/Forest or DAG).',
      math: hasCycle ? `Cycle: ${cyclePath.join(' → ')}` : 'Acyclic (No Cycles)',
    },
    {
      title: `Path Reachability (${src} → ${dst})`,
      detail:
        pathFound.length > 0
          ? `Path exists with ${pathFound.length - 1} edge(s): ${pathFound.join(' → ')}.`
          : `No path exists from ${src} to ${dst}.`,
      math: pathFound.length > 0 ? pathFound.join(' → ') : `${src} ↛ ${dst}`,
    },
  ];

  return {
    ok: true,
    classification: `${directed ? 'Directed' : 'Undirected'} · ${hasCycle ? 'Cyclic' : 'Acyclic'}`,
    simplifiedForm: `|V|=${n}, |E|=${edges.length}`,
    formula: 'Adjacency Matrix A[i][j] + DFS Cycle & BFS Path Check',
    steps,
    finalAnswer: `${hasCycle ? `Cycle Found (${cyclePath.join('→')})` : 'Acyclic'} · Path ${src}→${dst}: ${pathFound.length > 0 ? pathFound.join('→') : 'None'}`,
    vertices,
    directed,
    adjacencyMatrix: adjMatrix,
    hasCycle,
    cyclePath,
    pathFound,
  };
}

export interface TraversalTraceRow {
  step: number;
  current: string;
  action: string;
  containerState: string;
  visitedOrder: string;
}

export interface GraphTraversalResult extends SolverOutcome {
  mode: 'bfs' | 'dfs';
  order: string[];
  traceRows: TraversalTraceRow[];
}

export function solveGraphTraversal(params: {
  rawVertices: string;
  rawEdges: string;
  directed: boolean;
  startVertex: string;
  mode: 'bfs' | 'dfs';
}): GraphTraversalResult {
  const { rawVertices, rawEdges, directed, startVertex, mode } = params;
  const fail = (msg: string): GraphTraversalResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    mode,
    order: [],
    traceRows: [],
  });

  const parsed = parseGraphInputs(rawVertices, rawEdges);
  if (parsed.error) return fail(parsed.error);

  const { vertices, edges } = parsed;
  const start = startVertex.trim() || vertices[0];
  if (!vertices.includes(start)) {
    return fail(`Start vertex "${start}" is not in V = {${vertices.join(', ')}}.`);
  }

  const adj = new Map<string, string[]>();
  for (const v of vertices) adj.set(v, []);
  for (const e of edges) {
    if (!adj.get(e.u)!.includes(e.v)) adj.get(e.u)!.push(e.v);
    if (!directed && e.u !== e.v && !adj.get(e.v)!.includes(e.u)) {
      adj.get(e.v)!.push(e.u);
    }
  }

  const traceRows: TraversalTraceRow[] = [];
  const order: string[] = [];
  const visited = new Set<string>();
  let stepCount = 0;

  if (mode === 'bfs') {
    const queue: string[] = [start];
    const discovered = new Set<string>([start]);
    traceRows.push({
      step: 0,
      current: '—',
      action: `Enqueue start vertex ${start}`,
      containerState: `[${queue.join(', ')}]`,
      visitedOrder: '—',
    });

    while (queue.length > 0) {
      const u = queue.shift()!;
      visited.add(u);
      order.push(u);
      const newlyQueued: string[] = [];
      for (const nxt of adj.get(u) ?? []) {
        if (!discovered.has(nxt)) {
          discovered.add(nxt);
          queue.push(nxt);
          newlyQueued.push(nxt);
        }
      }
      stepCount++;
      traceRows.push({
        step: stepCount,
        current: u,
        action:
          newlyQueued.length > 0
            ? `Dequeue ${u}; enqueue {${newlyQueued.join(', ')}}`
            : `Dequeue ${u}; no unvisited neighbors`,
        containerState: queue.length > 0 ? `[${queue.join(', ')}]` : 'Empty []',
        visitedOrder: order.join(' → '),
      });
    }
  } else {
    const stack: string[] = [start];
    traceRows.push({
      step: 0,
      current: '—',
      action: `Push start vertex ${start}`,
      containerState: `[${stack.join(', ')}]`,
      visitedOrder: '—',
    });

    while (stack.length > 0) {
      const u = stack.pop()!;
      if (visited.has(u)) continue;
      visited.add(u);
      order.push(u);

      const neighbors = (adj.get(u) ?? []).filter((nxt) => !visited.has(nxt));
      // Push in reverse order so leftmost neighbor sits on top of the stack
      for (let i = neighbors.length - 1; i >= 0; i--) {
        stack.push(neighbors[i]);
      }
      stepCount++;
      traceRows.push({
        step: stepCount,
        current: u,
        action:
          neighbors.length > 0
            ? `Pop ${u}; push {${neighbors.join(', ')}}`
            : `Pop ${u}; backtrack`,
        containerState: stack.length > 0 ? `[${stack.join(', ')}]` : 'Empty []',
        visitedOrder: order.join(' → '),
      });
    }
  }

  const unreached = vertices.filter((v) => !visited.has(v));
  const steps: SolverStep[] = [
    {
      title:
        mode === 'bfs'
          ? `Initialize Queue (FIFO) with Start Vertex "${start}"`
          : `Initialize Stack (LIFO) with Start Vertex "${start}"`,
      detail:
        mode === 'bfs'
          ? 'BFS explores neighbors level-by-level using a First-In First-Out Queue.'
          : 'DFS explores as deep as possible before backtracking using a Last-In First-Out Stack.',
      math: `Start = ${start}   |   ${mode === 'bfs' ? 'Queue' : 'Stack'} = [${start}]`,
    },
    {
      title: `Trace ${order.length} Visited Vertex/Vertices`,
      detail:
        unreached.length > 0
          ? `Reached ${order.length} of ${vertices.length} vertices. Unreachable from ${start}: {${unreached.join(', ')}}.`
          : `All ${vertices.length} vertices visited from ${start}.`,
      math: order.join(' → '),
    },
  ];

  return {
    ok: true,
    classification:
      mode === 'bfs'
        ? 'Breadth-First Search (Queue / Level-Order)'
        : 'Depth-First Search (Stack / Backtracking)',
    simplifiedForm: `${order.length}/${vertices.length} vertices visited`,
    formula:
      mode === 'bfs'
        ? 'FIFO Queue: Dequeue u, enqueue unvisited neighbors'
        : 'LIFO Stack: Pop u, push unvisited neighbors',
    steps,
    finalAnswer: `${mode.toUpperCase()} Order: ${order.join(' → ')}`,
    mode,
    order,
    traceRows,
  };
}
