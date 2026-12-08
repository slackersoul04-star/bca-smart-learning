export type BcamUnitId =
  | 'unit1'
  | 'unit2'
  | 'unit3'
  | 'unit4'
  | 'unit5'
  | 'unit6'
  | 'general';

export interface Bcam112ConceptExplainer {
  id: string;
  unitId: BcamUnitId;
  unitLabel: string;
  subtopicLabel: string;
  title: string;
  definition: string;
  whyItWorks: string;
  howToRecognize: string;
  commonMistakes: string[];
}

export interface BcamExamQuestionItem {
  id: string;
  unitId: Exclude<BcamUnitId, 'general'>;
  unitShort: string;
  subtopic: string;
  title: string;
  questionText: string;
}

export const BCAM112_CONCEPT_EXPLAINERS: Record<string, Bcam112ConceptExplainer> = {
  propositional_logic: {
    id: 'propositional_logic',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.1 Propositional Logic & Truth Tables',
    title: 'Propositional Logic & Logical Equivalence',
    definition:
      'A proposition is a declarative statement that is strictly either True (T/1) or False (F/0). Compound propositions combine atomic variables (P, Q, R) using connectives: Negation (¬), Conjunction (∧), Disjunction (∨), Exclusive OR (⊕), Implication (→), and Biconditional (↔).',
    whyItWorks:
      'A truth table exhaustively tests all 2ⁿ possible T/F assignments for n variables. If the final column is all True, the formula is a Tautology (universally valid); if all False, a Contradiction; otherwise, a Contingency. Because P → Q is only False when P = T and Q = F, contrapositive and De Morgan equivalences hold identically across every row.',
    howToRecognize:
      'Look for symbols like ->, <->, ¬, ~, ∧, ∨, AND, OR, XOR, or FWU exam phrases such as "construct truth table", "show tautology / contradiction", or "verify logical equivalence".',
    commonMistakes: [
      'Confusing P → Q (False only when P=T, Q=F) with P ∧ Q or assuming F → F is False (it is True!).',
      'Forgetting operator precedence: ¬ binds tightest, followed by ∧, ∨, →, and finally ↔.',
      'Misapplying De Morgan’s Law: ¬(P ∧ Q) equals ¬P ∨ ¬Q (flip ∧ to ∨, do not keep ∧).',
    ],
  },
  predicate_logic: {
    id: 'predicate_logic',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.1 Predicate Logic & Quantifiers',
    title: 'Predicate Logic & Universal / Existential Quantifiers',
    definition:
      'A predicate P(x) is a property whose truth value depends on variable x over a Universe of Discourse (Domain D). The Universal Quantifier ∀x ("for all x") requires P(x) to be True for every element in D, while the Existential Quantifier ∃x ("there exists x") requires P(x) to be True for at least one element.',
    whyItWorks:
      'Over a finite domain D = {x₁, x₂, …, xₙ}, ∀x P(x) expands into the conjunction P(x₁) ∧ P(x₂) ∧ … ∧ P(xₙ), so a single counterexample falsifies it. Conversely, ∃x P(x) expands into the disjunction P(x₁) ∨ P(x₂) ∨ … ∨ P(xₙ), so a single witness proves it True.',
    howToRecognize:
      'Watch for ∀, ∃, "for all", "there exists", "domain D = {...}", or predicates like x^2 < 30, even(x), odd(x), or prime(x).',
    commonMistakes: [
      'Stopping early on ∀x after seeing a few True values—every single domain element must pass.',
      'Negating quantifiers incorrectly: ¬(∀x P(x)) ≡ ∃x ¬P(x), not ∀x ¬P(x).',
      'Swapping nested quantifiers: ∀x ∃y P(x,y) is NOT the same as ∃y ∀x P(x,y).',
    ],
  },
  sets: {
    id: 'sets',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.2 Sets & Set Identities',
    title: 'Set Operations, Cartesian Product & Power Set',
    definition:
      'A set is an unordered collection of distinct elements. Core operations include Union (A ∪ B), Intersection (A ∩ B), Difference (A − B), Symmetric Difference (A Δ B), Cartesian Product (A × B of ordered pairs), and Power Set P(A) (the set of all subsets of A).',
    whyItWorks:
      'Every element is evaluated by membership: belonging to A or B builds A ∪ B; belonging to both builds A ∩ B. For a set of cardinality |A| = n, each element has 2 independent choices (in or out of a subset), giving |P(A)| = 2ⁿ subsets.',
    howToRecognize:
      'Look for curly-brace sets like A = {1, 2, 3}, operators ∪, ∩, Δ, ×, or exam asks like "find union, intersection, difference, power set, or Cartesian product".',
    commonMistakes: [
      'Writing duplicate elements inside a set result or forgetting that order does not matter in sets (but DOES matter in A × B ordered pairs).',
      'Confusing A − B (elements in A not in B) with B − A.',
      'Forgetting the empty set ∅ and the set A itself when listing Power Set P(A) = 2ⁿ subsets.',
    ],
  },
  relations: {
    id: 'relations',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.3 Ordered Pairs & Relations',
    title: 'Relation Properties & Equivalence Relations',
    definition:
      'A binary relation R on set S is a subset of S × S. Key properties: Reflexive (∀a∈S, (a,a)∈R), Symmetric ((a,b)∈R ⇒ (b,a)∈R), Antisymmetric ((a,b)∈R and (b,a)∈R ⇒ a=b), and Transitive ((a,b),(b,c)∈R ⇒ (a,c)∈R). An Equivalence Relation is Reflexive, Symmetric, and Transitive.',
    whyItWorks:
      'Checking pairs systematically guarantees exact classification: Reflexivity anchors every element to itself (diagonal in matrix M_R); Symmetry mirrors pairs across the diagonal; Antisymmetry forbids mutual pairs between distinct elements; Transitivity closes 2-step paths into 1-step edges.',
    howToRecognize:
      'Look for ordered pairs like R = {(1,1), (1,2), ...} on a base set S = {1, 2, 3} with words like "reflexive", "symmetric", "antisymmetric", "transitive", "equivalence relation", or "partial order".',
    commonMistakes: [
      'Assuming a relation cannot be BOTH symmetric and antisymmetric (or NEITHER). For example, {(1,1), (2,2)} is both!',
      'Testing reflexivity without checking EVERY element in base set S (missing even one (a,a) breaks reflexivity).',
      'Overlooking trivial transitivity when no matching (a,b) and (b,c) chain exists—vacuously true is still Transitive.',
    ],
  },
  functions: {
    id: 'functions',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.4 Functions (Injective, Surjective, Bijective)',
    title: 'Function Validity & Mapping Classification',
    definition:
      'A function f: A → B assigns each domain element a ∈ A to exactly one codomain element b ∈ B. It is Injective (one-to-one) if distinct inputs produce distinct outputs, Surjective (onto) if every b ∈ B is hit (Range = B), and Bijective if it is both injective and surjective.',
    whyItWorks:
      'Because every element of A must map to a unique image in B, injectivity prevents two arrows landing on the same element of B, while surjectivity ensures no element of B is left unhit. A bijective function pairs elements 1-to-1 and therefore always possesses an inverse f⁻¹.',
    howToRecognize:
      'Look for mappings like f = {(1,a), (2,b), (3,c)} with domain A and codomain B, and terms "injective / one-to-one", "surjective / onto", or "bijective".',
    commonMistakes: [
      'Forgetting to check whether every element of domain A has exactly one output (if one x maps to two y values, it is NOT a function).',
      'Checking surjectivity against only the used outputs instead of the full declared codomain B.',
      'Confusing one-to-one (no shared outputs) with valid function (no one input giving multiple outputs).',
    ],
  },
  boolean_gates: {
    id: 'boolean_gates',
    unitId: 'unit1',
    unitLabel: 'Unit I · Logic & Discrete Structures',
    subtopicLabel: '1.5 Boolean Algebra & Logic Gates',
    title: 'Boolean Minimization & Logic Gate Equivalence',
    definition:
      'Boolean Algebra operates on binary values {0, 1} with AND (·), OR (+), and NOT (′). Expressions can be represented as truth tables, canonical Sum of Products (SOP, Σm), Product of Sums (POS, ΠM), and simplified using Boolean laws or Quine–McCluskey / K-Map grouping.',
    whyItWorks:
      'Two adjacent minterms differing in only one variable literal combine via the Complement Law X·Y + X·Y′ = X(Y + Y′) = X·1 = X, eliminating that variable and reducing gate count in digital circuits.',
    howToRecognize:
      'Look for uppercase Boolean variables like A, B, C with primes (A′), + for OR, juxtaposition or · for AND, minterms Σm(...), or phrases "simplify Boolean expression" / "SOP".',
    commonMistakes: [
      'Applying ordinary algebra rules blindly: remember A + A = A (Idempotent) and A + BC = (A+B)(A+C) (Distributive over +)!',
      'Forgetting that a prime (′) only complements the single variable next to it unless parentheses wrap the subexpression.',
      'Listing maxterms (0-rows) when writing Sum of Products instead of minterms (1-rows).',
    ],
  },
  matrix_ops: {
    id: 'matrix_ops',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: '2.1–2.2 Matrix Operations & Transpose',
    title: 'Matrix Addition, Multiplication & Transpose',
    definition:
      'A matrix is a rectangular m×n array of numbers. Addition adds corresponding entries (same dimensions required). Matrix multiplication C = A×B computes dot products of Row i of A with Column j of B (requires inner dimensions m×k and k×n to match). Transpose Aᵀ flips rows into columns.',
    whyItWorks:
      'Matrix multiplication composes linear transformations: applying B then A maps each basis vector through column operations, which algebraically equals taking the inner product of each row of A with each column of B.',
    howToRecognize:
      'Look for 2D arrays like [[1,2],[3,4]] and words like "add matrices", "multiply A and B", "find A x B", or "transpose A^T".',
    commonMistakes: [
      'Multiplying matrices element-by-element like addition instead of row-by-column dot products.',
      'Assuming A × B = B × A: matrix multiplication is NOT commutative in general.',
      'Forgetting (AB)ᵀ = Bᵀ Aᵀ (order reverses under transpose).',
    ],
  },
  determinant: {
    id: 'determinant',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: '2.3 Determinants',
    title: 'Determinant Evaluation & Singularity Test',
    definition:
      'The determinant |A| or det(A) is a scalar invariant defined for square matrices. For 2×2 [[a,b],[c,d]], |A| = ad − bc. For 3×3, cofactor expansion along row 1 gives a₁₁M₁₁ − a₁₂M₁₂ + a₁₃M₁₃. If |A| = 0, A is singular (non-invertible).',
    whyItWorks:
      'Geometrically, |det(A)| measures the signed area (2D) or volume (3D) scaling factor of the linear transformation A. When |A| = 0, space collapses onto a lower dimension, destroying invertibility.',
    howToRecognize:
      'Look for "find determinant", "det(A)", "|A|", or "check whether matrix is singular/non-singular".',
    commonMistakes: [
      'Forgetting the alternating cofactor sign (−1)^(i+j), especially the minus sign on the middle term a₁₂!',
      'Attempting to find a determinant of a non-square matrix.',
      'Sign errors when computing 2×2 minors containing negative numbers.',
    ],
  },
  inverse: {
    id: 'inverse',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: '2.4 Matrix Inverse (Adjoint Method)',
    title: 'Matrix Inverse via Adjugate & Determinant',
    definition:
      'The inverse A⁻¹ of a non-singular square matrix satisfies A·A⁻¹ = I. Using the adjoint formula, A⁻¹ = (1/|A|) · adj(A), where adj(A) is the transpose of the cofactor matrix Cᵀ.',
    whyItWorks:
      'Multiplying A by Cᵀ places the determinant |A| along every diagonal entry and zero everywhere off-diagonal by cofactor expansion properties, so dividing by |A| yields the exact identity matrix I.',
    howToRecognize:
      'Look for "find inverse", "A^-1", "inv(...)", or "using adjoint method".',
    commonMistakes: [
      'Forgetting to TRANSPOSE the cofactor matrix C when forming adj(A) = Cᵀ on 3×3 matrices.',
      'Trying to invert a singular matrix where |A| = 0.',
      'For 2×2 [[a,b],[c,d]], swapping b and c instead of negating −b and −c while swapping a and d.',
    ],
  },
  rank: {
    id: 'rank',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: '2.5 Matrix Rank (Row Echelon Form)',
    title: 'Matrix Rank via Gaussian Row Reduction',
    definition:
      'The rank of a matrix A is the maximum number of linearly independent rows (or columns), which equals the number of non-zero pivot rows remaining after reducing A to Row Echelon Form (REF).',
    whyItWorks:
      'Elementary row operations (swapping rows, scaling by non-zero constants, adding multiples of one row to another) never alter the row space or linear independence, so counting surviving pivots in REF yields exact rank.',
    howToRecognize:
      'Look for "find the rank of matrix", "rank(A)", or "reduce to row echelon form (REF)".',
    commonMistakes: [
      'Forgetting to check whether a row turns into all zeros at a later elimination step.',
      'Adding/subtracting columns instead of strictly keeping row operations consistent when tracking augmented systems.',
      'Reporting the matrix size (e.g., 3) instead of counting only non-zero pivot rows.',
    ],
  },
  linear_system: {
    id: 'linear_system',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: "2.6 Solving Linear Systems (Gaussian & Cramer's Rule)",
    title: "Solving Systems AX = B (Gaussian Elimination & Cramer's Rule)",
    definition:
      "A system of n linear equations AX = B can be solved either by row-reducing the augmented matrix [A | B] and back-substituting (Gaussian Elimination), or using determinant ratios xᵢ = Dᵢ / D (Cramer's Rule when D = |A| ≠ 0).",
    whyItWorks:
      'Eliminating variables row-by-row creates a triangular system where the bottom equation directly isolates the last variable. Cramer’s Rule uses linearity of determinants to isolate each component xᵢ cleanly.',
    howToRecognize:
      'Look for 2 or 3 simultaneous equations like "2x + y = 5, x - y = 1", or phrases "Gaussian elimination", "Cramer\'s rule", or "solve system of equations".',
    commonMistakes: [
      'Forgetting to apply row operations to the RHS vector B inside [A | B].',
      'Replacing the wrong column when computing D_x, D_y, or D_z in Cramer’s Rule.',
      'Concluding "No Solution" when D = 0 without checking if Dᵢ = 0 (which could mean infinitely many solutions).',
    ],
  },
  eigen: {
    id: 'eigen',
    unitId: 'unit2',
    unitLabel: 'Unit II · Linear Algebra for Computer',
    subtopicLabel: '2.7 Eigenvalues & Eigenvectors',
    title: 'Eigenvalues λ & Eigenvectors v',
    definition:
      'For a square matrix A, a scalar λ is an eigenvalue and non-zero vector v is an eigenvector if Av = λv. Eigenvalues solve the characteristic equation |A − λI| = 0 (for 2×2: λ² − tr(A)λ + det(A) = 0), and eigenvectors lie in the null space of (A − λI).',
    whyItWorks:
      'If (A − λI)v = 0 has a non-zero solution v, the matrix (A − λI) must be singular, forcing det(A − λI) = 0. Those special vectors v are merely stretched by λ rather than rotated by A—vital for PCA, PageRank, and vibration modes.',
    howToRecognize:
      'Look for "eigenvalues", "eigenvectors", "characteristic equation", or "eigen([[...]])".',
    commonMistakes: [
      'Subtracting λ from ALL entries of A instead of ONLY the main diagonal entries.',
      'Writing the zero vector [0, 0]ᵀ as an eigenvector (eigenvectors must be non-zero!).',
      'Sign error in trace formula: the linear term is −tr(A)λ, NOT +tr(A)λ.',
    ],
  },
  counting: {
    id: 'counting',
    unitId: 'unit3',
    unitLabel: 'Unit III · Combinatorics & Recursion',
    subtopicLabel: '3.1 Fundamental Counting Principles',
    title: 'Multiplication (Product) & Addition (Sum) Rules',
    definition:
      'The Product Rule states that if task 1 can be done in n₁ ways and task 2 independently in n₂ ways, both together happen in n₁ × n₂ ways. The Sum Rule states mutually exclusive tasks happen in n₁ + n₂ ways.',
    whyItWorks:
      'Every sequence of k independent choices branches into a decision tree whose total leaves equal the product of choices at each level.',
    howToRecognize:
      'Look for "PIN codes", "digits", "passwords", "with repetition vs without repetition", or "how many ways" for multi-step selections.',
    commonMistakes: [
      'Adding instead of multiplying sequential independent steps.',
      'Forgetting to decrement available choices at each position when repetition is NOT allowed.',
      'Ignoring leading-zero restrictions when forming multi-digit integers.',
    ],
  },
  permutations: {
    id: 'permutations',
    unitId: 'unit3',
    unitLabel: 'Unit III · Combinatorics & Recursion',
    subtopicLabel: '3.2 Permutations (Linear, Repetition & Circular)',
    title: 'Permutations: Ordered Arrangements P(n, r)',
    definition:
      'A permutation counts ordered arrangements. Linear: P(n, r) = n! / (n − r)!. With identical objects (like letters in MISSISSIPPI): n! / (r₁!·r₂!·…·rₖ!). Circular arrangements of n distinct objects around a ring: (n − 1)!.',
    whyItWorks:
      'Dividing n! by (n−r)! truncates after r ordered slots. Dividing by rᵢ! removes duplicate countings caused by swapping identical objects; in a circle, fixing 1 reference person removes n rotational duplicates, leaving (n − 1)!.',
    howToRecognize:
      'Look for words emphasizing ORDER: "arrange", "row", "line", "rank", "word arrangements (MISSISSIPPI)", "circular table", or "P(n, r)" / "nPr".',
    commonMistakes: [
      'Using Combinations nCr when order matters (arrangements, passwords, president/VP roles).',
      'Forgetting to divide by repeated letter factorials (e.g., 4! for four I’s and 4! for four S’s in MISSISSIPPI).',
      'Using n! instead of (n − 1)! for circular seating.',
    ],
  },
  combinations: {
    id: 'combinations',
    unitId: 'unit3',
    unitLabel: 'Unit III · Combinatorics & Recursion',
    subtopicLabel: '3.3 Combinations & Binomial Theorem',
    title: 'Combinations: Unordered Selections C(n, r) & Binomial Expansion',
    definition:
      'A combination counts unordered subsets of size r chosen from n distinct items: C(n, r) = n! / (r!(n − r)!). The Binomial Theorem expands (a + b)ⁿ = Σ C(n, k)·aⁿ⁻ᵏ·bᵏ.',
    whyItWorks:
      'Every unordered subset of size r corresponds to r! identical orderings in P(n, r), so dividing P(n, r) by r! eliminates ordering redundancy.',
    howToRecognize:
      'Look for words where order does NOT matter: "select", "choose", "committee", "team", "subset", "C(n, r)" / "nCr", or "expand (a + b)^n".',
    commonMistakes: [
      'Confusing C(n, r) with P(n, r) when selecting a committee or team.',
      'Forgetting to multiply independent subgroup selections (e.g., choosing boys AND girls means C(6,3) × C(5,2)).',
      'Dropping exponents on coefficients in Binomial expansion, like writing 2x² instead of (2x)² = 4x².',
    ],
  },
  recurrence: {
    id: 'recurrence',
    unitId: 'unit3',
    unitLabel: 'Unit III · Combinatorics & Recursion',
    subtopicLabel: '3.4 Recurrence Relations & Applications',
    title: 'Recurrence Relations (Characteristic Roots & Tower of Hanoi)',
    definition:
      'A recurrence relation defines term aₙ recursively in terms of previous terms (like Fibonacci Fₙ = Fₙ₋₁ + Fₙ₋₂ or Tower of Hanoi T(n) = 2T(n−1) + 1 = 2ⁿ − 1). Linear homogeneous recurrences aₙ = c₁aₙ₋₁ + c₂aₙ₋₂ are solved via characteristic equation r² − c₁r − c₂ = 0.',
    whyItWorks:
      'Trying geometric solutions aₙ = rⁿ turns a recursive difference equation into an ordinary polynomial in r. Distinct roots give α·r₁ⁿ + β·r₂ⁿ; repeated root gives (α + βn)rⁿ; initial conditions uniquely lock α and β.',
    howToRecognize:
      'Look for "recurrence relation", "Tower of Hanoi", "Fibonacci", "a_n =", "T(n) =", and initial values a_0, a_1 or T(1).',
    commonMistakes: [
      'Writing the characteristic equation as r² + c₁r + c₂ = 0 instead of r² − c₁r − c₂ = 0 when terms are on the RHS.',
      'Forgetting the extra factor n on repeated roots: must be (α + βn)rⁿ, not αrⁿ + βrⁿ.',
      'Skipping initial condition equations a₀ and a₁ when solving for constants α and β.',
    ],
  },
  graph_types: {
    id: 'graph_types',
    unitId: 'unit4',
    unitLabel: 'Unit IV · Graph Theory for Computer Applications',
    subtopicLabel: '4.1–4.2 Types of Graphs (Complete, Bipartite, Directed)',
    title: 'Graph Types, Complete Kₙ & Bipartite Testing',
    definition:
      'A graph G = (V, E) consists of vertices V and edges E. A Complete Graph Kₙ connects every pair of distinct vertices and has n(n−1)/2 edges. A Bipartite Graph partitions V into two sets U and W with all edges crossing between U and W (equivalently, 2-colorable with no odd cycles).',
    whyItWorks:
      'In Kₙ, each of n vertices connects to n − 1 others, giving Σdeg = n(n − 1) and |E| = n(n − 1)/2. Breadth-First Search 2-coloring detects whether any edge connects two same-color vertices (an odd cycle), immediately proving or disproving bipartiteness.',
    howToRecognize:
      'Look for "K_5", "complete graph", "bipartite", "2-colorable", or edge sets asking about graph type/classification.',
    commonMistakes: [
      'Counting edges in Kₙ as n(n−1) instead of n(n−1)/2 (forgetting every undirected edge touches 2 vertices).',
      'Assuming a disconnected graph cannot be bipartite—every tree/forest and every graph without odd cycles is bipartite.',
      'Treating directed arrows u->v as undirected u-v when computing in-degree vs out-degree.',
    ],
  },
  graph_degree: {
    id: 'graph_degree',
    unitId: 'unit4',
    unitLabel: 'Unit IV · Graph Theory for Computer Applications',
    subtopicLabel: '4.3 Vertex Degree, Handshaking Theorem & Cycles',
    title: 'Degrees, Handshaking Lemma, Paths & Cycles',
    definition:
      'The degree deg(v) counts edges incident to v (self-loops count 2). The Handshaking Theorem states Σ deg(v) = 2|E| for undirected graphs (and Σ deg⁺ = Σ deg⁻ = |E| for directed graphs). A cycle is a closed path returning to its start without repeating intermediate edges/vertices.',
    whyItWorks:
      'Every edge contributes 2 total endpoints—1 to each endpoint vertex (or 2 to the same vertex for a self-loop)—so summing degrees counts every edge twice. As an immediate corollary, every graph has an even number of odd-degree vertices.',
    howToRecognize:
      'Look for "degree", "in-degree / out-degree", "Handshaking Theorem", "cycle", or "path between vertices".',
    commonMistakes: [
      'Counting a self-loop (u-u) as degree 1 instead of degree 2.',
      'Checking only degree sum without listing in-degree and out-degree separately on directed graphs.',
      'Forgetting that an Eulerian circuit requires ALL vertices to have even degree (in a connected graph).',
    ],
  },
  adjacency_matrix: {
    id: 'adjacency_matrix',
    unitId: 'unit4',
    unitLabel: 'Unit IV · Graph Theory for Computer Applications',
    subtopicLabel: '4.4 Adjacency Matrix Representation',
    title: 'Adjacency Matrix A[i][j]',
    definition:
      'For a graph with n ordered vertices, the Adjacency Matrix A is an n×n matrix where A[i][j] = 1 (or weight w) if an edge connects vertex i to vertex j, and 0 otherwise. For undirected graphs, A is always symmetric (A = Aᵀ).',
    whyItWorks:
      'Storing edge presence in a 2D array enables O(1) edge lookup in computer programs and unlocks algebraic graph analysis: entries of Aᵏ count walks of exact length k between vertices.',
    howToRecognize:
      'Look for "adjacency matrix", "matrix representation of graph", or vertex/edge lists asking for matrix form.',
    commonMistakes: [
      'Forgetting to set BOTH A[i][j] and A[j][i] for undirected edges.',
      'Setting BOTH A[i][j] and A[j][i] on a DIRECTED graph (only set row i → col j!).',
      'Misaligning vertex order between rows and columns.',
    ],
  },
  graph_traversal: {
    id: 'graph_traversal',
    unitId: 'unit4',
    unitLabel: 'Unit IV · Graph Theory for Computer Applications',
    subtopicLabel: '4.5 Graph Traversal (BFS, DFS & Shortest Path)',
    title: 'BFS (Queue), DFS (Stack) & Dijkstra Shortest Path',
    definition:
      'Breadth-First Search (BFS) visits vertices level-by-level from a start vertex using a FIFO Queue. Depth-First Search (DFS) explores as deep as possible down each branch before backtracking using a LIFO Stack/recursion. Dijkstra’s algorithm finds minimum-weight paths in non-negative weighted graphs.',
    whyItWorks:
      'BFS FIFO ordering guarantees closer-hop neighbors are dequeued before deeper vertices, finding unweighted shortest paths. DFS LIFO ordering commits down one edge path until dead-ending, ideal for cycle detection and topological sorting.',
    howToRecognize:
      'Look for "BFS", "Breadth-First", "DFS", "Depth-First", "traversal starting from", or "shortest path / Dijkstra".',
    commonMistakes: [
      'Mixing up FIFO Queue (BFS) with LIFO Stack (DFS).',
      'Re-enqueuing or re-visiting already discovered vertices and getting stuck in infinite loops on cycles.',
      'Not keeping a clear Visited set alongside the active Queue/Stack state.',
    ],
  },
  vector_types: {
    id: 'vector_types',
    unitId: 'unit5',
    unitLabel: 'Unit V · Vector & Vector Space',
    subtopicLabel: '5.1–5.2 Types of Vectors, Unit & Position Vectors',
    title: 'Vector Types, Magnitude, Unit & Position Vectors',
    definition:
      'A vector in ℝ² or ℝ³ has magnitude and direction. Special types: Zero Vector 0 = (0,0,0), Unit Vector û = v / ‖v‖ (magnitude 1), Position Vector OP = P − O, and Co-initial vectors sharing the same starting point.',
    whyItWorks:
      'Dividing any non-zero vector v by its Euclidean norm ‖v‖ = √(v₁² + v₂² + v₃²) scales its length to 1 while preserving exact direction angles.',
    howToRecognize:
      'Look for "classify vector", "zero vector", "unit vector", "position vector PQ from P to Q", or "magnitude".',
    commonMistakes: [
      'Computing PQ as P − Q instead of Terminal − Initial = Q − P!',
      'Dividing by ‖v‖² instead of ‖v‖ when normalizing a unit vector.',
      'Attempting to normalize the zero vector (0, 0, 0), whose direction is undefined.',
    ],
  },
  vector_products: {
    id: 'vector_products',
    unitId: 'unit5',
    unitLabel: 'Unit V · Vector & Vector Space',
    subtopicLabel: '5.3 Dot Product, Cross Product, Angle & Projection',
    title: 'Dot Product, Angle, Projection & Cross Product',
    definition:
      'Dot Product a·b = Σaᵢbᵢ = ‖a‖‖b‖cosθ tests orthogonality (a·b = 0). Vector projection onto b is proj_b(a) = ((a·b)/‖b‖²)b. Cross Product a × b yields a vector perpendicular to both a and b with ‖a × b‖ equal to the parallelogram area.',
    whyItWorks:
      'The dot product extracts parallel alignment (yielding angles and orthogonal projections), while the 3D cross product measures perpendicular twist whose norm gives geometric area (and triangle area = ½‖a × b‖).',
    howToRecognize:
      'Look for i, j, k notation (e.g., 2i + 3j - k) or tuples (a, b, c) asking for "dot product", "angle", "projection", "orthogonal", "cross product", or "area of parallelogram/triangle".',
    commonMistakes: [
      'Using ‖b‖ instead of ‖b‖² in the denominator of vector projection proj_b(a) = ((a·b)/‖b‖²)b.',
      'Forgetting the minus sign on the ĵ component when expanding the 3×3 cross-product determinant.',
      'Confusing Parallelogram Area ‖a × b‖ with Triangle Area ½‖a × b‖.',
    ],
  },
  triple_products: {
    id: 'triple_products',
    unitId: 'unit5',
    unitLabel: 'Unit V · Vector & Vector Space',
    subtopicLabel: '5.4 Scalar & Vector Triple Products',
    title: 'Scalar Triple Product [a b c] & Vector Triple Product a × (b × c)',
    definition:
      'Scalar Triple Product [a b c] = a · (b × c) is a scalar whose absolute value gives the volume of the parallelepiped spanned by a, b, c; vectors are coplanar iff [a b c] = 0. Vector Triple Product a × (b × c) = (a·c)b − (a·b)c (BAC-CAB rule).',
    whyItWorks:
      'b × c has magnitude equal to base area and direction normal to the base plane; dotting with a multiplies base area by perpendicular height, giving volume (zero iff all three lie flat in one plane).',
    howToRecognize:
      'Look for "scalar triple product", "a.(b x c)", "volume of parallelepiped", "coplanar", or "vector triple product a x (b x c)".',
    commonMistakes: [
      'Taking the dot product first in a · (b × c): (a·b) × c is illegal because a·b is a scalar!',
      'Using negative volume—volume is |[a b c]|, always non-negative.',
      'Mixing up order in BAC-CAB: a × (b × c) = b(a·c) − c(a·b), NOT c(a·b) − b(a·c).',
    ],
  },
  vector_space_basis: {
    id: 'vector_space_basis',
    unitId: 'unit5',
    unitLabel: 'Unit V · Vector & Vector Space',
    subtopicLabel: '5.5–5.6 Linear Independence, Basis, Dimension & Gram-Schmidt',
    title: 'Subspaces, Linear Independence, Basis, Dimension & Orthogonality',
    definition:
      'Vectors {v₁, …, vₖ} are Linearly Independent if c₁v₁ + … + cₖvₖ = 0 only has the trivial solution cᵢ = 0. A Basis is a linearly independent spanning set; Dimension is the number of vectors in any basis. Gram-Schmidt turns a basis into an orthogonal/orthonormal basis.',
    whyItWorks:
      'Placing the vectors as columns of matrix M and row-reducing to REF reveals pivot columns: if every column has a pivot (rank = k), no vector is redundant; the pivot columns form a basis and rank equals dim(Span). Subtracting projections recursively in Gram-Schmidt enforces uᵢ·uⱼ = 0.',
    howToRecognize:
      'Look for lists of vectors v1, v2, v3 with questions on "linearly independent / dependent", "span", "basis", "dimension", or "Gram-Schmidt orthonormal basis".',
    commonMistakes: [
      'Reporting the reduced row-echelon columns instead of the ORIGINAL pivot vectors as the basis of the span.',
      'Projecting onto original vector v_j instead of the already-orthogonalized u_j during Gram-Schmidt!',
      'Forgetting to divide each orthogonal vector u_k by ‖u_k‖ when an orthonormal basis is requested.',
    ],
  },
  lpp_graphical: {
    id: 'lpp_graphical',
    unitId: 'unit6',
    unitLabel: 'Unit VI · Optimization',
    subtopicLabel: '6.1–6.2 LPP Formulation & Graphical Method',
    title: 'Linear Programming Formulation & Graphical Corner-Point Method',
    definition:
      'A 2-variable Linear Programming Problem (LPP) maximizes or minimizes a linear objective Z = c₁x + c₂y subject to linear inequality constraints aᵢx + bᵢy ≤ / ≥ rhsᵢ and non-negativity x, y ≥ 0.',
    whyItWorks:
      'By the Fundamental Theorem of LPP, the feasible region is a convex polygon (polytope), and any finite optimal value of a linear function Z MUST occur at one or more corner points (vertices) formed by intersecting boundary lines.',
    howToRecognize:
      'Look for "Maximize Z =" or "Minimize Z =", "subject to", 2 variables (x, y), or words like "graphical method", "corner point", or "formulate LPP".',
    commonMistakes: [
      'Testing intersection vertices that violate one of the OTHER constraints (every corner point must satisfy ALL constraints!).',
      'Forgetting x ≥ 0 and y ≥ 0 boundary lines (which create the axis intercepts as vertices).',
      'Picking the highest Z when the problem asks to MINIMIZE Z.',
    ],
  },
  lpp_simplex: {
    id: 'lpp_simplex',
    unitId: 'unit6',
    unitLabel: 'Unit VI · Optimization',
    subtopicLabel: '6.3 Simplex Method',
    title: 'Simplex Algorithm & Tableau Pivoting',
    definition:
      'The Simplex Method converts ≤ inequalities into equalities using slack variables (sᵢ ≥ 0), ≥ constraints using surplus (−eᵢ) and artificial (Aᵢ) variables, and iteratively pivots from vertex to vertex along improving objective edges until no negative Z-row indicator remains.',
    whyItWorks:
      'Each Simplex pivot performs algebraic Gaussian elimination to move from one Basic Feasible Solution (corner point) to an adjacent corner point that strictly improves Z, guided by the Minimum Ratio Test so feasibility (RHS ≥ 0) is never broken.',
    howToRecognize:
      'Look for "Simplex Method", "tableau", slack/basic variables, or 2–3 variable LPPs with x1, x2, x3.',
    commonMistakes: [
      'Choosing a negative or zero pivot-column entry during the Minimum Ratio Test (only strictly positive entries a_ij > 0 can leave!).',
      'Stopping when negative entries still exist in the Z-row (for maximization).',
      'Forgetting to convert Minimize Z into Maximize (−Z) or skipping Big-M elimination on initial artificial rows.',
    ],
  },
  gradient_descent: {
    id: 'gradient_descent',
    unitId: 'unit6',
    unitLabel: 'Unit VI · Optimization',
    subtopicLabel: '6.4 Gradient Descent Optimization',
    title: 'Gradient Descent Iterative Minimization',
    definition:
      'Gradient Descent is a first-order iterative optimization algorithm that minimizes a differentiable function f(x) by stepping opposite to the derivative (gradient): x_{k+1} = x_k − α · f′(x_k), where α > 0 is the learning rate.',
    whyItWorks:
      'The derivative f′(x) points in the direction of steepest ascent. Stepping in −f′(x) guaranteedly moves downhill toward a local minimum when learning rate α is sufficiently small.',
    howToRecognize:
      'Look for "Gradient Descent", "learning rate alpha", "starting at x0", "step size", or "iterations" on a function f(x).',
    commonMistakes: [
      'Adding + α·f′(x_k) instead of subtracting − α·f′(x_k) (adding performs Gradient Ascent!).',
      'Using a learning rate α that is too large, causing x_k to overshoot the minimum and diverge.',
      'Evaluating f(x_k) instead of the derivative f′(x_k) inside the update rule.',
    ],
  },
  ml_loss: {
    id: 'ml_loss',
    unitId: 'unit6',
    unitLabel: 'Unit VI · Optimization',
    subtopicLabel: '6.5 Machine Learning Cost / Loss Minimization',
    title: 'ML Cost Function J(w) & Mean Squared Error (MSE) Optimization',
    definition:
      'In Machine Learning, training a model means minimizing a loss/cost function such as Mean Squared Error J(w) = (1/n) Σ (yᵢ − ŷᵢ)² using Gradient Descent w_{k+1} = w_k − α · dJ/dw.',
    whyItWorks:
      'Squaring prediction residuals (yᵢ − w·xᵢ)² produces a smooth convex bowl with a unique global minimum where dJ/dw = 0, allowing iterative weight updates to converge cleanly to the best-fit parameter w*.',
    howToRecognize:
      'Look for "Machine Learning", "cost function J(w)", "loss function", "MSE", "Mean Squared Error", "weight w", or dataset pairs (x=..., y=...).',
    commonMistakes: [
      'Forgetting the chain rule factor −xᵢ (or factor of 2) when differentiating (yᵢ − w·xᵢ)² with respect to w.',
      'Forgetting to divide by n (number of training samples) in Mean Squared Error.',
      'Updating with the raw residual instead of the derivative dJ/dw.',
    ],
  },
  algebra_calculus_general: {
    id: 'algebra_calculus_general',
    unitId: 'general',
    unitLabel: 'Universal Mathematical Engine',
    subtopicLabel: 'Equations, Calculus, Trigonometry & Statistics',
    title: 'Symbolic Algebra, Calculus & Statistics Engine',
    definition:
      'Offline symbolic CAS powered by Nerdamer and MathJS handles equations, simultaneous systems, limits, derivatives, definite/indefinite integrals, polynomial factorization, trigonometry, complex numbers, and descriptive statistics.',
    whyItWorks:
      'Symbolic expression trees apply exact algebraic transformation rules (quadratic formula, power/chain rules, Fundamental Theorem of Calculus) without floating-point guesswork.',
    howToRecognize:
      'Covers standalone equations (=), derivatives d/dx(...), integrals int(...), limits limit(...), factor(...), trig expressions, and stats mean/std(...).',
    commonMistakes: [
      'Forgetting the "+ C" constant of integration on indefinite integrals.',
      'Dropping negative signs when isolating equations or applying the Chain Rule u′.',
      'Mixing degrees and radians in trigonometric evaluations.',
    ],
  },
};

