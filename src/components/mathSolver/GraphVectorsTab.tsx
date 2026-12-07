import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveDijkstraShortestPath,
  solveGraphDegrees,
  solveVectorOperations,
} from '../../lib/mathSolver/graphVectorSolver';
import { StepSolutionCard } from './StepSolutionCard';

type GraphVectorMode = 'dijkstra' | 'degrees' | 'vectors';

function toNum(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function GraphVectorsTab() {
  const [subMode, setSubMode] = useState<GraphVectorMode>('dijkstra');

  // Graph state
  const [verticesInput, setVerticesInput] = useState('A, B, C, D, E');
  const [edgesInput, setEdgesInput] = useState(
    'A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2'
  );
  const [directed, setDirected] = useState(false);
  const [source, setSource] = useState('A');
  const [target, setTarget] = useState('E');

  // Vector state
  const [dim, setDim] = useState<2 | 3>(3);
  const [vecU, setVecU] = useState(['2', '-1', '3']);
  const [vecV, setVecV] = useState(['1', '4', '-2']);

  const degreeResult = useMemo(
    () => solveGraphDegrees(verticesInput, edgesInput, directed),
    [verticesInput, edgesInput, directed]
  );

  const dijkstraResult = useMemo(
    () =>
      solveDijkstraShortestPath({
        rawVertices: verticesInput,
        rawEdges: edgesInput,
        source,
        target,
        directed,
      }),
    [verticesInput, edgesInput, source, target, directed]
  );

  const vectorResult = useMemo(
    () => solveVectorOperations(dim, vecU.map(toNum), vecV.map(toNum)),
    [dim, vecU, vecV]
  );

  const handleLoadExample = () => {
    if (subMode === 'vectors') {
      setDim(3);
      setVecU(['3', '-2', '6']);
      setVecV(['1', '4', '-1']);
    } else {
      setVerticesInput('S, A, B, C, T');
      setEdgesInput('S-A:3, S-B:6, A-B:2, A-C:5, B-C:1, B-T:7, C-T:3');
      setSource('S');
      setTarget('T');
      setDirected(false);
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Graph Theory &amp; Vectors
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Degrees, Dijkstra shortest path &amp; vector algebra
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadExample}
            className="min-h-[38px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-[#22477B] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Sparkles size={13} />
            <span>Load Example</span>
          </button>
        </div>

        {/* Sub-Mode Switch */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          {[
            { id: 'dijkstra', label: 'Dijkstra' },
            { id: 'degrees', label: 'Degrees' },
            { id: 'vectors', label: 'Vectors' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSubMode(m.id as GraphVectorMode)}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                subMode === m.id
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {subMode !== 'vectors' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                Graph Type
              </span>
              <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
                {[
                  { val: false, label: 'Undirected' },
                  { val: true, label: 'Directed' },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setDirected(opt.val)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-all ${
                      directed === opt.val
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                        : 'text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="graph-verts"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Vertices (optional if listed in edges)
              </label>
              <input
                id="graph-verts"
                type="text"
                value={verticesInput}
                onChange={(e) => setVerticesInput(e.target.value)}
                placeholder="A, B, C, D, E"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="graph-edges"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Weighted Edges (format: U-V:weight)
              </label>
              <textarea
                id="graph-edges"
                rows={3}
                value={edgesInput}
                onChange={(e) => setEdgesInput(e.target.value)}
                placeholder="A-B:4, A-C:2, B-C:1"
                className="w-full p-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            {subMode === 'dijkstra' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="dijk-src"
                    className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                  >
                    Source Vertex
                  </label>
                  <input
                    id="dijk-src"
                    type="text"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="dijk-dst"
                    className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                  >
                    Target Vertex
                  </label>
                  <input
                    id="dijk-dst"
                    type="text"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                Dimension
              </span>
              <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
                {([2, 3] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDim(d)}
                    className={`min-h-[32px] px-3 rounded-lg font-mono-code text-xs font-bold ${
                      dim === d
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                        : 'text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {d}D
                  </button>
                ))}
              </div>
            </div>

            {(['u', 'v'] as const).map((vecName) => {
              const values = vecName === 'u' ? vecU : vecV;
              const setter = vecName === 'u' ? setVecU : setVecV;
              const labels = ['x (î)', 'y (ĵ)', 'z (k̂)'];
              return (
                <div key={vecName} className="space-y-1">
                  <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                    Vector {vecName}
                  </span>
                  <div
                    className="grid gap-2"
                    style={{
                      gridTemplateColumns: `repeat(${dim}, minmax(0, 1fr))`,
                    }}
                  >
                    {Array.from({ length: dim }, (_, i) => (
                      <div key={i} className="space-y-0.5">
                        <span className="text-[10px] font-mono-code text-slate-500 dark:text-[#A7B4C7]">
                          {labels[i]}
                        </span>
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          aria-label={`Vector ${vecName} ${labels[i]}`}
                          value={values[i]}
                          onChange={(e) => {
                            const next = e.target.value;
                            setter((prev) =>
                              prev.map((item, idx) => (idx === i ? next : item))
                            );
                          }}
                          className="w-full min-h-[40px] px-2 text-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'degrees' && (
          <StepSolutionCard
            outcome={degreeResult}
            extraContent={
              degreeResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Vertex Degree Table
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs font-mono-code tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">Vertex</th>
                          {degreeResult.directed ? (
                            <>
                              <th className="px-3 py-2">In-Deg</th>
                              <th className="px-3 py-2">Out-Deg</th>
                            </>
                          ) : (
                            <th className="px-3 py-2">Degree</th>
                          )}
                          <th className="px-3 py-2">Adjacent Edges</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {degreeResult.rows.map((r, idx) => (
                          <tr
                            key={r.vertex}
                            className={
                              idx % 2 === 0
                                ? 'bg-white dark:bg-[#111C2E]'
                                : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-3 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              {r.vertex}
                            </td>
                            {degreeResult.directed ? (
                              <>
                                <td className="px-3 py-2">{r.inDegree}</td>
                                <td className="px-3 py-2">{r.outDegree}</td>
                              </>
                            ) : (
                              <td className="px-3 py-2 font-bold">{r.degree}</td>
                            )}
                            <td className="px-3 py-2 text-slate-600 dark:text-[#A7B4C7]">
                              {r.neighbors.join(', ') || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            }
          />
        )}

        {subMode === 'dijkstra' && (
          <StepSolutionCard
            outcome={dijkstraResult}
            extraContent={
              dijkstraResult.ok &&
              dijkstraResult.traceRows.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Dijkstra Distance Relaxation Table
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-2.5 py-2">Step</th>
                          <th className="px-2.5 py-2">Visit</th>
                          {dijkstraResult.vertices.map((v) => (
                            <th key={v} className="px-2.5 py-2">
                              d[{v}]
                            </th>
                          ))}
                          <th className="px-3 py-2 text-left">Relaxed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {dijkstraResult.traceRows.map((row, idx) => (
                          <tr
                            key={row.step}
                            className={
                              idx % 2 === 0
                                ? 'bg-white dark:bg-[#111C2E]'
                                : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-2.5 py-2">{row.step}</td>
                            <td className="px-2.5 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              {row.current}
                            </td>
                            {dijkstraResult.vertices.map((v) => (
                              <td key={v} className="px-2.5 py-2">
                                {row.distSnapshot[v]}
                              </td>
                            ))}
                            <td className="px-3 py-2 text-left text-slate-600 dark:text-[#A7B4C7] whitespace-nowrap">
                              {row.relaxed}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            }
          />
        )}

        {subMode === 'vectors' && <StepSolutionCard outcome={vectorResult} />}
      </div>
    </div>
  );
}
