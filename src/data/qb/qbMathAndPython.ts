import type { FwuQuestionItem } from '../fwuQuestionBook';

export const BCAM112_QUESTIONS: FwuQuestionItem[] = [
  // ==================== BCAM112 UNIT 1: LOGIC & DISCRETE STRUCTURES ====================
  {
    id: 'bcam112-u1-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Define a Tautology and write the truth value condition of the implication p -> q.',
    hint: 'Tautology is always True; p -> q is False ONLY when p is True and q is False.',
    solverQuery: 'p -> p or not p',
    solverTab: 'unit1',
    answer: {
      headingOrAim: 'Tautology & Conditional Implication',
      keyPointsOrFormula: ['p -> q is equivalent to (~p OR q); False only if p=T, q=F'],
      stepByStepExplanation: [
        'A Tautology is a compound proposition that evaluates to True (T) for every possible truth assignment of its atomic variables (e.g., p OR ~p).',
        'For p -> q: T->T is T, T->F is F, F->T is T, F->F is T.',
      ],
      finalConclusion: 'p -> q is False solely when hypothesis p is True and conclusion q is False.',
    },
  },
  {
    id: 'bcam112-u1-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'If set A = {1, 2, 3, 4}, find the cardinality of its Power Set |P(A)|.',
    hint: 'Power set size = 2^n where n = |A|.',
    solverTab: 'unit1',
    answer: {
      headingOrAim: 'Power Set Cardinality',
      keyPointsOrFormula: ['|P(A)| = 2^|A|'],
      stepByStepExplanation: [
        'Given |A| = 4 elements.',
        'Every element has 2 choices (included or excluded), so |P(A)| = 2^4 = 16 subsets (including empty set {} and A itself).',
      ],
      finalConclusion: 'The Power Set P(A) contains 16 subsets.',
    },
  },
  {
    id: 'bcam112-u1-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Verify using a truth table that (p -> q) <-> (~q -> ~p) (Contrapositive Law) is a tautology.',
    hint: 'Construct columns for p, q, ~p, ~q, p->q, ~q->~p, and biconditional.',
    solverTab: 'unit1',
    answer: {
      headingOrAim: 'Truth Table Proof of Contrapositive Equivalence',
      keyPointsOrFormula: ['p -> q === ~q -> ~p'],
      stepByStepExplanation: [
        '| p | q | ~q | ~p | p->q | ~q->~p | (p->q)<->(~q->~p) |',
        '| T | T | F  | F  |  T   |   T    |        T         |',
        '| T | F | T  | F  |  F   |   F    |        T         |',
        '| F | T | F  | T  |  T   |   T    |        T         |',
        '| F | F | T  | T  |  T   |   T    |        T         |',
      ],
      finalConclusion: 'Since the final column is all True (T), (p -> q) <-> (~q -> ~p) is a tautology.',
    },
  },
  {
    id: 'bcam112-u1-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Let A = {1, 2, 3} and relation R = {(1,1), (2,2), (3,3), (1,2), (2,1)}. Test whether R is Reflexive, Symmetric, Antisymmetric, and Transitive.',
    hint: 'Check (x,x) in R, (x,y)->(y,x), and (1,2)&(2,1)->(1,1).',
    solverTab: 'unit1',
    answer: {
      headingOrAim: 'Relation Property Analysis',
      keyPointsOrFormula: ['Equivalence Relation = Reflexive + Symmetric + Transitive'],
      stepByStepExplanation: [
        '1. Reflexive: (1,1), (2,2), (3,3) are all in R -> YES.',
        '2. Symmetric: (1,2) in R and (2,1) in R -> YES.',
        '3. Antisymmetric: Both (1,2) and (2,1) are in R with 1 != 2 -> NO.',
        '4. Transitive: (1,2) & (2,1) -> (1,1) in R; (2,1) & (1,2) -> (2,2) in R -> YES.',
      ],
      finalConclusion: 'R is Reflexive, Symmetric, and Transitive, so R is an Equivalence Relation on A.',
    },
  },
  {
    id: 'bcam112-u1-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Test whether f: R -> R defined by f(x) = 3x - 5 is Injective (one-to-one), Surjective (onto), and Bijective, and find its inverse f^-1(x).',
    hint: 'Assume f(x1) = f(x2) for injective; solve y = 3x - 5 for x to prove surjective and get inverse.',
    solverQuery: '3*x - 5 = y',
    solverTab: 'universal',
    answer: {
      headingOrAim: 'Bijectivity & Inverse of Linear Function',
      keyPointsOrFormula: ['Injective: f(a)=f(b) => a=b | Surjective: for every y in R, x=(y+5)/3 exists in R'],
      stepByStepExplanation: [
        '1. Injectivity: Suppose f(x1) = f(x2) -> 3x1 - 5 = 3x2 - 5 -> 3x1 = 3x2 -> x1 = x2. Hence Injective.',
        '2. Surjectivity: Let y in R (codomain). Set y = 3x - 5 -> x = (y + 5) / 3, which is always a real number in R, and f((y+5)/3) = y. Hence Surjective.',
        '3. Bijectivity: Since f is both one-to-one and onto, f is Bijective.',
        '4. Inverse: Swapping x and y gives f^-1(x) = (x + 5) / 3.',
      ],
      finalConclusion: 'f(x) = 3x - 5 is a Bijection with inverse f^-1(x) = (x + 5)/3.',
    },
  },
  {
    id: 'bcam112-u1-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 1,
    unitTitle: 'Logic & Discrete Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Negate the quantified predicate statement: "For all x, P(x) -> Q(x)".',
    hint: 'Use ~[forall x, P(x) -> Q(x)] === exists x, P(x) AND ~Q(x).',
    solverTab: 'unit1',
    answer: {
      headingOrAim: 'Quantifier Negation',
      keyPointsOrFormula: ['~(forall x, A(x)) === exists x, ~A(x)', '~(P -> Q) === P AND ~Q'],
      stepByStepExplanation: [
        'Step 1: Push negation past forall -> exists x, ~(P(x) -> Q(x)).',
        'Step 2: Replace ~(P(x) -> Q(x)) with P(x) AND ~Q(x).',
      ],
      finalConclusion: 'Negation: exists x such that P(x) AND ~Q(x).',
    },
  },

  // ==================== BCAM112 UNIT 2: LINEAR ALGEBRA ====================
  {
    id: 'bcam112-u2-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Find the determinant of matrix A = [[4, 3], [2, 5]] and state whether A is invertible.',
    hint: 'det([[a,b],[c,d]]) = ad - bc.',
    solverQuery: 'det([[4, 3], [2, 5]])',
    solverTab: 'unit2',
    answer: {
      headingOrAim: '2x2 Determinant & Invertibility',
      keyPointsOrFormula: ['det(A) = ad - bc != 0 => Invertible (Non-singular)'],
      stepByStepExplanation: [
        'det(A) = (4)(5) - (3)(2) = 20 - 6 = 14.',
        'Since det(A) = 14 != 0, matrix A is non-singular and invertible.',
      ],
      finalConclusion: 'det(A) = 14; A is invertible.',
    },
  },
  {
    id: 'bcam112-u2-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer Science',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Define Matrix Rank and state the rank of a 2x2 Identity matrix I_2.',
    hint: 'Number of non-zero rows in Row Echelon Form.',
    solverTab: 'unit2',
    answer: {
      headingOrAim: 'Rank of a Matrix',
      keyPointsOrFormula: ['Rank(A) = number of pivots / non-zero rows in Row Echelon Form'],
      stepByStepExplanation: [
        'The rank of a matrix is the maximum number of linearly independent rows (or columns).',
        'I_2 = [[1, 0], [0, 1]] already has 2 pivot rows -> Rank(I_2) = 2.',
      ],
      finalConclusion: 'Rank(I_2) = 2.',
    },
  },
  {
    id: 'bcam112-u2-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer Science',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Find the inverse of matrix A = [[2, 1], [5, 3]] using the Adjoint method and verify A * A^-1 = I.',
    hint: 'A^-1 = (1/det(A)) * [[d, -b], [-c, a]].',
    solverQuery: 'inv([[2, 1], [5, 3]])',
    solverTab: 'unit2',
    answer: {
      headingOrAim: '2x2 Inverse via Adjoint Formula',
      keyPointsOrFormula: ['A^-1 = adj(A) / det(A)'],
      stepByStepExplanation: [
        '1. det(A) = (2)(3) - (1)(5) = 6 - 5 = 1.',
        '2. adj(A) = [[3, -1], [-5, 2]].',
        '3. A^-1 = (1/1) * [[3, -1], [-5, 2]] = [[3, -1], [-5, 2]].',
        '4. Check: [[2,1],[5,3]] * [[3,-1],[-5,2]] = [[6-5, -2+2], [15-15, -5+6]] = [[1,0],[0,1]].',
      ],
      finalConclusion: 'A^-1 = [[3, -1], [-5, 2]].',
    },
  },
  {
    id: 'bcam112-u2-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer Science',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Find the eigenvalues of the 2x2 matrix A = [[4, 1], [2, 3]].',
    hint: 'Solve characteristic equation det(A - lambda*I) = lambda^2 - trace(A)*lambda + det(A) = 0.',
    solverTab: 'unit2',
    answer: {
      headingOrAim: '2x2 Eigenvalues via Characteristic Polynomial',
      keyPointsOrFormula: ['lambda^2 - (a+d)lambda + (ad-bc) = 0'],
      stepByStepExplanation: [
        'trace(A) = 4 + 3 = 7; det(A) = 4*3 - 1*2 = 10.',
        'Characteristic equation: lambda^2 - 7*lambda + 10 = 0.',
        'Factoring: (lambda - 5)(lambda - 2) = 0.',
      ],
      finalConclusion: 'The eigenvalues are lambda_1 = 5 and lambda_2 = 2.',
    },
  },
  {
    id: 'bcam112-u2-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer Science',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Solve the linear system 2x + y - z = 8, -3x - y + 2z = -11, -2x + y + 2z = -3 using Gaussian Elimination.',
    hint: 'Reduce augmented matrix [A|b] to Row Echelon Form and back-substitute.',
    solverTab: 'unit2',
    answer: {
      headingOrAim: 'Gaussian Elimination for 3x3 Linear System',
      keyPointsOrFormula: ['Augmented Matrix [A|b] -> Upper Triangular -> Back Substitution'],
      stepByStepExplanation: [
        'Augmented matrix: [2, 1, -1 | 8], [-3, -1, 2 | -11], [-2, 1, 2 | -3].',
        'R2 <- R2 + (3/2)R1 => [0, 0.5, 0.5 | 1]; R3 <- R3 + R1 => [0, 2, 1 | 5].',
        'R3 <- R3 - 4*R2 => [0, 0, -1 | 1] => -z = 1 => z = -1.',
        'Back-substitute into R2: 0.5y + 0.5(-1) = 1 => 0.5y = 1.5 => y = 3.',
        'Back-substitute into R1: 2x + 3 - (-1) = 8 => 2x = 4 => x = 2.',
      ],
      finalConclusion: 'Unique solution: (x, y, z) = (2, 3, -1).',
    },
  },
  {
    id: 'bcam112-u2-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 2,
    unitTitle: 'Linear Algebra for Computer Science',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'If A is a 2x3 matrix and B is a 3x4 matrix, what is the dimension of the product A * B?',
    hint: '(m x n) * (n x p) = (m x p).',
    solverTab: 'unit2',
    answer: {
      headingOrAim: 'Matrix Multiplication Dimension Rule',
      keyPointsOrFormula: ['(m x n) * (n x p) yields (m x p)'],
      stepByStepExplanation: [
        'Inner dimensions match (3 == 3), so multiplication is defined.',
        'Outer dimensions give rows of A (2) by columns of B (4).',
      ],
      finalConclusion: 'The product A * B has dimension 2 x 4.',
    },
  },

  // ==================== BCAM112 UNIT 3: COMBINATORICS & RECURSION ====================
  {
    id: 'bcam112-u3-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recursion',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Evaluate C(7, 3) and state the difference between Permutation and Combination.',
    hint: 'Order matters in Permutation P(n,r); order does NOT matter in Combination C(n,r).',
    solverQuery: 'C(7, 3)',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Permutation vs Combination & C(7, 3)',
      keyPointsOrFormula: ['C(n, r) = n! / (r!(n - r)!)'],
      stepByStepExplanation: [
        'Permutation counts ordered arrangements; Combination counts unordered selections.',
        'C(7, 3) = (7 * 6 * 5) / (3 * 2 * 1) = 210 / 6 = 35.',
      ],
      finalConclusion: 'C(7, 3) = 35.',
    },
  },
  {
    id: 'bcam112-u3-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recurrence Relations',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'State the Pigeonhole Principle and give one computer science application.',
    hint: 'If n+1 pigeons occupy n holes, at least one hole holds >= 2 pigeons (e.g. hash collisions).',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Pigeonhole Principle',
      keyPointsOrFormula: ['N items in K boxes with N > K => at least one box has >= ceil(N/K) items'],
      stepByStepExplanation: [
        'If more items than containers are placed into containers, at least one container must hold more than one item.',
        'CS Application: Proves Hash Table collisions are unavoidable when key space exceeds bucket count.',
      ],
      finalConclusion: 'Pigeonhole Principle guarantees collisions whenever domain size exceeds codomain size.',
    },
  },
  {
    id: 'bcam112-u3-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recurrence Relations',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Find the coefficient of x^3 in the binomial expansion of (2x + 1)^5.',
    hint: 'General term T_{r+1} = C(5, r) * (2x)^r * 1^(5-r); set r = 3.',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Binomial Theorem Coefficient',
      keyPointsOrFormula: ['(a + b)^n = sum_{r=0..n} C(n, r) a^r b^(n-r)'],
      stepByStepExplanation: [
        'For x^3 term, take r = 3: C(5, 3) * (2x)^3 * 1^2.',
        'C(5, 3) = (5 * 4) / 2 = 10.',
        '(2x)^3 = 8x^3.',
        'Product = 10 * 8x^3 = 80x^3.',
      ],
      finalConclusion: 'The coefficient of x^3 is 80.',
    },
  },
  {
    id: 'bcam112-u3-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recurrence Relations',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'In a group of 40 BCA students, 25 like Python, 20 like Math, and 10 like both. How many like neither?',
    hint: 'Inclusion-Exclusion: |P U M| = |P| + |M| - |P n M|.',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Principle of Inclusion-Exclusion',
      keyPointsOrFormula: ['|A U B| = |A| + |B| - |A n B|'],
      stepByStepExplanation: [
        'Students liking Python or Math: |P U M| = 25 + 20 - 10 = 35.',
        'Students liking neither = Total - |P U M| = 40 - 35 = 5.',
      ],
      finalConclusion: '5 students like neither Python nor Math.',
    },
  },
  {
    id: 'bcam112-u3-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recurrence Relations',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Solve the linear homogeneous recurrence relation a_n = 5a_{n-1} - 6a_{n-2} with initial conditions a_0 = 1 and a_1 = 4.',
    hint: 'Characteristic equation r^2 - 5r + 6 = 0 gives roots 2 and 3; a_n = A*2^n + B*3^n.',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Solving Second-Order Recurrence Relation',
      keyPointsOrFormula: ['Characteristic Eq: r^2 - 5r + 6 = 0 => (r-2)(r-3) = 0'],
      stepByStepExplanation: [
        '1. Characteristic equation r^2 - 5r + 6 = 0 yields distinct roots r1 = 2, r2 = 3.',
        '2. General solution: a_n = A(2^n) + B(3^n).',
        '3. Apply a_0 = 1: A + B = 1.',
        '4. Apply a_1 = 4: 2A + 3B = 4.',
        '5. Solve system: From A = 1 - B, substitute -> 2(1 - B) + 3B = 4 => B = 2, A = -1.',
      ],
      finalConclusion: 'Closed-form solution: a_n = 2 * 3^n - 2^n.',
    },
  },
  {
    id: 'bcam112-u3-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 3,
    unitTitle: 'Combinatorics & Recurrence Relations',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Prove by Mathematical Induction base step that 1 + 2 + ... + n = n(n+1)/2 holds for n = 1, and state the inductive hypothesis.',
    hint: 'Check LHS = RHS at n=1, then assume true for n=k.',
    solverTab: 'unit3',
    answer: {
      headingOrAim: 'Mathematical Induction Setup',
      keyPointsOrFormula: ['Base Case n=1: 1 = 1(2)/2 = 1 | Inductive Hypothesis: assume sum(1..k) = k(k+1)/2'],
      stepByStepExplanation: [
        'Base Case (n=1): LHS = 1; RHS = 1(1+1)/2 = 1. Holds.',
        'Inductive Hypothesis: Assume 1 + 2 + ... + k = k(k+1)/2 holds for arbitrary k >= 1, then add (k+1) to both sides to show k+1.',
      ],
      finalConclusion: 'Both base verification and k -> k+1 step complete the induction proof.',
    },
  },

  // ==================== BCAM112 UNIT 4: GRAPH THEORY ====================
  {
    id: 'bcam112-u4-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory for Computer Applications',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'State the Handshaking Lemma in Graph Theory.',
    hint: 'Sum of degrees of all vertices equals twice the number of edges.',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Handshaking Lemma',
      keyPointsOrFormula: ['Sum of deg(v) over all v in V = 2 * |E|'],
      stepByStepExplanation: [
        'Every undirected edge contributes 1 to the degree of each of its two endpoint vertices, adding 2 total.',
        'Corollary: Every graph has an even number of odd-degree vertices.',
      ],
      finalConclusion: 'Sum of vertex degrees always equals 2|E|.',
    },
  },
  {
    id: 'bcam112-u4-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory & Trees',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'How many edges does a Tree with 12 vertices have, and how many edges does K_5 have?',
    hint: 'Tree edges = n - 1; Complete graph K_n edges = n(n-1)/2.',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Tree & Complete Graph Edge Counts',
      keyPointsOrFormula: ['Tree: |E| = |V| - 1 | Complete Graph K_n: |E| = n(n-1)/2'],
      stepByStepExplanation: [
        'For a Tree with 12 vertices: |E| = 12 - 1 = 11 edges.',
        'For Complete Graph K_5: |E| = 5(4)/2 = 10 edges.',
      ],
      finalConclusion: 'Tree has 11 edges; K_5 has 10 edges.',
    },
  },
  {
    id: 'bcam112-u4-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory & Trees',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Differentiate between Eulerian Circuit and Hamiltonian Cycle, giving the exact degree condition for an Eulerian Circuit.',
    hint: 'Eulerian traverses every EDGE once (all vertices even degree); Hamiltonian visits every VERTEX once.',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Eulerian vs Hamiltonian Graphs',
      keyPointsOrFormula: ['Eulerian Circuit exists iff graph is connected and EVERY vertex has EVEN degree'],
      stepByStepExplanation: [
        '1. Eulerian Circuit: Closed walk using every EDGE exactly once. Necessary & sufficient condition: connected + all vertices have even degree.',
        '2. Hamiltonian Cycle: Closed cycle visiting every VERTEX exactly once (NP-complete to decide in general).',
      ],
      finalConclusion: 'Eulerian focuses on covering all edges cleanly, whereas Hamiltonian visits all vertices.',
    },
  },
  {
    id: 'bcam112-u4-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory & Trees',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Represent the undirected graph with vertices {A, B, C, D} and edges {(A,B), (A,C), (B,D), (C,D)} using an Adjacency Matrix and Adjacency List.',
    hint: 'Symmetric 4x4 0/1 matrix + neighbor lists per vertex.',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Graph Representations: Adjacency Matrix & List',
      keyPointsOrFormula: ['Matrix is 4x4 symmetric | List stores neighbors only'],
      stepByStepExplanation: [
        'Adjacency Matrix (rows/cols A, B, C, D):',
        'A: [0, 1, 1, 0]',
        'B: [1, 0, 0, 1]',
        'C: [1, 0, 0, 1]',
        'D: [0, 1, 1, 0]',
        'Adjacency List: A->[B,C], B->[A,D], C->[A,D], D->[B,C].',
      ],
      finalConclusion: 'Adjacency Matrix gives O(1) edge lookup while Adjacency List saves memory on sparse graphs.',
    },
  },
  {
    id: 'bcam112-u4-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory & Trees',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Explain Kruskal\'s Minimum Spanning Tree (MST) algorithm and trace it on a weighted 4-node graph: (A-B: 1), (A-C: 4), (B-C: 2), (B-D: 5), (C-D: 3).',
    hint: 'Sort edges ascending by weight and add edges that do NOT create a cycle until |V|-1 = 3 edges are chosen.',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Kruskal\'s Minimum Spanning Tree (MST)',
      keyPointsOrFormula: ['Sort edges by weight ascending; greedily add if no cycle until n-1 edges'],
      stepByStepExplanation: [
        'Sorted Edges: (A-B: 1), (B-C: 2), (C-D: 3), (A-C: 4), (B-D: 5).',
        '1. Pick (A-B) weight 1 -> No cycle -> Add. (MST = {AB})',
        '2. Pick (B-C) weight 2 -> No cycle -> Add. (MST = {AB, BC})',
        '3. Pick (C-D) weight 3 -> No cycle -> Add. (MST = {AB, BC, CD})',
        'We now have 3 = 4 - 1 edges spanning all 4 vertices -> Stop!',
        'Total MST Cost = 1 + 2 + 3 = 6.',
      ],
      finalConclusion: 'Kruskal\'s MST connects A, B, C, D with minimum total weight 6.',
    },
  },
  {
    id: 'bcam112-u4-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 4,
    unitTitle: 'Graph Theory & Trees',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Verify Euler\'s Planar Graph Formula V - E + F = 2 on a 4-vertex cycle graph C_4.',
    hint: 'C_4 has 4 vertices, 4 edges, and 2 faces (inside + outside).',
    solverTab: 'unit4',
    answer: {
      headingOrAim: 'Euler\'s Planar Graph Formula',
      keyPointsOrFormula: ['V - E + F = 2 for connected planar graphs'],
      stepByStepExplanation: [
        'Cycle C_4 has V = 4, E = 4, and F = 2 (1 interior region + 1 unbounded exterior region).',
        'V - E + F = 4 - 4 + 2 = 2.',
      ],
      finalConclusion: 'Euler\'s formula V - E + F = 2 holds cleanly.',
    },
  },

  // ==================== BCAM112 UNIT 5: VECTOR SPACE ====================
  {
    id: 'bcam112-u5-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Compute the dot product u . v and Euclidean norm ||u|| for u = (3, 4) and v = (2, -1).',
    hint: 'u.v = u1*v1 + u2*v2; ||u|| = sqrt(u1^2 + u2^2).',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Dot Product & Euclidean Norm',
      keyPointsOrFormula: ['u . v = sum(u_i * v_i)', '||u|| = sqrt(u . u)'],
      stepByStepExplanation: [
        'Dot Product: u . v = (3)(2) + (4)(-1) = 6 - 4 = 2.',
        'Norm: ||u|| = sqrt(3^2 + 4^2) = sqrt(9 + 16) = sqrt(25) = 5.',
      ],
      finalConclusion: 'u . v = 2 and ||u|| = 5.',
    },
  },
  {
    id: 'bcam112-u5-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'When are two non-zero vectors u and v Orthogonal?',
    hint: 'Angle is 90 degrees, so cos(90) = 0 -> dot product is zero.',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Orthogonality Condition',
      keyPointsOrFormula: ['u perpendicular to v <=> u . v = 0'],
      stepByStepExplanation: [
        'Since u . v = ||u|| ||v|| cos(theta), when theta = 90 deg, cos(90) = 0.',
        'Therefore, u and v are orthogonal if and only if their inner (dot) product equals 0.',
      ],
      finalConclusion: 'Vectors are orthogonal iff u . v = 0.',
    },
  },
  {
    id: 'bcam112-u5-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Test whether the vectors v1 = (1, 2) and v2 = (2, 4) in R^2 are Linearly Independent or Dependent.',
    hint: 'Check det([[1, 2], [2, 4]]) or solve c1*v1 + c2*v2 = 0.',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Linear Independence Test in R^2',
      keyPointsOrFormula: ['c1*v1 + c2*v2 = 0 has only c1=c2=0 <=> Linearly Independent'],
      stepByStepExplanation: [
        'Notice v2 = 2 * v1 -> 2*v1 - 1*v2 = (0, 0).',
        'Equivalently, determinant det([[1, 2], [2, 4]]) = 4 - 4 = 0.',
        'Because non-zero scalars (c1 = 2, c2 = -1) produce the zero vector, the vectors are linearly dependent.',
      ],
      finalConclusion: 'v1 and v2 are Linearly Dependent.',
    },
  },
  {
    id: 'bcam112-u5-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Verify whether W = {(x, y) in R^2 : y = 2x} is a Subspace of R^2.',
    hint: 'Check 3 rules: zero vector in W, closed under vector addition, closed under scalar multiplication.',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Subspace Verification Test',
      keyPointsOrFormula: ['Subspace iff: (1) 0 in W, (2) u+v in W, (3) c*u in W'],
      stepByStepExplanation: [
        '1. Zero vector: (0, 0) satisfies 0 = 2(0) -> YES.',
        '2. Addition: Let u=(x1, 2x1) and v=(x2, 2x2). u+v = (x1+x2, 2(x1+x2)), which lies in W -> YES.',
        '3. Scalar multiplication: c*u = (c*x1, 2(c*x1)) lies in W -> YES.',
      ],
      finalConclusion: 'W is a valid 1-dimensional subspace of R^2.',
    },
  },
  {
    id: 'bcam112-u5-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Find an Orthonormal Basis from vectors v1 = (1, 1, 0) and v2 = (1, 0, 1) using the Gram-Schmidt Orthogonalization Process.',
    hint: 'u1 = v1; u2 = v2 - ((v2.u1)/(u1.u1))*u1; normalize e_i = u_i / ||u_i||.',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Gram-Schmidt Orthogonalization',
      keyPointsOrFormula: ['u2 = v2 - proj_{u1}(v2); e_i = u_i / ||u_i||'],
      stepByStepExplanation: [
        '1. Set u1 = v1 = (1, 1, 0). ||u1|| = sqrt(1+1+0) = sqrt(2).',
        '2. e1 = (1/sqrt(2), 1/sqrt(2), 0).',
        '3. Compute u2 = v2 - ((v2.u1)/(u1.u1)) * u1.',
        '   v2 . u1 = 1(1) + 0(1) + 1(0) = 1; u1 . u1 = 2.',
        '   u2 = (1, 0, 1) - (1/2)(1, 1, 0) = (1/2, -1/2, 1).',
        '4. ||u2|| = sqrt(1/4 + 1/4 + 1) = sqrt(3/2).',
        '5. e2 = u2 / sqrt(3/2) = (1/sqrt(6), -1/sqrt(6), 2/sqrt(6)).',
      ],
      finalConclusion: 'Orthonormal basis: {e1 = (1/sqrt(2), 1/sqrt(2), 0), e2 = (1/sqrt(6), -1/sqrt(6), 2/sqrt(6))}.',
    },
  },
  {
    id: 'bcam112-u5-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'State the Rank-Nullity Theorem for a linear transformation T: R^n -> R^m represented by an m x n matrix A.',
    hint: 'rank(A) + nullity(A) = number of columns n.',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Rank-Nullity Theorem',
      keyPointsOrFormula: ['dim(Col(A)) + dim(Null(A)) = n (columns)'],
      stepByStepExplanation: [
        'Every column in RREF is either a pivot column (contributing 1 to Rank) or a free variable column (contributing 1 to Nullity).',
      ],
      finalConclusion: 'Rank(A) + Nullity(A) = n.',
    },
  },
  {
    id: 'bcam112-u5-7',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 5,
    unitTitle: 'Vector & Vector Space',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Given a = (1, 0, 2), b = (2, 1, 0), and c = (0, 3, 1), compute the Scalar Triple Product a . (b x c) and evaluate the Vector Triple Product a x (b x c) using the BAC-CAB identity.',
    hint: 'a.(b x c) = det([a; b; c]) = parallelepiped volume; a x (b x c) = b(a.c) - c(a.b).',
    solverTab: 'unit5',
    answer: {
      headingOrAim: 'Scalar Triple Product & Vector Triple Product',
      keyPointsOrFormula: [
        'Scalar Triple Product: a . (b x c) = det([a; b; c])',
        'Vector Triple Product (BAC-CAB): a x (b x c) = b(a . c) - c(a . b)',
      ],
      stepByStepExplanation: [
        '1. Cross Product b x c: i(1*1 - 0*3) - j(2*1 - 0*0) + k(2*3 - 1*0) = (1, -2, 6).',
        '2. Scalar Triple Product: a . (b x c) = (1)(1) + (0)(-2) + (2)(6) = 1 + 0 + 12 = 13 (non-zero => non-coplanar, parallelepiped volume = 13).',
        '3. Dot products for BAC-CAB: a . c = 1(0) + 0(3) + 2(1) = 2; a . b = 1(2) + 0(1) + 2(0) = 2.',
        '4. Vector Triple Product: b(a . c) - c(a . b) = 2(2, 1, 0) - 2(0, 3, 1) = (4, 2, 0) - (0, 6, 2) = (4, -4, -2).',
      ],
      finalConclusion: 'Scalar Triple Product a . (b x c) = 13 and Vector Triple Product a x (b x c) = (4, -4, -2).',
    },
  },

  // ==================== BCAM112 UNIT 6: OPTIMIZATION ====================
  {
    id: 'bcam112-u6-1',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Define Slack Variables and Basic Feasible Solution (BFS) in the Simplex Method.',
    hint: 'Non-negative variable converting <= inequality to equality; BFS has non-negative basic variables.',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'Slack Variables & Basic Feasible Solution',
      keyPointsOrFormula: ['a1*x + a2*y <= b  ===>  a1*x + a2*y + s = b (where s >= 0)'],
      stepByStepExplanation: [
        'A Slack Variable (s >= 0) represents unused resource capacity and converts a "<=" inequality constraint into an exact equality for Simplex tableaus.',
        'A Basic Feasible Solution sets (n - m) non-basic variables to 0 and solves for the remaining m basic variables such that all values are >= 0.',
      ],
      finalConclusion: 'Slack variables standardize LPP constraints so the Simplex algorithm can pivot between corner-point BFS vertices.',
    },
  },
  {
    id: 'bcam112-u6-2',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Write the Gradient Descent update rule and explain the role of the learning rate (alpha).',
    hint: 'x_{k+1} = x_k - alpha * grad f(x_k).',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'Gradient Descent Update Rule',
      keyPointsOrFormula: ['x_{k+1} = x_k - alpha * ∇f(x_k)'],
      stepByStepExplanation: [
        'Gradient Descent steps iteratively in the direction opposite the gradient ∇f(x) (steepest descent) to minimize a differentiable objective function.',
        'Learning rate alpha > 0 controls step size: too small converges slowly, while too large overshoots the minimum and diverges.',
      ],
      finalConclusion: 'Proper learning rate selection ensures smooth convergence toward local/global minima.',
    },
  },
  {
    id: 'bcam112-u6-3',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Use 2 iterations of Gradient Descent starting from x0 = 6 with learning rate alpha = 0.25 to minimize f(x) = x^2 - 4x + 7.',
    hint: 'f\'(x) = 2x - 4; compute x1 and x2.',
    solverQuery: 'd/dx(x^2 - 4*x + 7)',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'Iterative Gradient Descent Minimization',
      keyPointsOrFormula: ["f'(x) = 2x - 4", 'x_{k+1} = x_k - 0.25 * (2*x_k - 4)'],
      stepByStepExplanation: [
        'Given f(x) = x^2 - 4x + 7, exact minimum is at x* = 2 where f(2) = 3.',
        'Iteration 1 (x0 = 6): f\'(6) = 2(6) - 4 = 8. x1 = 6 - 0.25(8) = 6 - 2 = 4.',
        'Iteration 2 (x1 = 4): f\'(4) = 2(4) - 4 = 4. x2 = 4 - 0.25(4) = 4 - 1 = 3.',
        'Notice x moves steadily toward optimal x* = 2 (6 -> 4 -> 3).',
      ],
      finalConclusion: 'After two Gradient Descent steps, x = 3 with f(3) = 4.',
    },
  },
  {
    id: 'bcam112-u6-4',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Solve the LPP using the Simplex Method: Maximize Z = 3x + 5y subject to x <= 4, 2y <= 12, 3x + 2y <= 18, x >= 0, y >= 0.',
    hint: 'Add slack variables s1, s2, s3; pivot entering variable y first (highest +5 objective coefficient).',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'Simplex Tableau Optimization',
      keyPointsOrFormula: ['Entering var: Most negative Cj - Zj (or highest positive objective coeff) | Leaving var: Minimum positive ratio (RHS / Pivot Col)'],
      stepByStepExplanation: [
        'Standard Form: Max Z = 3x + 5y + 0s1 + 0s2 + 0s3 s.t. x + s1 = 4; 2y + s2 = 12; 3x + 2y + s3 = 18.',
        'Initial BFS (x=0, y=0, s1=4, s2=12, s3=18, Z=0). Entering variable is y (coeff 5). Minimum ratio: min(12/2=6, 18/2=9) -> y enters, s2 leaves (y = 6).',
        'Next BFS (x=0, y=6, s1=4, s2=0, s3=6, Z=30). Entering variable is x (coeff 3). Minimum ratio: min(4/1=4, 6/3=2) -> x enters, s3 leaves (x = 2).',
        'Final Optimal Tableau: x = 2, y = 6, s1 = 2, s2 = 0, s3 = 0. All objective row indicators <= 0.',
        'Z_max = 3(2) + 5(6) = 6 + 30 = 36.',
      ],
      finalConclusion: 'Optimal solution via Simplex Method is x = 2, y = 6 with Maximum Z = 36.',
    },
  },
  {
    id: 'bcam112-u6-5',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Solve the Linear Programming Problem (LPP) by Graphical Method and verify with Simplex optimality concepts: Maximize Z = 5x + 4y subject to 2x + y <= 10, x + 2y <= 8, x >= 0, y >= 0.',
    hint: 'Find corner points of feasible region: (0,0), (5,0), (0,4), and intersection (4,2).',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'Graphical LPP Optimization',
      keyPointsOrFormula: ['Optimal solution always occurs at a Corner Point (Vertex) of the feasible polygon'],
      stepByStepExplanation: [
        '1. Line 1: 2x + y = 10 passes through (5, 0) and (0, 10).',
        '2. Line 2: x + 2y = 8 passes through (8, 0) and (0, 4).',
        '3. Intersection: Multiply Line 2 by 2 -> 2x + 4y = 16; subtract Line 1 -> 3y = 6 -> y = 2, x = 4 -> (4, 2).',
        '4. Evaluate Z = 5x + 4y at feasible vertices:',
        '   Z(0, 0) = 0',
        '   Z(5, 0) = 25',
        '   Z(0, 4) = 16',
        '   Z(4, 2) = 5(4) + 4(2) = 20 + 8 = 28 (Maximum).',
        '5. Simplex Check: At (4, 2), both slack variables s1 = 10 - 2(4) - 2 = 0 and s2 = 8 - 4 - 2(2) = 0, confirming both constraints bind tightly at the optimum.',
      ],
      finalConclusion: 'Maximum Z = 28 occurs at (x, y) = (4, 2).',
    },
  },
  {
    id: 'bcam112-u6-6',
    subjectCode: 'BCAM112',
    subjectName: 'Basic Mathematics I',
    unit: 6,
    unitTitle: 'Optimization',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What is a Feasible Region and an Objective Function in Linear Programming?',
    hint: 'Set of points satisfying all constraints vs linear function to maximize/minimize.',
    solverTab: 'unit6',
    answer: {
      headingOrAim: 'LPP Terminology',
      keyPointsOrFormula: ['Objective Function: Z = c1*x + c2*y | Feasible Region: Intersection of all constraints'],
      stepByStepExplanation: [
        'The Objective Function expresses the linear goal to maximize (profit) or minimize (cost).',
        'The Feasible Region is the convex polygon of all (x, y) pairs satisfying every constraint and non-negativity condition (x, y >= 0).',
      ],
      finalConclusion: 'LPP finds the extreme point of the Objective Function over the Feasible Region.',
    },
  },
];

