import { ArrowRight, BookOpen, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

export type FormulaTargetTab =
  | 'universal'
  | 'unit1'
  | 'unit2'
  | 'unit3'
  | 'unit4'
  | 'unit5'
  | 'unit6'
  | 'algebra'
  | 'calculus'
  | 'trigonometry'
  | 'statistics';

export interface MathFormulaItem {
  id: string;
  topic:
    | 'FWU BCAM112 Unit I'
    | 'FWU BCAM112 Unit II'
    | 'FWU BCAM112 Unit III'
    | 'FWU BCAM112 Unit IV'
    | 'FWU BCAM112 Unit V'
    | 'FWU BCAM112 Unit VI'
    | 'Algebra, Calculus, Trig & Stats';
  title: string;
  formula: string;
  note: string;
  exampleQuery: string;
  targetTab: FormulaTargetTab;
}

const FORMULA_CATALOG: MathFormulaItem[] = [
  // FWU BCAM112 Unit I — Logic & Discrete Structures
  {
    id: 'u1-contrapositive',
    topic: 'FWU BCAM112 Unit I',
    title: 'Propositional Logic & Tautology',
    formula: '(P → Q) ↔ (¬Q → ¬P)',
    note: 'Generates full truth table and verifies logical equivalence.',
    exampleQuery: '(P -> Q) <-> (~Q -> ~P)',
    targetTab: 'universal',
  },
  {
    id: 'u1-boolean',
    topic: 'FWU BCAM112 Unit I',
    title: 'Boolean Expression Simplification (SOP)',
    formula: "A'B'C + A'BC + AB'C + ABC = C",
    note: 'Minimizes canonical minterms into simplified Boolean expression.',
    exampleQuery: "A'B'C + A'BC + AB'C + ABC",
    targetTab: 'universal',
  },
  {
    id: 'u1-predicate',
    topic: 'FWU BCAM112 Unit I',
    title: 'Predicate Logic Quantifiers (∀ & ∃)',
    formula: '∀x P(x),   ∃x P(x),   ∀x ∃y P(x, y)',
    note: 'Evaluates quantified predicates across finite universe of discourse.',
    exampleQuery: '∀x ∈ {1,2,3,4,5}: x^2 < 30',
    targetTab: 'unit1',
  },
  {
    id: 'u1-sets',
    topic: 'FWU BCAM112 Unit I',
    title: 'Set Operations & Cartesian Product',
    formula: '|A ∪ B| = |A| + |B| − |A ∩ B|,   |A × B| = |A|·|B|,   |P(A)| = 2^|A|',
    note: 'Computes Union, Intersection, Difference, Cartesian Pairs & Power Set.',
    exampleQuery: '{1, 2, 3, 4} ∪ {3, 4, 5, 6}',
    targetTab: 'universal',
  },
  {
    id: 'u1-relations',
    topic: 'FWU BCAM112 Unit I',
    title: 'Relation Properties & Equivalence',
    formula: 'Reflexive ∧ Symmetric ∧ Transitive ⇒ Equivalence Relation',
    note: 'Checks Reflexive, Irreflexive, Symmetric, Antisymmetric & Transitive pairs.',
    exampleQuery: 'R = {(1,1), (2,2), (3,3), (1,2), (2,1)}',
    targetTab: 'unit1',
  },
  {
    id: 'u1-functions',
    topic: 'FWU BCAM112 Unit I',
    title: 'Function Types (Injective, Surjective, Bijective)',
    formula: 'f: A → B  is Bijective ⇔ Injective (1-to-1) ∧ Surjective (Onto)',
    note: 'Tests mapping validity, one-to-one, onto, and bijectivity.',
    exampleQuery: 'f = {(1,a), (2,b), (3,c)} on A={1,2,3}, B={a,b,c}',
    targetTab: 'unit1',
  },

  // FWU BCAM112 Unit II — Linear Algebra for Computer
  {
    id: 'u2-mat-ops',
    topic: 'FWU BCAM112 Unit II',
    title: 'Matrix Addition, Multiplication & Transpose',
    formula: '(A ± B)ᵢⱼ = Aᵢⱼ ± Bᵢⱼ,   (AB)ᵢⱼ = Σₖ AᵢₖBₖⱼ,   (Aᵀ)ᵢⱼ = Aⱼᵢ',
    note: 'Step-by-step entrywise and row-by-column matrix operations.',
    exampleQuery: '[[1, 2], [3, 4]] * [[2, 0], [1, 5]]',
    targetTab: 'universal',
  },
  {
    id: 'u2-det-inv',
    topic: 'FWU BCAM112 Unit II',
    title: 'Determinant & Matrix Inverse',
    formula: 'A⁻¹ = (1 / |A|) · adj(A)   (|A| ≠ 0)',
    note: 'Cofactor expansion, adjugate transpose, and inverse verification.',
    exampleQuery: 'inv([[4, 7], [2, 6]])',
    targetTab: 'universal',
  },
  {
    id: 'u2-rank-gauss',
    topic: 'FWU BCAM112 Unit II',
    title: 'Matrix Rank & Gaussian Elimination (AX = B)',
    formula: 'rank(A) = # non-zero rows in Row Echelon Form (REF)',
    note: 'Step-by-step elementary row operations and back-substitution.',
    exampleQuery: 'Row Echelon Form & Gaussian Elimination',
    targetTab: 'unit2',
  },
  {
    id: 'u2-cramer',
    topic: 'FWU BCAM112 Unit II',
    title: "Cramer's Rule for Linear Systems",
    formula: 'xᵢ = det(Aᵢ) / det(A)',
    note: 'Solves 2×2 or 3×3 systems using column-replaced determinants.',
    exampleQuery: 'cramer([[2, 1], [1, -1]], [5, 1])',
    targetTab: 'universal',
  },
  {
    id: 'u2-eigen',
    topic: 'FWU BCAM112 Unit II',
    title: '2×2 Eigenvalues & Eigenvectors',
    formula: 'det(A − λI) = λ² − tr(A)·λ + det(A) = 0,   (A − λI)v = 0',
    note: 'Solves characteristic quadratic and finds corresponding eigenvectors.',
    exampleQuery: 'Eigenvalues of [[4, 1], [2, 3]]',
    targetTab: 'unit2',
  },

  // FWU BCAM112 Unit III — Combinatorics & Recursion
  {
    id: 'u3-npr-ncr',
    topic: 'FWU BCAM112 Unit III',
    title: 'Permutations (nPr) & Combinations (nCr)',
    formula: 'ⁿPᵣ = n! / (n − r)!,   ⁿCᵣ = n! / (r! · (n − r)!)',
    note: 'Ordered arrangements and unordered selections.',
    exampleQuery: '8C3',
    targetTab: 'universal',
  },
  {
    id: 'u3-circular-rep',
    topic: 'FWU BCAM112 Unit III',
    title: 'Circular & Repetition Permutations',
    formula: 'Circular: (n − 1)!,   Repetition: nʳ,   Multiset: n! / (r₁!·r₂!·...)',
    note: 'Round-table seating, with-replacement strings, and repeated-letter words.',
    exampleQuery: 'Circular (6−1)! = 120; MISSISSIPPI multiset',
    targetTab: 'unit3',
  },
  {
    id: 'u3-binomial',
    topic: 'FWU BCAM112 Unit III',
    title: 'Binomial Expansion Theorem',
    formula: '(x + y)ⁿ = Σ_{k=0}^n ⁿCₖ · xⁿ⁻ᵏ · yᵏ',
    note: 'Expands algebraic binomial powers with Pascal coefficients.',
    exampleQuery: 'expand((2x - 3)^4)',
    targetTab: 'universal',
  },
  {
    id: 'u3-recurrence',
    topic: 'FWU BCAM112 Unit III',
    title: 'Linear Recurrence Relations',
    formula: 'aₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂ + d  ⇒  r² − c₁r − c₂ = 0',
    note: 'Computes sequence terms and closed-form characteristic roots.',
    exampleQuery: 'a_n = 1*a_{n-1} + 1*a_{n-2} (Fibonacci)',
    targetTab: 'unit3',
  },

  // FWU BCAM112 Unit IV — Graph Theory for Computer Applications
  {
    id: 'u4-degrees',
    topic: 'FWU BCAM112 Unit IV',
    title: 'Handshaking Lemma & Vertex Degrees',
    formula: 'Σ_{v ∈ V} deg(v) = 2|E|,   Σ deg⁺(v) = Σ deg⁻(v) = |E|',
    note: 'Computes vertex degrees, in/out-degrees, and Eulerian checks.',
    exampleQuery: 'Graph V={A,B,C,D,E}, E={A-B, A-C, B-D, C-E}',
    targetTab: 'unit4',
  },
  {
    id: 'u4-adj-cycle',
    topic: 'FWU BCAM112 Unit IV',
    title: 'Adjacency Matrix & Cycle / Path Detection',
    formula: 'A[i][j] = w(i, j) if (i, j) ∈ E else 0',
    note: 'Builds adjacency matrix, detects cycles via DFS, and verifies s→t paths.',
    exampleQuery: 'Adjacency Matrix & Cycle Checker',
    targetTab: 'unit4',
  },
  {
    id: 'u4-bfs-dfs',
    topic: 'FWU BCAM112 Unit IV',
    title: 'BFS (Queue) & DFS (Stack) Graph Traversal',
    formula: 'BFS: FIFO Queue (Level-Order)   |   DFS: LIFO Stack (Depth-First)',
    note: 'Traces step-by-step Queue/Stack contents and visited order.',
    exampleQuery: 'BFS & DFS Traversal Trace',
    targetTab: 'unit4',
  },
  {
    id: 'u4-dijkstra',
    topic: 'FWU BCAM112 Unit IV',
    title: "Dijkstra's Shortest Path Algorithm",
    formula: 'd[v] = min(d[v], d[u] + w(u, v))',
    note: 'Greedy weighted shortest path with step-by-step relaxation table.',
    exampleQuery: 'Weighted Shortest Path from A to E',
    targetTab: 'unit4',
  },

  // FWU BCAM112 Unit V — Vector & Vector Space
  {
    id: 'u5-proj-cross',
    topic: 'FWU BCAM112 Unit V',
    title: 'Dot Product, Projection & Cross Product',
    formula: 'proj_b(a) = ((a·b)/‖b‖²)b,   Area = ‖a × b‖',
    note: 'Angle between vectors, unit vector, orthogonal projection & parallelogram area.',
    exampleQuery: 'cross([2, 3, 4], [5, 6, 7])',
    targetTab: 'universal',
  },
  {
    id: 'u5-triple-prod',
    topic: 'FWU BCAM112 Unit V',
    title: 'Scalar & Vector Triple Products',
    formula: '[a b c] = a·(b × c),   a × (b × c) = (a·c)b − (a·b)c',
    note: 'Tests coplanarity ([a b c] = 0), parallelepiped volume, and BAC-CAB rule.',
    exampleQuery: 'a=(2,-1,3), b=(1,4,-2), c=(3,2,1)',
    targetTab: 'unit5',
  },
  {
    id: 'u5-basis-gs',
    topic: 'FWU BCAM112 Unit V',
    title: 'Linear Independence, Basis & Gram-Schmidt',
    formula: 'uₖ = vₖ − Σ ((vₖ·uⱼ)/(uⱼ·uⱼ)) uⱼ,   eₖ = uₖ / ‖uₖ‖',
    note: 'Finds rank/dimension via REF and constructs an orthonormal basis.',
    exampleQuery: 'v1=(1,1,0), v2=(1,0,1), v3=(0,1,1)',
    targetTab: 'unit5',
  },

  // FWU BCAM112 Unit VI — Optimization
  {
    id: 'u6-lpp-graphical',
    topic: 'FWU BCAM112 Unit VI',
    title: 'LPP Graphical Corner-Point Theorem',
    formula: 'Optimize Z = c₁x₁ + c₂x₂ at feasible boundary intersections',
    note: 'Evaluates objective Z at every feasible corner vertex.',
    exampleQuery: 'Minimize Z = 20x + 10y subject to constraints',
    targetTab: 'unit6',
  },
  {
    id: 'u6-simplex',
    topic: 'FWU BCAM112 Unit VI',
    title: 'Simplex Method (Step-by-Step Tableaus)',
    formula: 'Max/Min Z with Slack (sᵢ), Surplus (eᵢ) & Pivot Ratio Test',
    note: 'Full iterative Simplex Tableaus highlighting entering/leaving variables.',
    exampleQuery: 'Max Z = 3x1 + 5x2 + 4x3 with Simplex',
    targetTab: 'unit6',
  },
  {
    id: 'u6-grad-descent',
    topic: 'FWU BCAM112 Unit VI',
    title: 'Gradient Descent Iterative Update',
    formula: 'x_{k+1} = x_k − α · f′(x_k)',
    note: 'Computes symbolic f′(x) and steps toward local minimum with step size α.',
    exampleQuery: 'f(x) = x^4 - 3x^3 + 2, x0 = 3.5, α = 0.04',
    targetTab: 'unit6',
  },

  // General Algebra, Calculus, Trigonometry & Statistics
  {
    id: 'gen-quad',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Quadratic Formula',
    formula: 'x = (−b ± √(b² − 4ac)) / (2a)',
    note: 'Solves ax² + bx + c = 0 with discriminant step-by-step.',
    exampleQuery: '2x^2 - 5x - 3 = 0',
    targetTab: 'universal',
  },
  {
    id: 'gen-deriv',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Product, Quotient & Chain Derivatives',
    formula: 'd/dx[u·v] = u′v + uv′,   d/dx[xⁿ] = n·xⁿ⁻¹',
    note: 'Differentiates algebraic, exponential, log, and trig expressions.',
    exampleQuery: 'd/dx(x^3 * sin(2x))',
    targetTab: 'universal',
  },
  {
    id: 'gen-int',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Definite & Indefinite Integrals',
    formula: '∫_a^b f(x) dx = F(b) − F(a)',
    note: 'Symbolic antiderivatives and definite area evaluation.',
    exampleQuery: 'int(x^2, x, 0, 3)',
    targetTab: 'universal',
  },
  {
    id: 'gen-limit',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Symbolic Limits (0/0 & ∞/∞)',
    formula: 'lim_{x→a} f(x)',
    note: 'Resolves indeterminate forms symbolically.',
    exampleQuery: 'limit((x^2 - 1)/(x - 1), x, 1)',
    targetTab: 'universal',
  },
  {
    id: 'gen-trig',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Trigonometric Equation Solver',
    formula: 'sin(x) = k  ⇒  x = arcsin(k) + 2nπ',
    note: 'Finds principal and periodic general trig solutions.',
    exampleQuery: 'sin(x) = 1/2',
    targetTab: 'universal',
  },
  {
    id: 'gen-stats',
    topic: 'Algebra, Calculus, Trig & Stats',
    title: 'Mean, Variance & Standard Deviation',
    formula: 'x̄ = Σx / n,   σ = √(Σ(xᵢ − x̄)² / n)',
    note: 'Full descriptive statistics summary from raw data.',
    exampleQuery: 'mean(12, 15, 18, 22, 23)',
    targetTab: 'universal',
  },
];

const TOPIC_FILTERS: Array<'All' | MathFormulaItem['topic']> = [
  'All',
  'FWU BCAM112 Unit I',
  'FWU BCAM112 Unit II',
  'FWU BCAM112 Unit III',
  'FWU BCAM112 Unit IV',
  'FWU BCAM112 Unit V',
  'FWU BCAM112 Unit VI',
  'Algebra, Calculus, Trig & Stats',
];

interface FormulaSheetModalProps {
  open: boolean;
  onClose: () => void;
  onSelectFormula: (selection: {
    exampleQuery: string;
    targetTab: FormulaTargetTab;
  }) => void;
}

export function FormulaSheetModal({
  open,
  onClose,
  onSelectFormula,
}: FormulaSheetModalProps) {
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState<'All' | MathFormulaItem['topic']>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMULA_CATALOG.filter((item) => {
      if (topic !== 'All' && item.topic !== topic) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.formula.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [search, topic]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All Math Formulas Reference"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full sm:max-w-2xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-3 bg-[#F6F8FC] dark:bg-[#111C2E]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
              <BookOpen size={17} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
                FWU BCAM112 Formulas &amp; Quick Solvers
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                {FORMULA_CATALOG.length} formulas across Units I–VI · Tap to load &amp; solve offline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close formulas drawer"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-[#A7B4C7] hover:bg-white dark:hover:bg-[#17243A] active:scale-95 transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Unit Filter */}
        <div className="px-4 py-3 space-y-2.5 border-b border-slate-100 dark:border-[#293950]">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search formula, rule, or FWU unit (e.g. simplex, gram-schmidt, bfs, predicate)..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {TOPIC_FILTERS.map((t) => {
              const active = topic === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                      : 'bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Formula List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-500 dark:text-[#A7B4C7]">
              No matching formulas found for &ldquo;{search}&rdquo;.
            </p>
          ) : (
            filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      {item.topic}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFormula({
                        exampleQuery: item.exampleQuery,
                        targetTab: item.targetTab,
                      });
                      onClose();
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0"
                  >
                    <span>Load &amp; Solve Example</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="rounded-lg px-2.5 py-2 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] overflow-x-auto">
                  <code className="font-mono-code text-xs sm:text-sm font-semibold text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap">
                    {item.formula}
                  </code>
                </div>

                <p className="text-xs text-slate-600 dark:text-[#A7B4C7]">
                  {item.note} · Example:{' '}
                  <code className="font-mono-code text-slate-800 dark:text-[#F1F5F9]">
                    {item.exampleQuery}
                  </code>
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