export const BCAM112_SYLLABUS_EXAM_BANK: BcamExamQuestionItem[] = [
  // ==================== UNIT I (11 Questions) ====================
  {
    id: 'u1-q1',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.1',
    subtopic: '1.1 Propositional Logic',
    title: 'Verify Contrapositive Tautology',
    questionText:
      'Verify by truth table whether (P -> Q) <-> (~Q -> ~P) is a tautology.',
  },
  {
    id: 'u1-q2',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.1',
    subtopic: '1.1 Propositional Logic',
    title: "Verify De Morgan's Law Equivalence",
    questionText:
      'Construct the truth table for ~(P AND Q) <-> (~P OR ~Q) and classify the proposition.',
  },
  {
    id: 'u1-q3',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.1',
    subtopic: '1.1 Hypothetical Syllogism',
    title: 'Test Valid Argument Form',
    questionText:
      'Check if ((P -> Q) AND (Q -> R)) -> (P -> R) is a tautology, contradiction, or contingency.',
  },
  {
    id: 'u1-q4',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.1',
    subtopic: '1.1 Predicate Logic (∀)',
    title: 'Evaluate Universal Quantifier',
    questionText:
      'Determine the truth value of ∀x in domain D = {1, 2, 3, 4, 5}, x^2 < 30.',
  },
  {
    id: 'u1-q5',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.1',
    subtopic: '1.1 Predicate Logic (∃)',
    title: 'Evaluate Existential Quantifier',
    questionText:
      'Test whether ∃x in domain D = {4, 6, 8, 9, 12}, prime(x) is true or false.',
  },
  {
    id: 'u1-q6',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.2',
    subtopic: '1.2 Set Operations',
    title: 'Union, Intersection & Difference',
    questionText:
      'Given A = {1, 2, 3, 4} and B = {3, 4, 5, 6}, find union, intersection, and A - B.',
  },
  {
    id: 'u1-q7',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.2',
    subtopic: '1.2 Power Set & Cartesian Product',
    title: 'Power Set & Symmetric Difference',
    questionText:
      'For sets A = {1, 2, 3} and B = {2, 4}, compute the power set P(A), Cartesian product, and symmetric difference.',
  },
  {
    id: 'u1-q8',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.3',
    subtopic: '1.3 Relations',
    title: 'Test Equivalence Relation',
    questionText:
      'Check whether relation R = {(1,1), (2,2), (3,3), (1,2), (2,1)} on S = {1, 2, 3} is reflexive, symmetric, antisymmetric, transitive, and an equivalence relation.',
  },
  {
    id: 'u1-q9',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.3',
    subtopic: '1.3 Partial Order Relation',
    title: 'Check Partial Ordering',
    questionText:
      'Analyze properties of relation R = {(1,1), (2,2), (3,3), (1,2), (2,3), (1,3)} on set S = {1, 2, 3}.',
  },
  {
    id: 'u1-q10',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.4',
    subtopic: '1.4 Functions',
    title: 'Injective, Surjective & Bijective Check',
    questionText:
      'Check if function f = {(1, a), (2, b), (3, c)} from domain A = {1, 2, 3} to codomain B = {a, b, c} is injective, surjective, and bijective.',
  },
  {
    id: 'u1-q11',
    unitId: 'unit1',
    unitShort: 'Unit I · 1.5',
    subtopic: '1.5 Boolean Algebra',
    title: 'Minimize Boolean SOP Expression',
    questionText:
      "Simplify Boolean expression A'B'C + A'BC + AB'C + ABC and build its truth table.",
  },

  // ==================== UNIT II (11 Questions) ====================
  {
    id: 'u2-q1',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.1',
    subtopic: '2.1–2.2 Matrix Addition',
    title: 'Add Two 2×2 Matrices',
    questionText:
      'Find A + B for matrices A = [[2, 3], [-1, 4]] and B = [[5, -2], [6, 1]].',
  },
  {
    id: 'u2-q2',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.2',
    subtopic: '2.2 Matrix Multiplication',
    title: 'Multiply 2×2 Matrices A × B',
    questionText:
      'Compute the matrix product A * B where A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 5]].',
  },
  {
    id: 'u2-q3',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.2',
    subtopic: '2.2 Matrix Transpose',
    title: 'Transpose of 3×3 Matrix',
    questionText:
      'Find the transpose A^T of matrix A = [[2, -1, 4], [0, 5, 3], [7, 1, -2]].',
  },
  {
    id: 'u2-q4',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.3',
    subtopic: '2.3 Determinant (2×2)',
    title: '2×2 Determinant & Singularity',
    questionText:
      'Evaluate the determinant of matrix A = [[5, 3], [2, 4]] and determine whether it is singular.',
  },
  {
    id: 'u2-q5',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.3',
    subtopic: '2.3 Determinant (3×3)',
    title: 'Cofactor Expansion 3×3 Determinant',
    questionText:
      'Find the determinant of 3x3 matrix A = [[2, 1, 3], [0, -1, 4], [1, 2, 1]].',
  },
  {
    id: 'u2-q6',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.4',
    subtopic: '2.4 Matrix Inverse (2×2)',
    title: 'Inverse of 2×2 Matrix',
    questionText:
      'Find the inverse A^-1 of matrix A = [[4, 7], [2, 6]] using the adjoint method.',
  },
  {
    id: 'u2-q7',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.4',
    subtopic: '2.4 Matrix Inverse (3×3)',
    title: 'Inverse of 3×3 Matrix via Adjoint',
    questionText:
      'Compute the inverse of 3x3 matrix A = [[1, 2, 3], [0, 1, 4], [5, 6, 0]].',
  },
  {
    id: 'u2-q8',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.5',
    subtopic: '2.5 Matrix Rank',
    title: 'Rank via Row Echelon Form',
    questionText:
      'Find the rank of matrix A = [[1, 2, 3], [2, 4, 6], [1, 1, 1]] using row echelon form.',
  },
  {
    id: 'u2-q9',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.6',
    subtopic: '2.6 Gaussian Elimination',
    title: 'Solve 3×3 System by Gaussian Elimination',
    questionText:
      'Solve the system of linear equations using Gaussian elimination: x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2.',
  },
  {
    id: 'u2-q10',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.6',
    subtopic: "2.6 Cramer's Rule",
    title: "Solve 2×2 System via Cramer's Rule",
    questionText:
      "Solve 3x + 2y = 12, x - y = 1 using Cramer's Rule.",
  },
  {
    id: 'u2-q11',
    unitId: 'unit2',
    unitShort: 'Unit II · 2.7',
    subtopic: '2.7 Eigenvalues & Eigenvectors',
    title: '2×2 Eigenvalues & Eigenvectors',
    questionText:
      'Find the eigenvalues and eigenvectors of matrix A = [[4, 1], [2, 3]].',
  },

  // ==================== UNIT III (11 Questions) ====================
  {
    id: 'u3-q1',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.1',
    subtopic: '3.1 Counting Principles',
    title: '3-Digit PIN Codes (Product Rule)',
    questionText:
      'Using counting principles, how many 3-digit PIN codes can be formed from 5 digits {1, 2, 3, 4, 5} with repetition and without repetition?',
  },
  {
    id: 'u3-q2',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.2',
    subtopic: '3.2 Linear Permutations',
    title: 'Arrange 4 Students from 8 (nPr)',
    questionText:
      'In how many ways can 4 students be arranged in a row out of 8 students? Find P(8, 4).',
  },
  {
    id: 'u3-q3',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.2',
    subtopic: '3.2 Permutations with Repetition',
    title: 'Permutations of Word MISSISSIPPI',
    questionText:
      'Find the number of distinct permutations of the letters in the word MISSISSIPPI.',
  },
  {
    id: 'u3-q4',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.2',
    subtopic: '3.2 Circular Permutations',
    title: 'Circular Table Seating',
    questionText:
      'In how many ways can 7 people be seated around a circular conference table?',
  },
  {
    id: 'u3-q5',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.3',
    subtopic: '3.3 Combinations',
    title: 'Select 4 Programmers from 10 (nCr)',
    questionText:
      'From 10 programmers, in how many ways can a team of 4 members be selected? Find C(10, 4).',
  },
  {
    id: 'u3-q6',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.3',
    subtopic: '3.3 Product of Combinations',
    title: 'Mixed Committee Selection',
    questionText:
      'A committee of 3 boys and 2 girls is to be formed from 6 boys and 5 girls. Find the total number of ways.',
  },
  {
    id: 'u3-q7',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.3',
    subtopic: '3.3 Binomial Theorem',
    title: 'Binomial Expansion (2x + 3)^4',
    questionText: 'Expand (2x + 3)^4 using the Binomial Theorem.',
  },
  {
    id: 'u3-q8',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.4',
    subtopic: '3.4 Tower of Hanoi',
    title: 'Tower of Hanoi Recurrence T(5)',
    questionText:
      'Solve the Tower of Hanoi recurrence relation T(n) = 2T(n-1) + 1 with T(1) = 1 for n = 5 disks.',
  },
  {
    id: 'u3-q9',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.4',
    subtopic: '3.4 Fibonacci Recurrence',
    title: 'Fibonacci Sequence & Closed Form',
    questionText:
      'Solve the Fibonacci recurrence relation a_n = a_{n-1} + a_{n-2} with a_0 = 0, a_1 = 1 for 8 terms.',
  },
  {
    id: 'u3-q10',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.4',
    subtopic: '3.4 Linear Recurrence (Distinct Roots)',
    title: 'Solve a_n = 5a_{n-1} − 6a_{n-2}',
    questionText:
      'Solve the recurrence relation a_n = 5a_{n-1} - 6a_{n-2} with a_0 = 1, a_1 = 4.',
  },
  {
    id: 'u3-q11',
    unitId: 'unit3',
    unitShort: 'Unit III · 3.4',
    subtopic: '3.4 Linear Recurrence (Repeated Root)',
    title: 'Solve a_n = 4a_{n-1} − 4a_{n-2}',
    questionText:
      'Solve the recurrence relation a_n = 4a_{n-1} - 4a_{n-2} with a_0 = 1, a_1 = 6.',
  },

  // ==================== UNIT IV (11 Questions) ====================
  {
    id: 'u4-q1',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.1',
    subtopic: '4.1–4.3 Graph Degrees',
    title: 'Graph Vertex Degrees & Edges',
    questionText:
      'Find vertex count, edge count, and degree of each vertex for graph V = {A, B, C, D} with edges E = {A-B, A-C, B-C, B-D, C-D}.',
  },
  {
    id: 'u4-q2',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.2',
    subtopic: '4.2 Complete Graph K_n',
    title: 'Properties of Complete Graph K_6',
    questionText:
      'For the complete graph K_6, find the number of edges, degree of every vertex, and verify the Handshaking Theorem.',
  },
  {
    id: 'u4-q3',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.2',
    subtopic: '4.2 Bipartite Graph Check',
    title: 'Check 2-Colorability (Bipartite)',
    questionText:
      'Determine whether the graph with edges A-X, A-Y, B-X, B-Z, C-Y, C-Z is bipartite.',
  },
  {
    id: 'u4-q4',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.2',
    subtopic: '4.2 Directed Graph Degrees',
    title: 'In-Degree & Out-Degree of Digraph',
    questionText:
      'Find in-degree and out-degree for directed graph V = {1, 2, 3, 4} with edges 1->2, 1->3, 2->4, 3->4, 4->1.',
  },
  {
    id: 'u4-q5',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.3',
    subtopic: '4.3 Handshaking Theorem',
    title: 'Verify Handshaking Lemma',
    questionText:
      'Verify the Handshaking Theorem for undirected graph with edges A-B, B-C, C-D, D-A, A-C.',
  },
  {
    id: 'u4-q6',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.3',
    subtopic: '4.3 Paths & Cycles',
    title: 'Detect Cycle & Path Reachability',
    questionText:
      'Check if graph V = {A, B, C, D, E} with edges A-B, B-C, C-A, C-D, D-E has a cycle and find a path from A to E.',
  },
  {
    id: 'u4-q7',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.4',
    subtopic: '4.4 Adjacency Matrix',
    title: 'Undirected Adjacency Matrix',
    questionText:
      'Construct the adjacency matrix for undirected graph V = {A, B, C, D} with edges A-B, A-C, B-D, C-D.',
  },
  {
    id: 'u4-q8',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.4',
    subtopic: '4.4 Weighted Digraph Matrix',
    title: 'Directed Weighted Adjacency Matrix',
    questionText:
      'Find the adjacency matrix for directed weighted graph V = {A, B, C} with edges A->B:5, B->C:2, C->A:4, A->C:9.',
  },
  {
    id: 'u4-q9',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.5',
    subtopic: '4.5 BFS Traversal',
    title: 'Breadth-First Search from Vertex A',
    questionText:
      'Perform BFS traversal starting from vertex A on graph V = {A, B, C, D, E, F} with edges A-B, A-C, B-D, B-E, C-F.',
  },
  {
    id: 'u4-q10',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.5',
    subtopic: '4.5 DFS Traversal',
    title: 'Depth-First Search from Vertex A',
    questionText:
      'Perform DFS traversal starting from vertex A on graph V = {A, B, C, D, E, F} with edges A-B, A-C, B-D, B-E, C-F.',
  },
  {
    id: 'u4-q11',
    unitId: 'unit4',
    unitShort: 'Unit IV · 4.5',
    subtopic: '4.5 Shortest Path (Dijkstra)',
    title: "Dijkstra's Shortest Path A → D",
    questionText:
      'Find the shortest path from A to D in weighted graph with edges A-B:4, A-C:2, C-B:1, B-D:5, C-D:8.',
  },

  // ==================== UNIT V (11 Questions) ====================
  {
    id: 'u5-q1',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.2',
    subtopic: '5.1–5.2 Vector Types & Unit Vector',
    title: 'Classify Vector & Compute Unit Vector',
    questionText:
      'Find the magnitude, classify vector type, and compute unit vector of v = (3, -4, 0).',
  },
  {
    id: 'u5-q2',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.2',
    subtopic: '5.2 Position Vector',
    title: 'Position Vector PQ & Magnitude',
    questionText:
      'Find the position vector PQ from point P(1, -2, 3) to point Q(4, 2, -1) and its magnitude.',
  },
  {
    id: 'u5-q3',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.3',
    subtopic: '5.3 Dot Product & Orthogonality',
    title: 'Dot Product (i, j, k Notation)',
    questionText:
      'Find the dot product of a = 2i + 3j - k and b = 4i - 2j + 2k and check if they are orthogonal.',
  },
  {
    id: 'u5-q4',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.3',
    subtopic: '5.3 Angle & Projection',
    title: 'Angle & Projection of a onto b',
    questionText:
      'Find the angle between vectors a = (3, 4, 0) and b = (1, 0, 0) and the projection of a onto b.',
  },
  {
    id: 'u5-q5',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.3',
    subtopic: '5.3 Cross Product & Area',
    title: 'Cross Product & Parallelogram Area',
    questionText:
      'Compute the cross product a x b and area of parallelogram for a = 2i - j + 3k and b = i + 4j - 2k.',
  },
  {
    id: 'u5-q6',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.4',
    subtopic: '5.4 Scalar Triple Product',
    title: 'Parallelepiped Volume a·(b × c)',
    questionText:
      'Find the scalar triple product a.(b x c) and volume of parallelepiped for a = (1, 2, 0), b = (0, 3, 1), c = (2, 0, 4).',
  },
  {
    id: 'u5-q7',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.4',
    subtopic: '5.4 Coplanarity Check',
    title: 'Test Coplanarity of Three Vectors',
    questionText:
      'Determine whether vectors a = (1, 2, 3), b = (2, -1, 1), and c = (3, 1, 4) are coplanar.',
  },
  {
    id: 'u5-q8',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.4',
    subtopic: '5.4 Vector Triple Product',
    title: 'Verify BAC-CAB for a × (b × c)',
    questionText:
      'Compute the vector triple product a x (b x c) for a = (1, 0, 2), b = (2, 1, -1), c = (0, 3, 1).',
  },
  {
    id: 'u5-q9',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.5',
    subtopic: '5.5 Linear Independence',
    title: 'Test Linear Independence in ℝ³',
    questionText:
      'Check whether vectors v1 = (1, 2, 0), v2 = (0, 1, 3), and v3 = (2, 5, 3) are linearly independent or dependent.',
  },
  {
    id: 'u5-q10',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.6',
    subtopic: '5.6 Basis & Dimension',
    title: 'Basis & Dimension of Span',
    questionText:
      'Find a basis and dimension of the subspace spanned by v1 = (1, 1, 0), v2 = (0, 1, 1), v3 = (1, 2, 1).',
  },
  {
    id: 'u5-q11',
    unitId: 'unit5',
    unitShort: 'Unit V · 5.6',
    subtopic: '5.6 Gram-Schmidt Orthonormalization',
    title: 'Orthonormal Basis via Gram-Schmidt',
    questionText:
      'Apply Gram-Schmidt orthogonalization to find an orthonormal basis for v1 = (3, 4, 0) and v2 = (1, 0, 0).',
  },

  // ==================== UNIT VI (11 Questions) ====================
  {
    id: 'u6-q1',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.1',
    subtopic: '6.1 LPP Formulation',
    title: 'Factory Production Profit LPP',
    questionText:
      'Formulate and solve the LPP: Maximize Z = 40x + 30y subject to 2x + y <= 100, x + y <= 80, x >= 0, y >= 0.',
  },
  {
    id: 'u6-q2',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.2',
    subtopic: '6.2 Graphical Method (Max)',
    title: 'Maximize LPP by Corner Points',
    questionText:
      'Maximize Z = 3x + 5y subject to x + 2y <= 10, 2x + y <= 12, x >= 0, y >= 0 using graphical method.',
  },
  {
    id: 'u6-q3',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.2',
    subtopic: '6.2 Graphical Method (Min)',
    title: 'Minimize LPP by Corner Points',
    questionText:
      'Minimize Z = 4x + 6y subject to x + y >= 6, 2x + y >= 8, x >= 0, y >= 0 using graphical method.',
  },
  {
    id: 'u6-q4',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.3',
    subtopic: '6.3 Simplex Method (2D)',
    title: 'Simplex Maximization Tableau',
    questionText:
      'Maximize Z = 5x1 + 4x2 subject to 6x1 + 4x2 <= 24, x1 + 2x2 <= 6 using the Simplex Method.',
  },
  {
    id: 'u6-q5',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.3',
    subtopic: '6.3 Simplex Method (3D)',
    title: '3-Variable Simplex Maximization',
    questionText:
      'Maximize Z = 3x1 + 2x2 + 5x3 subject to x1 + 2x2 + x3 <= 43, 3x1 + 2x3 <= 46, x1 + 4x2 <= 42 using Simplex Method.',
  },
  {
    id: 'u6-q6',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.3',
    subtopic: '6.3 Simplex Big-M Minimization',
    title: 'Simplex Minimization (>= Constraints)',
    questionText:
      'Minimize Z = 2x1 + 3x2 subject to x1 + x2 >= 4, 2x1 + x2 >= 6 using the Simplex Method.',
  },
  {
    id: 'u6-q7',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.4',
    subtopic: '6.4 Gradient Descent',
    title: 'Gradient Descent on Quadratic Bowl',
    questionText:
      'Perform 4 iterations of Gradient Descent on f(x) = x^2 - 6x + 10 starting at x0 = 0 with learning rate alpha = 0.2.',
  },
  {
    id: 'u6-q8',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.4',
    subtopic: '6.4 Gradient Descent (Quartic)',
    title: 'Gradient Descent on Non-Quadratic Curve',
    questionText:
      'Run 3 steps of Gradient Descent on f(x) = x^4 - 4x^2 + 5 starting at x0 = 2.5 with learning rate alpha = 0.05.',
  },
  {
    id: 'u6-q9',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.4',
    subtopic: '6.4 Critical Points Optimization',
    title: 'Stationary Points & Extrema',
    questionText:
      'Find critical points and local extrema of f(x) = 2x^3 - 3x^2 - 12x + 5.',
  },
  {
    id: 'u6-q10',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.5',
    subtopic: '6.5 ML Cost Function',
    title: 'Minimize ML Cost J(w) = (w - 3)^2',
    questionText:
      'Minimize the Machine Learning cost function J(w) = (w - 3)^2 starting at w0 = 0 with learning rate alpha = 0.25 for 4 steps.',
  },
  {
    id: 'u6-q11',
    unitId: 'unit6',
    unitShort: 'Unit VI · 6.5',
    subtopic: '6.5 ML MSE Loss Minimization',
    title: 'MSE Linear Regression Gradient Step',
    questionText:
      'Minimize MSE loss J(w) for data points (x=1, y=2), (x=2, y=4), (x=3, y=6) using model y_hat = w*x starting at w0 = 0.5 with alpha = 0.1 for 3 iterations.',
  },
];