export const BCAC114_QUESTIONS: FwuQuestionItem[] = [
  // ==================== BCAC114 UNIT 1: PYTHON BASICS ====================
  {
    id: 'bcac114-u1-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What is Dynamic Typing in Python? Show with a 3-line code snippet.',
    hint: 'Variable types are bound to values at runtime, not declared statically.',
    pythonCode: `x = 10
print(type(x))
x = "BCA"
print(type(x))`,
    answer: {
      headingOrAim: 'Dynamic Typing in Python',
      keyPointsOrFormula: ['Variables hold references; type belongs to the runtime object'],
      stepByStepExplanation: [
        'x = 10  # binds x to an int',
        'x = "BCA"  # rebinds x to a str cleanly without error',
      ],
      finalConclusion: 'Python determines and checks variable types automatically at runtime.',
    },
  },
  {
    id: 'bcac114-u1-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Distinguish between / (True Division) and // (Floor Division) in Python 3.',
    hint: '7 / 2 = 3.5 (float), whereas 7 // 2 = 3 (floor integer).',
    pythonCode: `print("7 / 2 =", 7 / 2)
print("7 // 2 =", 7 // 2)`,
    answer: {
      headingOrAim: 'True Division (/) vs Floor Division (//)',
      keyPointsOrFormula: ['/ returns float | // returns quotient rounded down to floor'],
      stepByStepExplanation: [
        '7 / 2 evaluates to 3.5.',
        '7 // 2 discards the fractional part and evaluates to 3.',
      ],
      finalConclusion: 'Use // whenever integer division is required (e.g., midpoint index or digit stripping).',
    },
  },
  {
    id: 'bcac114-u1-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program to convert Celsius to Fahrenheit and swap two numbers without a temporary variable.',
    hint: 'F = (C * 9 / 5) + 32; swap via a, b = b, a.',
    pythonCode: `c = 25
f = (c * 9 / 5) + 32
print(f"{c} C = {f:.1f} F")

a, b = 14, 29
a, b = b, a
print(f"Swapped: a = {a}, b = {b}")`,
    answer: {
      headingOrAim: 'Temperature Conversion & Tuple Swap',
      keyPointsOrFormula: ['F = (C * 9/5) + 32 | a, b = b, a'],
      stepByStepExplanation: [
        'c = 25 -> f = (25 * 9 / 5) + 32 -> 77.0.',
        'a, b = b, a packs right-hand values into a temporary tuple and unpacks in reverse.',
        'Output: 25 C = 77.0 F and Swapped: a = 29, b = 14.',
      ],
      finalConclusion: 'Python supports concise arithmetic expressions and single-line tuple swapping.',
    },
  },
  {
    id: 'bcac114-u1-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Explain Explicit Type Conversion (Type Casting) with int(), float(), str(), and bool() examples.',
    hint: 'input() returns str, so numeric arithmetic requires int() or float().',
    pythonCode: `raw = "45"
num = int(raw)
price = float("12.5")
print(num + 5, price * 2, str(num) + " pts", bool(0))`,
    answer: {
      headingOrAim: 'Explicit Type Casting in Python',
      keyPointsOrFormula: ['int("45")->45 | float("12.5")->12.5 | str(45)->"45" | bool(0)->False'],
      stepByStepExplanation: [
        'Python raises TypeError if you add a string and int directly.',
        'int() and float() parse numeric strings; str() converts values to text for concatenation; bool() tests truthiness.',
      ],
      finalConclusion: 'Explicit type conversion prevents runtime TypeError mismatches.',
    },
  },
  {
    id: 'bcac114-u1-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Explain Python Operator Precedence and all major operator categories (Arithmetic, Relational, Logical, Bitwise, Assignment) with a runnable demo.',
    hint: 'PEMDAS: () -> ** -> *, /, //, % -> +, - -> shifts/bitwise -> comparisons -> not -> and -> or.',
    pythonCode: `a, b = 6, 3
print("Arithmetic:", a + b * 2, (a + b) ** 2)
print("Bitwise:", a & b, a | b, a ^ b)
print("Logical:", (a > 4) and (b < 5))`,
    answer: {
      headingOrAim: 'Python Operators & Precedence Hierarchy',
      keyPointsOrFormula: ['Highest: () > ** > * / // % > + - > & ^ | > == != < > > not > and > or'],
      stepByStepExplanation: [
        '1. Arithmetic: +, -, *, /, //, %, ** (exponent highest).',
        '2. Relational: ==, !=, <, >, <=, >= returning bool.',
        '3. Logical: and, or, not with short-circuit evaluation.',
        '4. Bitwise: &, |, ^, <<, >> operating at binary bit level.',
        '5. Assignment: =, +=, -=, *=, //=.',
      ],
      finalConclusion: 'Using parentheses clarifies precedence and prevents subtle arithmetic bugs.',
    },
  },
  {
    id: 'bcac114-u1-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 1,
    unitTitle: 'Python Basics & Environment Setup',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Write two rules for naming valid Python Identifiers and name two reserved keywords.',
    hint: 'Start with letter or _, no spaces/digits first; keywords like def, if, class.',
    answer: {
      headingOrAim: 'Python Identifier Rules & Keywords',
      keyPointsOrFormula: ['Valid: [A-Za-z_][A-Za-z0-9_]* | Case-sensitive | Cannot match keywords'],
      stepByStepExplanation: [
        '1. Identifiers must begin with a letter (a-z, A-Z) or underscore (_), never a digit.',
        '2. Cannot contain spaces or special symbols like @, -, $.',
        'Reserved Keywords example: def, class, if, return, True.',
      ],
      finalConclusion: 'Clean snake_case identifiers improve Python readability.',
    },
  },

  // ==================== BCAC114 UNIT 2: CONTROL FLOW & LOOPS ====================
  {
    id: 'bcac114-u2-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Differentiate between break, continue, and pass statements inside Python loops.',
    hint: 'break exits loop; continue skips current cycle; pass does nothing.',
    pythonCode: `for i in range(1, 6):
    if i == 2:
        continue
    if i == 4:
        break
    print(i)`,
    answer: {
      headingOrAim: 'break vs continue vs pass',
      keyPointsOrFormula: ['break: exit loop | continue: next iteration | pass: null placeholder'],
      stepByStepExplanation: [
        'break terminates the innermost loop immediately.',
        'continue skips remaining statements in the current iteration and jumps to the next item.',
        'pass is a do-nothing placeholder keeping empty blocks syntactically valid.',
      ],
      finalConclusion: 'break and continue alter loop flow, whereas pass preserves empty block syntax.',
    },
  },
  {
    id: 'bcac114-u2-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What is the output of range(10, 2, -2) when converted to a list?',
    hint: 'Starts at 10, stops BEFORE 2, stepping by -2.',
    pythonCode: `print(list(range(10, 2, -2)))`,
    answer: {
      headingOrAim: 'range(start, stop, step) Evaluation',
      keyPointsOrFormula: ['stop value (2) is exclusive'],
      stepByStepExplanation: [
        'Start = 10 -> 8 -> 6 -> 4; next would be 2 which equals stop, so loop stops.',
      ],
      finalConclusion: 'Output is [10, 8, 6, 4].',
    },
  },
  {
    id: 'bcac114-u2-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program to check if a given number (num = 17) is Prime.',
    hint: 'Loop i from 2 to num-1; if num % i == 0 mark False and break.',
    pythonCode: `num = 17
is_prime = num > 1
for i in range(2, num):
    if num % i == 0:
        is_prime = False
        break
print(f"{num} is prime: {is_prime}")`,
    answer: {
      headingOrAim: 'Prime Number Checker',
      keyPointsOrFormula: ['Prime iff num > 1 and no divisor exists in 2..num-1'],
      stepByStepExplanation: [
        '1. Initialize is_prime = True (for num > 1).',
        '2. Iterate divisors 2..16; none divides 17 evenly.',
        '3. Print True.',
      ],
      finalConclusion: 'break exits immediately on the first factor found, improving efficiency.',
    },
  },
  {
    id: 'bcac114-u2-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program using a while loop to reverse an integer (12321) and check if it is a Palindrome.',
    hint: 'Extract digit = temp % 10, rev = rev * 10 + digit, temp //= 10.',
    pythonCode: `n = 12321
temp, rev = n, 0
while temp > 0:
    rev = rev * 10 + (temp % 10)
    temp //= 10
print("Reversed:", rev, "| Palindrome:", rev == n)`,
    answer: {
      headingOrAim: 'Integer Reversal & Palindrome Check',
      keyPointsOrFormula: ['rev = rev * 10 + (temp % 10); temp //= 10'],
      stepByStepExplanation: [
        'Each iteration extracts the last digit via % 10 and appends it to rev.',
        'Comparing rev == n confirms 12321 is a palindrome.',
      ],
      finalConclusion: 'Using //= 10 and % 10 reverses any positive integer without string conversion.',
    },
  },
  {
    id: 'bcac114-u2-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Write Python programs for (a) Generating the first 8 Fibonacci terms and (b) Printing a 4-row centered star pyramid pattern.',
    hint: 'Use a, b = b, a + b for Fibonacci and string repetition "*" * i for pattern.',
    pythonCode: `a, b = 0, 1
fib = []
for _ in range(8):
    fib.append(str(a))
    a, b = b, a + b
print("Fibonacci:", " ".join(fib))

rows = 4
for i in range(1, rows + 1):
    print(" " * (rows - i) + "* " * i)`,
    answer: {
      headingOrAim: 'Iterative Fibonacci & Nested Star Pattern',
      keyPointsOrFormula: ['a, b = b, a + b', 'Spaces = rows - i; Stars = "* " * i'],
      stepByStepExplanation: [
        'Part (a): Starts with 0, 1 and advances a, b = b, a + b 8 times -> 0 1 1 2 3 5 8 13.',
        'Part (b): Prints rows 1..4 with decreasing leading spaces and increasing star counts.',
      ],
      finalConclusion: 'Loops plus string multiplication cleanly express both numeric sequences and visual patterns.',
    },
  },
  {
    id: 'bcac114-u2-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 2,
    unitTitle: 'Control Flow & Loops',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'How is code block grouping defined in Python compared to C/Java?',
    hint: 'Consistent whitespace indentation instead of curly braces { }.',
    answer: {
      headingOrAim: 'Indentation in Python',
      keyPointsOrFormula: ['PEP 8 standard: 4 spaces per indentation level after a colon :'],
      stepByStepExplanation: [
        'Instead of curly braces { }, Python enforces indentation to mark if, loop, and function blocks.',
        'Mixing inconsistent spaces triggers IndentationError.',
      ],
      finalConclusion: 'Mandatory indentation ensures clean, uniformly readable code.',
    },
  },

  // ==================== BCAC114 UNIT 3: FUNCTIONS & MODULARITY ====================
  {
    id: 'bcac114-u3-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What is a Lambda function in Python? Write a lambda that squares a number.',
    hint: 'Single-expression anonymous function: lambda x: x ** 2.',
    pythonCode: `sq = lambda x: x ** 2
print("Square of 6:", sq(6))`,
    answer: {
      headingOrAim: 'Lambda (Anonymous) Function',
      keyPointsOrFormula: ['Syntax: lambda arguments: expression'],
      stepByStepExplanation: [
        'A lambda creates a small unnamed single-expression function without def.',
        'Commonly passed into map(), filter(), and sorted().',
      ],
      finalConclusion: 'lambda x: x ** 2 returns 36 when called with 6.',
    },
  },
  {
    id: 'bcac114-u3-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Distinguish between *args and **kwargs in Python function definitions.',
    hint: '*args collects extra positional arguments as tuple; **kwargs collects keyword args as dict.',
    pythonCode: `def demo(*args, **kwargs):
    print("args:", args, "| kwargs:", kwargs)
demo(10, 20, course="BCAC114")`,
    answer: {
      headingOrAim: '*args vs **kwargs',
      keyPointsOrFormula: ['*args -> tuple of positional args | **kwargs -> dict of keyword args'],
      stepByStepExplanation: [
        '*args allows passing any number of unnamed arguments (10, 20).',
        '**kwargs captures any number of key=value arguments (course="BCAC114").',
      ],
      finalConclusion: '*args and **kwargs enable flexible variadic function signatures.',
    },
  },
  {
    id: 'bcac114-u3-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a recursive Python function factorial(n) and trace factorial(4).',
    hint: 'Base case n <= 1 returns 1; recursive step n * factorial(n - 1).',
    pythonCode: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print("4! =", factorial(4))`,
    answer: {
      headingOrAim: 'Recursive Factorial Function',
      keyPointsOrFormula: ['n! = n * (n-1)!, with 0! = 1! = 1'],
      stepByStepExplanation: [
        'Call trace: factorial(4) -> 4 * factorial(3) -> 4 * 3 * factorial(2) -> 4 * 3 * 2 * factorial(1) -> 4 * 3 * 2 * 1 = 24.',
      ],
      finalConclusion: 'Recursion requires both a terminating base case and a shrinking recursive call.',
    },
  },
  {
    id: 'bcac114-u3-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Explain Default Arguments, Keyword Arguments, and Local vs Global Scope with a working Python example.',
    hint: 'Use global keyword only when modifying a global variable inside a function.',
    pythonCode: `college = "FWU"
def badge(name, sem=1):
    return f"{name} - Sem {sem} ({college})"
print(badge("Asha"))
print(badge(sem=2, name="Bikash"))`,
    answer: {
      headingOrAim: 'Function Arguments & Scope Rules',
      keyPointsOrFormula: ['LEGB Scope: Local -> Enclosing -> Global -> Built-in'],
      stepByStepExplanation: [
        'Default arguments (sem=1) apply when caller omits them.',
        'Keyword arguments (sem=2, name="Bikash") match by parameter name regardless of order.',
        'Variables assigned inside a function are local unless declared global.',
      ],
      finalConclusion: 'Default and keyword arguments make Python APIs concise and self-documenting.',
    },
  },
  {
    id: 'bcac114-u3-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Write a modular Python script demonstrating recursive Euclidean GCD, LCM, and higher-order map()/filter() with lambda expressions.',
    hint: 'gcd(a, b) = gcd(b, a % b); lcm = (a*b)//gcd.',
    pythonCode: `def gcd(a, b):
    return a if b == 0 else gcd(b, a % b)

def lcm(a, b):
    return (a * b) // gcd(a, b)

nums = [2, 3, 4, 5]
evens_sq = list(map(lambda x: x ** 2, filter(lambda x: x % 2 == 0, nums)))
print("GCD(48, 18):", gcd(48, 18), "| LCM:", lcm(48, 18))
print("Even Squares:", evens_sq)`,
    answer: {
      headingOrAim: 'Modular Recursion & Functional Utilities',
      keyPointsOrFormula: ['gcd(a, b) = gcd(b, a % b)', 'map(fn, filter(pred, seq))'],
      stepByStepExplanation: [
        '1. gcd(48, 18) -> gcd(18, 12) -> gcd(12, 6) -> gcd(6, 0) = 6.',
        '2. lcm(48, 18) = (48 * 18) // 6 = 144.',
        '3. filter keeps even numbers [2, 4]; map squares them -> [4, 16].',
      ],
      finalConclusion: 'Combining clean helper functions with map/filter promotes modular, bug-free Python programs.',
    },
  },
  {
    id: 'bcac114-u3-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 3,
    unitTitle: 'Functions & Modular Programming',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What is the purpose of return vs print inside a Python function?',
    hint: 'return passes a value back to caller; print only displays text to console and returns None.',
    answer: {
      headingOrAim: 'return vs print in Functions',
      keyPointsOrFormula: ['return sends data back for further computation | print sends text to stdout'],
      stepByStepExplanation: [
        'A function that only calls print() returns None implicitly, so its result cannot be stored or added.',
        'Using return sends the computed object back to the caller expression.',
      ],
      finalConclusion: 'Always return values from calculation functions instead of only printing them.',
    },
  },

  // ==================== BCAC114 UNIT 4: DATA STRUCTURES ====================
  {
    id: 'bcac114-u4-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Differentiate between a List and a Tuple in Python.',
    hint: 'Mutable [ ] vs Immutable ( ).',
    pythonCode: `lst = [1, 2, 3]
lst[0] = 99
tup = (1, 2, 3)
print("List:", lst, "| Tuple:", tup)`,
    answer: {
      headingOrAim: 'List vs Tuple',
      keyPointsOrFormula: ['List: Mutable, slower, [...] | Tuple: Immutable, hashable, (...)'],
      stepByStepExplanation: [
        'Lists allow .append(), .pop(), and item reassignment.',
        'Tuples cannot be modified after creation, making them safer for fixed coordinates or dict keys.',
      ],
      finalConclusion: 'Use lists for dynamic collections and tuples for fixed immutable records.',
    },
  },
  {
    id: 'bcac114-u4-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Write a one-line List Comprehension to get squares of odd numbers from 1 to 9.',
    hint: '[n**2 for n in range(1, 10) if n % 2 != 0].',
    pythonCode: `odd_sq = [n ** 2 for n in range(1, 10) if n % 2 != 0]
print(odd_sq)`,
    answer: {
      headingOrAim: 'Filtered List Comprehension',
      keyPointsOrFormula: ['[expr for var in iterable if condition]'],
      stepByStepExplanation: [
        'Iterates 1..9, retains odd numbers (1, 3, 5, 7, 9), and squares each.',
      ],
      finalConclusion: 'Output: [1, 9, 25, 49, 81].',
    },
  },
  {
    id: 'bcac114-u4-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program to add two 2x2 matrices using nested lists.',
    hint: 'Loop i over rows and j over columns: row.append(A[i][j] + B[i][j]).',
    pythonCode: `A = [[1, 2], [3, 4]]
B = [[5, 6], [7, 8]]
C = [[A[i][j] + B[i][j] for j in range(2)] for i in range(2)]
for r in C:
    print(r)`,
    answer: {
      headingOrAim: '2x2 Matrix Addition Using Nested Lists',
      keyPointsOrFormula: ['C[i][j] = A[i][j] + B[i][j]'],
      stepByStepExplanation: [
        'Nested comprehension iterates row i in [0,1] and column j in [0,1].',
        'Row 0 becomes [6, 8]; Row 1 becomes [10, 12].',
      ],
      finalConclusion: 'Produces [[6, 8], [10, 12]] cleanly.',
    },
  },
  {
    id: 'bcac114-u4-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program to count word frequencies in a string using a dictionary and .get().',
    hint: 'freq[w] = freq.get(w, 0) + 1.',
    pythonCode: `text = "bca python lab makes python easy"
freq = {}
for w in text.split():
    freq[w] = freq.get(w, 0) + 1
print(freq)`,
    answer: {
      headingOrAim: 'Dictionary Word Frequency Counter',
      keyPointsOrFormula: ['freq.get(w, 0) avoids KeyError on first sight of word'],
      stepByStepExplanation: [
        'text.split() tokenizes the sentence into words.',
        'For each word, .get(w, 0) returns existing count or 0, then increments by 1.',
      ],
      finalConclusion: 'Outputs {\'bca\': 1, \'python\': 2, \'lab\': 1, \'makes\': 1, \'easy\': 1}.',
    },
  },
  {
    id: 'bcac114-u4-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Compare List, Tuple, Set, and Dictionary across ordering, mutability, duplicates, and syntax, and show Set Union/Intersection & Dict comprehension.',
    hint: 'Include comparison summary plus runnable Set and Dictionary examples.',
    pythonCode: `a = {1, 2, 3}
b = {2, 3, 4}
print("Union:", sorted(a | b), "| Intersection:", sorted(a & b))
words = ["math", "python", "bca"]
lengths = {w: len(w) for w in words}
print("Lengths:", lengths)`,
    answer: {
      headingOrAim: 'Comparison of Python Core Data Structures',
      keyPointsOrFormula: [
        'List []: Ordered, Mutable, Allows duplicates',
        'Tuple (): Ordered, Immutable, Allows duplicates',
        'Set {}: Unordered, Mutable, Unique elements only',
        'Dict {k:v}: Ordered (3.7+), Mutable, Unique keys',
      ],
      stepByStepExplanation: [
        'Sets remove duplicates automatically and support mathematical | (union), & (intersection), and - (difference).',
        'Dictionaries store O(1) key-value mappings and support concise {k: v for ...} comprehensions.',
      ],
      finalConclusion: 'Selecting the right built-in container simplifies algorithms and speeds up lookups.',
    },
  },
  {
    id: 'bcac114-u4-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 4,
    unitTitle: 'Data Structures',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'What does string slicing word[::-1] do? Give an example.',
    hint: 'Step -1 traverses string backward from end to start.',
    pythonCode: `word = "madam"
print(word[::-1], word == word[::-1])`,
    answer: {
      headingOrAim: 'Reverse Slicing [::-1]',
      keyPointsOrFormula: ['seq[start:stop:step] with step = -1 reverses any sequence'],
      stepByStepExplanation: [
        'Omitting start and stop while passing step -1 walks backward across the whole string.',
        '"madam"[::-1] produces "madam", making palindrome checks a one-liner.',
      ],
      finalConclusion: 'word[::-1] cleanly reverses strings and lists.',
    },
  },

  // ==================== BCAC114 UNIT 5: EXCEPTIONS & FILE OPERATIONS ====================
  {
    id: 'bcac114-u5-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Why is the "with open(...)" syntax preferred over manually calling open() and close()?',
    hint: 'Context manager guarantees automatic file closing even if an exception occurs.',
    answer: {
      headingOrAim: 'Context Manager (with Statement) Benefit',
      keyPointsOrFormula: ['with open(path, mode) as f: auto-closes f on block exit'],
      stepByStepExplanation: [
        'If an exception occurs before f.close() is reached, the file descriptor could leak or leave writes buffered.',
        'The with statement acts as a context manager that closes the file safely no matter how the block exits.',
      ],
      finalConclusion: 'Always wrap file I/O in a with statement to avoid resource leaks.',
    },
  },
  {
    id: 'bcac114-u5-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Differentiate between File modes "w" and "a" in Python open().',
    hint: '"w" overwrites/truncates existing file; "a" appends to the end.',
    answer: {
      headingOrAim: 'Write ("w") vs Append ("a") File Modes',
      keyPointsOrFormula: ['"w": Creates or truncates file | "a": Preserves content & writes at end'],
      stepByStepExplanation: [
        'Opening an existing file in "w" mode erases prior contents immediately.',
        'Opening in "a" mode keeps existing records intact and adds new lines at the end.',
      ],
      finalConclusion: 'Use "a" for log files and "w" when generating fresh output files.',
    },
  },
  {
    id: 'bcac114-u5-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program demonstrating try, except ZeroDivisionError, and finally.',
    hint: 'finally always runs regardless of whether division succeeded or raised an exception.',
    pythonCode: `def safe_div(a, b):
    try:
        print(f"{a}/{b} =", a / b)
    except ZeroDivisionError:
        print("Error: Cannot divide by zero!")
    finally:
        print("Check finished.")

safe_div(10, 2)
safe_div(10, 0)`,
    answer: {
      headingOrAim: 'try / except / finally Exception Flow',
      keyPointsOrFormula: ['try (risky) -> except (error handler) -> finally (guaranteed cleanup)'],
      stepByStepExplanation: [
        'Call 1 (10, 2): prints 5, skips except, runs finally.',
        'Call 2 (10, 0): catches ZeroDivisionError, prints friendly warning, still runs finally.',
      ],
      finalConclusion: 'try-except-finally keeps programs resilient and guarantees resource cleanup.',
    },
  },
  {
    id: 'bcac114-u5-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Python program that writes text to "notes.txt" and reads it back to count total lines and words.',
    hint: 'Use with open("notes.txt", "w"), then reopen in "r" and call .splitlines() & .split().',
    pythonCode: `with open("notes.txt", "w") as f:
    f.write("Python is clean\\nFWU BCA Sem One\\n")

with open("notes.txt", "r") as f:
    text = f.read()

print("Lines:", len(text.strip().splitlines()))
print("Words:", len(text.split()))`,
    answer: {
      headingOrAim: 'File Write & Line/Word Count',
      keyPointsOrFormula: ['text.splitlines() counts lines | text.split() counts whitespace-separated words'],
      stepByStepExplanation: [
        '1. Write two lines into notes.txt via with open(..., "w").',
        '2. Reopen in "r" mode and read full string.',
        '3. Count 2 lines and 7 words.',
      ],
      finalConclusion: 'Outputs Lines: 2 and Words: 7.',
    },
  },
  {
    id: 'bcac114-u5-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Define a Custom Exception InvalidMarksError, raise it when marks < 0 or > 100, and also demonstrate reading CSV student records with csv.DictReader.',
    hint: 'class InvalidMarksError(Exception): pass + raise InvalidMarksError(...) + csv.DictReader.',
    pythonCode: `import csv

class InvalidMarksError(Exception):
    pass

def check_marks(m):
    if m < 0 or m > 100:
        raise InvalidMarksError(f"Invalid: {m}")
    return f"Valid: {m}"

for s in [90, 120]:
    try:
        print(check_marks(s))
    except InvalidMarksError as e:
        print("Caught:", e)

with open("students.csv", "r") as f:
    for row in csv.DictReader(f):
        if int(row["Marks"]) >= 85:
            print(row["Name"], row["Marks"])`,
    answer: {
      headingOrAim: 'Custom Exceptions & CSV File Processing',
      keyPointsOrFormula: ['class CustomErr(Exception): pass', 'csv.DictReader maps header columns to keys'],
      stepByStepExplanation: [
        '1. Custom Exception subclasses Exception and is triggered using raise.',
        '2. 90 passes; 120 raises InvalidMarksError caught cleanly by except.',
        '3. csv.DictReader reads students.csv row-by-row as dictionaries.',
      ],
      finalConclusion: 'Custom exceptions enforce business rules while csv/json modules simplify structured file I/O.',
    },
  },
  {
    id: 'bcac114-u5-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 5,
    unitTitle: 'Exception Handling & File Operations',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Differentiate between json.dumps() and json.loads() in Python.',
    hint: 'dumps serializes dict -> JSON string; loads parses JSON string -> dict.',
    pythonCode: `import json
s = json.dumps({"code": "BCAC114"})
d = json.loads(s)
print(s, "->", d["code"])`,
    answer: {
      headingOrAim: 'json.dumps() vs json.loads()',
      keyPointsOrFormula: ['dumps = Dump String (Encode) | loads = Load String (Decode)'],
      stepByStepExplanation: [
        'json.dumps(obj) converts a Python dictionary/list into a JSON-formatted string.',
        'json.loads(text) parses a JSON string back into Python objects.',
      ],
      finalConclusion: 'dumps encodes to JSON text; loads decodes JSON text back to Python.',
    },
  },

  // ==================== BCAC114 UNIT 6: PYTHON LIBRARIES ====================
  {
    id: 'bcac114-u6-1',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Why are NumPy arrays faster and more memory-efficient than standard Python lists for numerical work?',
    hint: 'Homogeneous contiguous memory + vectorized C loops instead of boxed Python objects.',
    answer: {
      headingOrAim: 'NumPy ndarray Advantage',
      keyPointsOrFormula: ['Contiguous typed memory + Vectorized operations (no Python loop overhead)'],
      stepByStepExplanation: [
        'Python lists store pointers to boxed PyObjects scattered in memory.',
        'NumPy ndarrays pack uniform data types into contiguous RAM blocks and run compiled vectorized math.',
      ],
      finalConclusion: 'NumPy enables vectorized broadcasting (arr + 5) at near-C speed.',
    },
  },
  {
    id: 'bcac114-u6-2',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'Differentiate between a Pandas Series and a Pandas DataFrame.',
    hint: '1D labeled array vs 2D labeled table of columns.',
    answer: {
      headingOrAim: 'Pandas Series vs DataFrame',
      keyPointsOrFormula: ['Series: 1D labeled column | DataFrame: 2D tabular grid of Series columns'],
      stepByStepExplanation: [
        'A Series holds a single column of values paired with an index.',
        'A DataFrame holds multiple named columns (like an Excel sheet or SQL table).',
      ],
      finalConclusion: 'Each column of a Pandas DataFrame is a Pandas Series.',
    },
  },
  {
    id: 'bcac114-u6-3',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a NumPy program to create two 2x2 matrices and compute their shape, transpose, and matrix dot product.',
    hint: 'Use np.array, .shape, np.transpose(A), and np.dot(A, B).',
    pythonCode: `import numpy as np
A = np.array([[1, 2], [3, 4]])
B = np.array([[2, 0], [1, 3]])
print("Shape:", A.shape)
print("Transpose:", np.transpose(A))
print("Dot:", np.dot(A, B))`,
    answer: {
      headingOrAim: 'NumPy 2D Matrix Operations',
      keyPointsOrFormula: ['np.dot(A, B) computes matrix multiplication (unlike elementwise A * B)'],
      stepByStepExplanation: [
        'A.shape -> (2, 2).',
        'np.transpose(A) -> [[1, 3], [2, 4]].',
        'np.dot(A, B) -> [[4, 6], [10, 12]].',
      ],
      finalConclusion: 'NumPy performs linear algebra operations concisely.',
    },
  },
  {
    id: 'bcac114-u6-4',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    marks: 5,
    questionText: 'Write a Pandas program to filter students scoring >= 80 from a DataFrame and compute mean Marks per Dept using groupby().',
    hint: 'df[df["Marks"] >= 80] and df.groupby("Dept")["Marks"].mean().',
    pythonCode: `import pandas as pd
df = pd.DataFrame({
    "Name": ["Asha", "Bikash", "Nita", "Rohan"],
    "Dept": ["BCA", "CSIT", "BCA", "CSIT"],
    "Marks": [86, 74, 92, 84]
})
print(df[df["Marks"] >= 80])
print(df.groupby("Dept")["Marks"].mean())`,
    answer: {
      headingOrAim: 'Pandas DataFrame Filtering & GroupBy',
      keyPointsOrFormula: ['Boolean Filter: df[df["Col"] >= val] | Aggregation: df.groupby("Col")["Target"].mean()'],
      stepByStepExplanation: [
        'Boolean indexing keeps Asha (86), Nita (92), and Rohan (84).',
        'groupby("Dept")["Marks"].mean() outputs BCA: 89.0 and CSIT: 79.0.',
      ],
      finalConclusion: 'Pandas makes tabular filtering and split-apply-combine aggregation effortless.',
    },
  },
  {
    id: 'bcac114-u6-5',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    marks: 10,
    questionText: 'Explain data visualization with Matplotlib (plt.plot, plt.bar, plt.scatter) and write a script plotting BCA Semester 1 subject marks with labels and title.',
    hint: 'Import matplotlib.pyplot as plt; use plt.bar(), plt.title(), plt.xlabel(), plt.ylabel(), plt.show().',
    pythonCode: `import matplotlib.pyplot as plt
subjects = ["BCAN111", "BCAM112", "BCAC113", "BCAC114"]
marks = [84, 82, 79, 91]
plt.bar(subjects, marks)
plt.title("BCA Sem 1 Marks")
plt.xlabel("Subject")
plt.ylabel("Marks")
plt.show()`,
    answer: {
      headingOrAim: 'Matplotlib Data Visualization Pipeline',
      keyPointsOrFormula: ['Line: plt.plot() | Bar: plt.bar() | Scatter: plt.scatter() | Display: plt.show()'],
      stepByStepExplanation: [
        '1. plt.plot(x, y): Best for continuous trends over time.',
        '2. plt.bar(cats, vals): Best for comparing discrete categories like subjects.',
        '3. plt.scatter(x, y): Best for showing correlation between two numeric variables.',
        'Always label axes (xlabel, ylabel) and give a clear title before calling plt.show().',
      ],
      finalConclusion: 'Matplotlib turns raw arrays/DataFrames into clear visual charts.',
    },
  },
  {
    id: 'bcac114-u6-6',
    subjectCode: 'BCAC114',
    subjectName: 'Python Programming',
    unit: 6,
    unitTitle: 'Python Libraries',
    group: 'Group A — Very Short Questions (2 Marks)',
    marks: 2,
    questionText: 'How does NumPy Boolean Masking work? Show with np.arange(10, 60, 10).',
    hint: 'arr[arr > 30] keeps elements where condition is True.',
    pythonCode: `import numpy as np
arr = np.arange(10, 60, 10)
print(arr[arr > 30])`,
    answer: {
      headingOrAim: 'NumPy Boolean Masking',
      keyPointsOrFormula: ['arr > 30 creates boolean array -> arr[mask] extracts matching values'],
      stepByStepExplanation: [
        'arr = [10, 20, 30, 40, 50].',
        'arr > 30 produces [False, False, False, True, True].',
        'Indexing with that mask returns [40, 50].',
      ],
      finalConclusion: 'Boolean masking filters NumPy arrays without explicit Python loops.',
    },
  },
];
