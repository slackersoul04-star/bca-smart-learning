export type BcaUnitId =
  | 'unit1'
  | 'unit2'
  | 'unit3'
  | 'unit4'
  | 'unit5'
  | 'unit6';

export type BookTargetTab =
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

export interface BcaWorkedExample {
  id: string;
  title: string;
  problemStatement: string;
  given: string[];
  formula: string;
  steps: Array<{ explanation: string; math: string }>;
  conclusion: string;
  solverQuery?: string;
  targetTab: BookTargetTab;
}

export interface BcaBookTopic {
  id: string;
  unit: BcaUnitId;
  unitLabel: string;
  topicTitle: string;
  bookSource: string;
  definitionAndTheorem: string;
  paperSolvingSteps: string[];
  examTip: string;
  keywords: string[];
  workedExamples: BcaWorkedExample[];
}

export const BCA_MATH_BOOK: BcaBookTopic[] = [
  // =========================================================================
  // UNIT I — LOGIC & DISCRETE STRUCTURES
  // =========================================================================
  {
    id: 'u1-propositional-logic',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Propositional Logic & Logical Equivalences',
    bookSource: 'Kenneth Rosen (Discrete Math) / MIT Math for CS',
    definitionAndTheorem:
      'A compound proposition p ↔ q is a Tautology if its truth column is True (T) in all 2ⁿ rows, a Contradiction if always False (F), and a Contingency otherwise. Key laws: Implication p → q ≡ ¬p ∨ q, Contrapositive (p → q) ≡ (¬q → ¬p), and De Morgan’s Laws ¬(p ∧ q) ≡ ¬p ∨ ¬q.',
    paperSolvingSteps: [
      'Identify all distinct propositional variables (say n variables: P, Q, R).',
      'Draw a truth table with 2ⁿ rows listing all combinations of T and F.',
      'Evaluate negations (¬) first, then inner parentheses (∧, ∨, →, ↔).',
      'Compute the final column and check if all entries are T (Tautology) or all F (Contradiction).',
    ],
    examTip:
      'For p → q, the ONLY case where it is False is when p = T and q = F (True never implies False).',
    keywords: [
      'tautology',
      'contradiction',
      'contingency',
      'propositional',
      'truth table',
      'contrapositive',
      'implication',
      'morgan',
    ],
    workedExamples: [
      {
        id: 'ex-u1-prop-1',
        title: 'Prove Contrapositive Equivalence',
        problemStatement: 'Show that (P → Q) ↔ (¬Q → ¬P) is a tautology.',
        given: ['Propositional variables: P, Q (n = 2 ⇒ 2² = 4 rows)', 'Expression: (P → Q) ↔ (¬Q → ¬P)'],
        formula: 'p → q is False only when p = T, q = F;  p ↔ q is True when p and q have identical truth values.',
        steps: [
          {
            explanation: 'List the 4 standard truth combinations for P and Q.',
            math: '(T,T), (T,F), (F,T), (F,F)',
          },
          {
            explanation: 'Evaluate P → Q and negations ¬Q, ¬P row by row.',
            math: 'P→Q gives [T, F, T, T];  ¬Q gives [F, T, F, T];  ¬P gives [F, F, T, T]',
          },
          {
            explanation: 'Evaluate ¬Q → ¬P and compare with P → Q.',
            math: '¬Q→¬P gives [T, F, T, T] ⇒ Every row matches P→Q',
          },
        ],
        conclusion: '∴ Since all 4 rows of (P → Q) ↔ (¬Q → ¬P) are T, the compound statement is a Tautology.',
        solverQuery: '(P -> Q) <-> (~Q -> ~P)',
        targetTab: 'universal',
      },
      {
        id: 'ex-u1-prop-2',
        title: "Verify De Morgan's Law",
        problemStatement: 'Verify ¬(P ∧ Q) ↔ (¬P ∨ ¬Q) using truth values.',
        given: ['Variables: P, Q (4 rows)', 'Left side: ¬(P ∧ Q),  Right side: (¬P ∨ ¬Q)'],
        formula: '¬(P ∧ Q) ≡ ¬P ∨ ¬Q',
        steps: [
          {
            explanation: 'Compute P ∧ Q (True only when both P and Q are True) and negate it.',
            math: 'P∧Q = [T, F, F, F]  ⇒  ¬(P∧Q) = [F, T, T, T]',
          },
          {
            explanation: 'Compute ¬P ∨ ¬Q across all 4 rows.',
            math: '¬P∨¬Q = [F, T, T, T]',
          },
          {
            explanation: 'Compare both columns via biconditional ↔.',
            math: '¬(P∧Q) ↔ (¬P∨¬Q) = [T, T, T, T]',
          },
        ],
        conclusion: "∴ Both expressions yield identical truth columns [F, T, T, T], proving De Morgan's Law.",
        solverQuery: '!(P && Q) <-> (!P || !Q)',
        targetTab: 'universal',
      },
    ],
  },
  {
    id: 'u1-predicate-logic',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Predicate Logic & Quantifiers (∀, ∃)',
    bookSource: 'Kenneth Rosen (Discrete Math) / MIT Math for CS',
    definitionAndTheorem:
      'Universal Quantification ∀x P(x) is True iff P(x) holds for EVERY x in domain D (one counterexample makes it False). Existential Quantification ∃x P(x) is True iff P(x) holds for AT LEAST ONE x ∈ D. Negation rules: ¬∀x P(x) ≡ ∃x ¬P(x) and ¬∃x P(x) ≡ ∀x ¬P(x).',
    paperSolvingSteps: [
      'Write down the Universe of Discourse D explicitly.',
      'Substitute each element x ∈ D into the predicate P(x).',
      'For ∀x P(x), verify all elements return T (if any F exists, cite it as counterexample).',
      'For ∃x P(x), find at least one witness element in D making P(x) True.',
    ],
    examTip:
      'Order of nested quantifiers matters: ∀x ∃y P(x, y) allows y to depend on x, whereas ∃y ∀x P(x, y) requires a single fixed y for all x.',
    keywords: ['predicate', 'quantifier', 'forall', 'exists', 'universal', 'existential', '∀', '∃'],
    workedExamples: [
      {
        id: 'ex-u1-pred-1',
        title: 'Universal Quantifier over Finite Set',
        problemStatement: 'Determine the truth value of ∀x (x² < 30) on domain D = {1, 2, 3, 4, 5}.',
        given: ['Domain D = {1, 2, 3, 4, 5}', 'Predicate P(x): x² < 30', 'Quantifier: Universal (∀x)'],
        formula: '∀x ∈ D, P(x) ≡ P(x₁) ∧ P(x₂) ∧ … ∧ P(xₙ)',
        steps: [
          {
            explanation: 'Test P(x) for x = 1, 2, 3.',
            math: '1² = 1 < 30 (T),  2² = 4 < 30 (T),  3² = 9 < 30 (T)',
          },
          {
            explanation: 'Test remaining domain values x = 4, 5.',
            math: '4² = 16 < 30 (T),  5² = 25 < 30 (T)',
          },
        ],
        conclusion: '∴ Since P(x) is True for every element in D, ∀x (x² < 30) is TRUE.',
        targetTab: 'unit1',
      },
      {
        id: 'ex-u1-pred-2',
        title: 'Nested Quantifier ∀x ∃y P(x, y)',
        problemStatement: 'Check ∀x ∃y (x + y = 5) where x, y ∈ {1, 2, 3, 4}.',
        given: ['Domain D = {1, 2, 3, 4}', 'Predicate P(x, y): x + y = 5'],
        formula: 'For every x ∈ D, there must exist at least one y ∈ D satisfying x + y = 5.',
        steps: [
          {
            explanation: 'Check witnesses for x = 1 and x = 2.',
            math: 'x = 1 ⇒ choose y = 4 (1 + 4 = 5);  x = 2 ⇒ choose y = 3 (2 + 3 = 5)',
          },
          {
            explanation: 'Check witnesses for x = 3 and x = 4.',
            math: 'x = 3 ⇒ choose y = 2 (3 + 2 = 5);  x = 4 ⇒ choose y = 1 (4 + 1 = 5)',
          },
        ],
        conclusion: '∴ Every x ∈ D has a valid y ∈ D, so ∀x ∃y (x + y = 5) is TRUE.',
        targetTab: 'unit1',
      },
    ],
  },
  {
    id: 'u1-sets',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Set Operations, Cartesian Product & Power Set',
    bookSource: 'Kenneth Rosen (Discrete Math, Ch. 2)',
    definitionAndTheorem:
      'For sets A and B: Union A ∪ B = {x | x ∈ A ∨ x ∈ B}, Intersection A ∩ B = {x | x ∈ A ∧ x ∈ B}, Difference A − B = {x | x ∈ A ∧ x ∉ B}. Cartesian Product A × B = {(a, b) | a ∈ A, b ∈ B} with |A × B| = |A|·|B|, and Power Set |P(A)| = 2^|A|.',
    paperSolvingSteps: [
      'Sort and list distinct elements in Set A and Set B.',
      'Apply set-builder rules to build A ∪ B, A ∩ B, A − B, and A Δ B.',
      'For A × B, pair every element a ∈ A with every element b ∈ B.',
      'Verify Inclusion-Exclusion: |A ∪ B| = |A| + |B| − |A ∩ B|.',
    ],
    examTip:
      'Remember that the empty set ∅ and the set itself are always subsets in the Power Set P(A), so |P(A)| is 2ⁿ even when A = ∅ (2⁰ = 1).',
    keywords: ['set', 'union', 'intersection', 'cartesian', 'power set', 'symmetric difference', '∪', '∩'],
    workedExamples: [
      {
        id: 'ex-u1-set-1',
        title: 'Set Union, Intersection & Inclusion-Exclusion',
        problemStatement: 'Given A = {1, 2, 3, 4} and B = {3, 4, 5, 6}, find A ∪ B, A ∩ B, and A − B.',
        given: ['A = {1, 2, 3, 4}  (|A| = 4)', 'B = {3, 4, 5, 6}  (|B| = 4)'],
        formula: '|A ∪ B| = |A| + |B| − |A ∩ B|',
        steps: [
          {
            explanation: 'Combine all distinct elements from A and B for Union.',
            math: 'A ∪ B = {1, 2, 3, 4, 5, 6}',
          },
          {
            explanation: 'Select common elements present in both A and B.',
            math: 'A ∩ B = {3, 4}  ⇒  |A ∩ B| = 2',
          },
          {
            explanation: 'Verify Inclusion-Exclusion and compute A − B.',
            math: '|A ∪ B| = 4 + 4 − 2 = 6;   A − B = {1, 2}',
          },
        ],
        conclusion: '∴ A ∪ B = {1, 2, 3, 4, 5, 6}, A ∩ B = {3, 4}, and A − B = {1, 2}.',
        solverQuery: '{1, 2, 3, 4} ∪ {3, 4, 5, 6}',
        targetTab: 'universal',
      },
      {
        id: 'ex-u1-set-2',
        title: 'Cartesian Product & Power Set Size',
        problemStatement: 'Find A × B and |P(A)| for A = {1, 2} and B = {x, y, z}.',
        given: ['A = {1, 2}  (|A| = 2)', 'B = {x, y, z}  (|B| = 3)'],
        formula: 'A × B = {(a, b) : a ∈ A, b ∈ B},   |P(A)| = 2^|A|',
        steps: [
          {
            explanation: 'Form ordered pairs with first coordinate from A and second from B.',
            math: 'A × B = {(1, x), (1, y), (1, z), (2, x), (2, y), (2, z)}',
          },
          {
            explanation: 'Compute cardinalities |A × B| and |P(A)|.',
            math: '|A × B| = 2 × 3 = 6;   |P(A)| = 2² = 4',
          },
        ],
        conclusion: '∴ |A × B| = 6 ordered pairs and |P(A)| = 4 subsets.',
        targetTab: 'unit1',
      },
    ],
  },
  {
    id: 'u1-relations',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Relations & Equivalence Classes',
    bookSource: 'Kenneth Rosen (Discrete Math, Ch. 9)',
    definitionAndTheorem:
      'A relation R on set A is Reflexive if ∀a ∈ A, (a, a) ∈ R; Symmetric if (a, b) ∈ R ⇒ (b, a) ∈ R; Antisymmetric if (a, b) ∈ R ∧ (b, a) ∈ R ⇒ a = b; Transitive if (a, b) ∈ R ∧ (b, c) ∈ R ⇒ (a, c) ∈ R. R is an Equivalence Relation iff it is Reflexive, Symmetric, and Transitive.',
    paperSolvingSteps: [
      'Check Reflexive: Verify every (a, a) diagonal pair is present for all a ∈ A.',
      'Check Symmetric: For each (a, b) with a ≠ b, verify whether (b, a) ∈ R.',
      'Check Antisymmetric: Verify no distinct pair has both (a, b) and (b, a) in R.',
      'Check Transitive: Whenever (a, b) ∈ R and (b, c) ∈ R, verify (a, c) ∈ R.',
    ],
    examTip:
      'Symmetric and Antisymmetric are NOT opposites! A diagonal-only relation {(1,1), (2,2)} is BOTH symmetric and antisymmetric.',
    keywords: ['relation', 'reflexive', 'symmetric', 'antisymmetric', 'transitive', 'equivalence'],
    workedExamples: [
      {
        id: 'ex-u1-rel-1',
        title: 'Test Equivalence Relation on {1, 2, 3}',
        problemStatement: 'Test R = {(1,1), (2,2), (3,3), (1,2), (2,1)} on A = {1, 2, 3}.',
        given: ['Base set A = {1, 2, 3}', 'Relation R = {(1,1), (2,2), (3,3), (1,2), (2,1)}'],
        formula: 'Equivalence Relation ⇔ Reflexive ∧ Symmetric ∧ Transitive',
        steps: [
          {
            explanation: 'Check Reflexive property across all elements of A.',
            math: '(1,1), (2,2), (3,3) ∈ R  ⇒  Reflexive = YES',
          },
          {
            explanation: 'Check Symmetric and Antisymmetric.',
            math: '(1,2) ∈ R and (2,1) ∈ R  ⇒  Symmetric = YES, Antisymmetric = NO',
          },
          {
            explanation: 'Check Transitive chains: (1,2) ∧ (2,1) ⇒ (1,1) ∈ R; (2,1) ∧ (1,2) ⇒ (2,2) ∈ R.',
            math: 'All required transitive pairs exist  ⇒  Transitive = YES',
          },
        ],
        conclusion: '∴ R is Reflexive, Symmetric, and Transitive, so R is an Equivalence Relation.',
        targetTab: 'unit1',
      },
      {
        id: 'ex-u1-rel-2',
        title: 'Check Partial Order Example',
        problemStatement: 'Classify R = {(1,1), (2,2), (3,3), (1,2), (2,3), (1,3)} on A = {1, 2, 3}.',
        given: ['A = {1, 2, 3}', 'R = {(1,1), (2,2), (3,3), (1,2), (2,3), (1,3)}'],
        formula: 'Partial Order ⇔ Reflexive ∧ Antisymmetric ∧ Transitive',
        steps: [
          {
            explanation: 'Verify diagonal pairs and reverse pairs.',
            math: '(1,1), (2,2), (3,3) ∈ R ⇒ Reflexive;  no (a,b),(b,a) with a≠b ⇒ Antisymmetric',
          },
          {
            explanation: 'Verify transitive closure.',
            math: '(1,2) ∧ (2,3) ⇒ (1,3) ∈ R  ⇒  Transitive = YES',
          },
        ],
        conclusion: '∴ R is Reflexive, Antisymmetric, and Transitive (a Partial Order).',
        targetTab: 'unit1',
      },
    ],
  },
  {
    id: 'u1-functions',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Functions (Injective, Surjective & Bijective)',
    bookSource: 'Kenneth Rosen / MIT Math for CS',
    definitionAndTheorem:
      'A mapping f: A → B assigns exactly one y ∈ B to each x ∈ A. f is Injective (one-to-one) iff f(x₁) = f(x₂) ⇒ x₁ = x₂. f is Surjective (onto) iff Range(f) = Codomain B. f is Bijective iff it is both Injective and Surjective (has inverse f⁻¹).',
    paperSolvingSteps: [
      'Confirm every element of Domain A appears as a first coordinate exactly once.',
      'For Injective: verify no two distinct inputs share the same output in B.',
      'For Surjective: verify every element of Codomain B is hit by at least one input.',
      'Conclude Bijective iff both Injective and Surjective hold.',
    ],
    examTip:
      'Always check valid function rules first: if one domain input maps to two outputs, or an input is missing, it is not even a function!',
    keywords: ['function', 'injective', 'surjective', 'bijective', 'one-to-one', 'onto'],
    workedExamples: [
      {
        id: 'ex-u1-fn-1',
        title: 'Identify a Bijective Mapping',
        problemStatement: 'Classify f = {(1, a), (2, b), (3, c)} from A = {1, 2, 3} to B = {a, b, c}.',
        given: ['Domain A = {1, 2, 3}', 'Codomain B = {a, b, c}', 'Mapping f = {(1,a), (2,b), (3,c)}'],
        formula: 'Bijective ⇔ Injective ∧ Surjective',
        steps: [
          {
            explanation: 'Check uniqueness of outputs (Injective test).',
            math: 'f(1)=a, f(2)=b, f(3)=c — all outputs distinct ⇒ Injective = YES',
          },
          {
            explanation: 'Compare Range(f) with Codomain B (Surjective test).',
            math: 'Range(f) = {a, b, c} = B ⇒ Surjective = YES',
          },
        ],
        conclusion: '∴ Since f is both one-to-one and onto, f is Bijective.',
        targetTab: 'unit1',
      },
      {
        id: 'ex-u1-fn-2',
        title: 'Non-Injective and Non-Surjective Check',
        problemStatement: 'Classify f = {(1, a), (2, a), (3, b)} from A = {1, 2, 3} to B = {a, b, c}.',
        given: ['A = {1, 2, 3}', 'B = {a, b, c}', 'f = {(1,a), (2,a), (3,b)}'],
        formula: 'Injective fails if f(x₁) = f(x₂) for x₁ ≠ x₂; Surjective fails if B \\ Range(f) ≠ ∅.',
        steps: [
          {
            explanation: 'Check collision on output a.',
            math: 'f(1) = a = f(2) with 1 ≠ 2 ⇒ Not Injective',
          },
          {
            explanation: 'Check uncovered codomain elements.',
            math: 'Range(f) = {a, b} ≠ {a, b, c} (c is unmapped) ⇒ Not Surjective',
          },
        ],
        conclusion: '∴ f is a valid function, but neither Injective nor Surjective.',
        targetTab: 'unit1',
      },
    ],
  },
  {
    id: 'u1-boolean-algebra',
    unit: 'unit1',
    unitLabel: 'Unit I — Logic & Discrete Structures',
    topicTitle: 'Boolean Algebra & SOP Minimization',
    bookSource: 'Kenneth Rosen (Ch. 12: Boolean Algebra)',
    definitionAndTheorem:
      'In Boolean Algebra over {0, 1}, complement X′ swaps 0 and 1, product X·Y is AND, sum X + Y is OR. Canonical Sum-of-Products (SOP) expresses any Boolean function as a sum of minterms where the output is 1; adjacent minterms differing in one variable collapse using XY + XY′ = X.',
    paperSolvingSteps: [
      'List all 2ⁿ input combinations and compute the output column (0/1).',
      'Collect rows with output = 1 to write canonical minterms (SOP).',
      'Apply Absorption (X + XY = X) and Adjacency (XY + XY′ = X) to minimize.',
      'Verify the simplified SOP expression produces the same truth table.',
    ],
    examTip:
      'Remember the Boolean identity X + X′Y = X + Y — it appears frequently in 2- and 3-variable simplification questions.',
    keywords: ['boolean', 'sop', 'minterm', 'gate', 'simplify boolean'],
    workedExamples: [
      {
        id: 'ex-u1-bool-1',
        title: 'Simplify 3-Variable SOP Expression',
        problemStatement: "Simplify F(A, B, C) = A'B'C + A'BC + AB'C + ABC.",
        given: ["Boolean expression: A'B'C + A'BC + AB'C + ABC", 'Variables: A, B, C'],
        formula: "XY + XY' = X  and  X + X' = 1",
        steps: [
          {
            explanation: 'Factor C from all four minterms.',
            math: "F = C · (A'B' + A'B + AB' + AB)",
          },
          {
            explanation: "Group A' terms and A terms inside parentheses.",
            math: "F = C · [A'(B' + B) + A(B' + B)] = C · [A'·1 + A·1]",
          },
          {
            explanation: "Apply A' + A = 1 and identity law C·1 = C.",
            math: 'F = C · 1 = C',
          },
        ],
        conclusion: '∴ The simplified Boolean expression is F = C.',
        solverQuery: "A'B'C + A'BC + AB'C + ABC",
        targetTab: 'universal',
      },
      {
        id: 'ex-u1-bool-2',
        title: 'XOR Gate SOP Form',
        problemStatement: "Analyze A'B + AB' and construct its truth table.",
        given: ["F(A, B) = A'B + AB'"],
        formula: "A ⊕ B = A'B + AB'",
        steps: [
          {
            explanation: 'Evaluate both product terms on (0,0), (0,1), (1,0), (1,1).',
            math: '(0,0)→0,  (0,1)→1,  (1,0)→1,  (1,1)→0',
          },
          {
            explanation: 'Verify no two minterms differ by a single variable.',
            math: "Minterms m₁ (01) and m₂ (10) cannot combine further ⇒ F = A ⊕ B",
          },
        ],
        conclusion: "∴ A'B + AB' represents the Exclusive-OR (XOR) gate.",
        solverQuery: "A'B + AB'",
        targetTab: 'universal',
      },
    ],
  },

  // =========================================================================
  // UNIT II — LINEAR ALGEBRA FOR COMPUTER
  // =========================================================================
  {
    id: 'u2-matrix-ops',
    unit: 'unit2',
    unitLabel: 'Unit II — Linear Algebra for Computer',
    topicTitle: 'Matrix Operations & Transpose',
    bookSource: 'Gilbert Strang (Introduction to Linear Algebra, Ch. 2)',
    definitionAndTheorem:
      'Matrix Addition/Subtraction adds corresponding entries (A ± B)ᵢⱼ = Aᵢⱼ ± Bᵢⱼ for equal dimensions. Matrix Multiplication (AB)ᵢⱼ = Σₖ Aᵢₖ·Bₖⱼ requires cols(A) = rows(B) and is generally non-commutative (AB ≠ BA). Transpose (Aᵀ)ᵢⱼ = Aⱼᵢ satisfies (AB)ᵀ = BᵀAᵀ.',
    paperSolvingSteps: [
      'Check dimension compatibility before performing addition or multiplication.',
      'For A + B or A − B, combine entries at matching (i, j) positions.',
      'For A × B, multiply Row i of A dot Column j of B to compute entry (i, j).',
      'For Transpose Aᵀ, convert each row i of A into column i.',
    ],
    examTip:
      'Never multiply entry-by-entry when computing A × B; always use row-by-column dot products and remember (AB)ᵀ = BᵀAᵀ reverses order.',
    keywords: ['matrix addition', 'matrix subtraction', 'matrix multiplication', 'transpose'],
    workedExamples: [
      {
        id: 'ex-u2-ops-1',
        title: '2×2 Matrix Multiplication',
        problemStatement: 'Compute A × B for A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 5]].',
        given: ['A = [[1, 2], [3, 4]]  (2×2)', 'B = [[2, 0], [1, 5]]  (2×2)'],
        formula: '(AB)ᵢⱼ = Σ_{k=1}^2 Aᵢₖ·Bₖⱼ',
        steps: [
          {
            explanation: 'Compute Row 1 entries by pairing Row 1 of A with Columns 1 and 2 of B.',
            math: 'c₁₁ = 1(2) + 2(1) = 4,   c₁₂ = 1(0) + 2(5) = 10',
          },
          {
            explanation: 'Compute Row 2 entries by pairing Row 2 of A with Columns 1 and 2 of B.',
            math: 'c₂₁ = 3(2) + 4(1) = 10,   c₂₂ = 3(0) + 4(5) = 20',
          },
        ],
        conclusion: '∴ The product matrix is AB = [[4, 10], [10, 20]].',
        solverQuery: '[[1, 2], [3, 4]] * [[2, 0], [1, 5]]',
        targetTab: 'universal',
      },
      {
        id: 'ex-u2-ops-2',
        title: 'Matrix Transpose Verification',
        problemStatement: 'Find Aᵀ for A = [[2, 5], [-1, 3]].',
        given: ['A = [[2, 5], [-1, 3]]'],
        formula: '(Aᵀ)ᵢⱼ = Aⱼᵢ (interchange rows and columns)',
        steps: [
          {
            explanation: 'Write Row 1 [2, 5] as Column 1, and Row 2 [-1, 3] as Column 2.',
            math: 'Aᵀ = [[2, -1], [5, 3]]',
          },
        ],
        conclusion: '∴ The transpose matrix is Aᵀ = [[2, -1], [5, 3]].',
        targetTab: 'unit2',
      },
    ],
  },
  {
    id: 'u2-det-inverse',
    unit: 'unit2',
    unitLabel: 'Unit II — Linear Algebra for Computer',
    topicTitle: 'Determinant & Adjoint Inverse Method',
    bookSource: 'Gilbert Strang (Ch. 5: Determinants)',
    definitionAndTheorem:
      'For 2×2 matrix [[a, b], [c, d]], |A| = ad − bc. For 3×3 matrix, cofactor expansion along Row 1 is |A| = a₁₁M₁₁ − a₁₂M₁₂ + a₁₃M₁₃ where Cᵢⱼ = (−1)ⁱ⁺ʲMᵢⱼ. Matrix A is invertible iff |A| ≠ 0, with A⁻¹ = (1/|A|) · adj(A) where adj(A) = Cᵀ.',
    paperSolvingSteps: [
      'Compute the determinant |A| using cofactor expansion along Row 1.',
      'Check |A| ≠ 0 (if |A| = 0, A is singular and has no inverse).',
      'Compute all cofactors Cᵢⱼ = (−1)ⁱ⁺ʲMᵢⱼ to form the cofactor matrix C.',
      'Transpose C to get adj(A) = Cᵀ, then divide every entry by |A|.',
    ],
    examTip:
      'Don’t forget the alternating sign checkerboard (+ − + / − + − / + − +) when computing cofactors, and ALWAYS transpose C to get adj(A)!',
    keywords: ['determinant', 'inverse', 'adjugate', 'adjoint', 'cofactor', 'singular'],
    workedExamples: [
      {
        id: 'ex-u2-inv-1',
        title: '2×2 Matrix Inverse via Adjoint',
        problemStatement: 'Find the inverse of A = [[4, 7], [2, 6]].',
        given: ['Matrix A = [[4, 7], [2, 6]]'],
        formula: 'A⁻¹ = (1 / |A|) · [[d, −b], [−c, a]],   |A| = ad − bc',
        steps: [
          {
            explanation: 'Calculate determinant |A| = ad − bc.',
            math: '|A| = (4)(6) − (7)(2) = 24 − 14 = 10 ≠ 0',
          },
          {
            explanation: 'Form adj(A) by swapping diagonal (4, 6) and negating off-diagonals (7, 2).',
            math: 'adj(A) = [[6, -7], [-2, 4]]',
          },
          {
            explanation: 'Divide adj(A) by |A| = 10 and simplify fractions.',
            math: 'A⁻¹ = (1/10)[[6, -7], [-2, 4]] = [[3/5, -7/10], [-1/5, 2/5]]',
          },
        ],
        conclusion: '∴ The required inverse matrix is A⁻¹ = [[3/5, -7/10], [-1/5, 2/5]].',
        solverQuery: 'inv([[4, 7], [2, 6]])',
        targetTab: 'universal',
      },
      {
        id: 'ex-u2-inv-2',
        title: '3×3 Determinant by Cofactor Expansion',
        problemStatement: 'Evaluate the determinant of A = [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]].',
        given: ['Matrix A = [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]'],
        formula: '|A| = a₁₁M₁₁ − a₁₂M₁₂ + a₁₃M₁₃',
        steps: [
          {
            explanation: 'Compute 2×2 minors along Row 1.',
            math: 'M₁₁ = (−1)(2) − 2(1) = −4;  M₁₂ = (−3)(2) − 2(−2) = −2;  M₁₃ = (−3)(1) − (−1)(−2) = −5',
          },
          {
            explanation: 'Substitute into cofactor expansion.',
            math: '|A| = 2(−4) − 1(−2) + (−1)(−5) = −8 + 2 + 5 = −1',
          },
        ],
        conclusion: '∴ The determinant is |A| = −1 (Non-singular / Invertible).',
        solverQuery: 'det([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]])',
        targetTab: 'universal',
      },
    ],
  },
  {
    id: 'u2-rank',
    unit: 'unit2',
    unitLabel: 'Unit II — Linear Algebra for Computer',
    topicTitle: 'Matrix Rank via Row Echelon Form',
    bookSource: 'Gilbert Strang (Ch. 3: Vector Spaces & Subspaces)',
    definitionAndTheorem:
      'The Rank of a matrix A, denoted rank(A), equals the number of pivot positions (non-zero rows) in its Row Echelon Form (REF) obtained via elementary row operations. Elementary row operations preserve the row space and rank.',
    paperSolvingSteps: [
      'Select the leftmost non-zero column and swap rows if needed so the pivot is non-zero.',
      'Eliminate all entries below the pivot using Rᵢ ← Rᵢ − (Aᵢₖ / pivot)·Rₚ.',
      'Repeat on the submatrix below and to the right until staircase (REF) form is reached.',
      'Count the non-zero rows in REF to state rank(A).',
    ],
    examTip:
      'Stop as soon as you reach upper-triangular Row Echelon Form — you only need non-zero rows counted, not full diagonalization.',
    keywords: ['rank', 'echelon', 'ref', 'pivot'],
    workedExamples: [
      {
        id: 'ex-u2-rank-1',
        title: 'Rank of a Dependent 3×3 Matrix',
        problemStatement: 'Find the rank of A = [[1, 2, 3], [2, 4, 6], [1, 1, 2]].',
        given: ['Matrix A = [[1, 2, 3], [2, 4, 6], [1, 1, 2]]'],
        formula: 'rank(A) = Number of non-zero rows in Row Echelon Form (REF)',
        steps: [
          {
            explanation: 'Eliminate Column 1 entries below R₁ using R₂ ← R₂ − 2R₁ and R₃ ← R₃ − R₁.',
            math: 'R₂ becomes [0, 0, 0];  R₃ becomes [0, -1, -1]',
          },
          {
            explanation: 'Swap R₂ ↔ R₃ to move the zero row to the bottom.',
            math: 'REF = [[1, 2, 3], [0, -1, -1], [0, 0, 0]]',
          },
        ],
        conclusion: '∴ Since REF has 2 non-zero rows (pivots in Col 1 and Col 2), rank(A) = 2.',
        targetTab: 'unit2',
      },
      {
        id: 'ex-u2-rank-2',
        title: 'Full-Rank Invertible Matrix',
        problemStatement: 'Determine rank(A) for A = [[2, 1], [1, 3]].',
        given: ['A = [[2, 1], [1, 3]]'],
        formula: 'If det(A) ≠ 0 for an n×n matrix, rank(A) = n.',
        steps: [
          {
            explanation: 'Eliminate Row 2 below pivot 2 using R₂ ← R₂ − (1/2)R₁.',
            math: 'REF = [[2, 1], [0, 5/2]]',
          },
        ],
        conclusion: '∴ Both rows are non-zero in REF, so rank(A) = 2 (Full Rank).',
        targetTab: 'unit2',
      },
    ],
  },
  {
    id: 'u2-gaussian-cramer',
    unit: 'unit2',
    unitLabel: 'Unit II — Linear Algebra for Computer',
    topicTitle: "Gaussian Elimination & Cramer's Rule",
    bookSource: 'Gilbert Strang (Ch. 2: Solving Linear Equations)',
    definitionAndTheorem:
      "Gaussian Elimination reduces augmented matrix [A | B] to upper-triangular REF and solves unknowns via Back-Substitution. Alternatively, Cramer's Rule solves AX = B when D = |A| ≠ 0 via xᵢ = Dᵢ / D, where Dᵢ replaces Column i of A with vector B.",
    paperSolvingSteps: [
      'Write the system AX = B as augmented matrix [A | B] (or list D and Dᵢ for Cramer).',
      'Perform forward elimination on [A | B] to zero out entries below each pivot.',
      'Check consistency: row [0 … 0 | c] with c ≠ 0 means No Solution; 0 = 0 means Infinite Solutions.',
      'Solve from bottom row upward using back-substitution.',
    ],
    examTip:
      "Keep track of both sides of [A | B] during every row operation — forgetting to update the RHS column B is the #1 exam mistake!",
    keywords: ['gaussian', 'elimination', 'cramer', 'linear system', 'back-substitution', 'ax = b'],
    workedExamples: [
      {
        id: 'ex-u2-sys-1',
        title: "Solve 2×2 System via Cramer's Rule",
        problemStatement: 'Solve 2x + y = 5 and x − y = 1 using Cramer’s Rule.',
        given: ['Coefficient matrix A = [[2, 1], [1, -1]]', 'Constants vector B = [5, 1]'],
        formula: 'x = Dₓ / D,   y = Dᵧ / D   (where D = |A| ≠ 0)',
        steps: [
          {
            explanation: 'Compute main determinant D = |A|.',
            math: 'D = (2)(−1) − (1)(1) = −2 − 1 = −3',
          },
          {
            explanation: 'Replace Column 1 with B for Dₓ and Column 2 with B for Dᵧ.',
            math: 'Dₓ = det([[5, 1], [1, -1]]) = −5 − 1 = −6;   Dᵧ = det([[2, 5], [1, 1]]) = 2 − 5 = −3',
          },
          {
            explanation: 'Divide Dₓ and Dᵧ by D.',
            math: 'x = −6 / −3 = 2,   y = −3 / −3 = 1',
          },
        ],
        conclusion: '∴ The unique solution to the linear system is x = 2, y = 1.',
        solverQuery: 'cramer([[2, 1], [1, -1]], [5, 1])',
        targetTab: 'universal',
      },
      {
        id: 'ex-u2-sys-2',
        title: '3×3 System via Gaussian Elimination',
        problemStatement: 'Solve 2x + y − z = 8, −3x − y + 2z = −11, −2x + y + 2z = −3.',
        given: ['A = [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]', 'B = [8, -11, -3]'],
        formula: 'Forward Elimination on [A | B] ⇒ Back-Substitution',
        steps: [
          {
            explanation: 'Eliminate x from R₂ and R₃ using pivot 2 in R₁.',
            math: 'R₂ ← R₂ + (3/2)R₁ gives [0, 1/2, 1/2 | 1];  R₃ ← R₃ + R₁ gives [0, 2, 1 | 5]',
          },
          {
            explanation: 'Eliminate y from R₃ using R₃ ← R₃ − 4R₂.',
            math: 'R₃ becomes [0, 0, -1 | 1]  ⇒  −z = 1  ⇒  z = −1',
          },
          {
            explanation: 'Back-substitute z = −1 into R₂ and R₁.',
            math: '(1/2)y + (1/2)(−1) = 1 ⇒ y = 3;   2x + 3 − (−1) = 8 ⇒ x = 2',
          },
        ],
        conclusion: '∴ The solution is x = 2, y = 3, z = −1.',
        targetTab: 'unit2',
      },
    ],
  },
  {
    id: 'u2-eigen',
    unit: 'unit2',
    unitLabel: 'Unit II — Linear Algebra for Computer',
    topicTitle: '2×2 Eigenvalues & Eigenvectors',
    bookSource: 'Gilbert Strang (Ch. 6: Eigenvalues and Eigenvectors)',
    definitionAndTheorem:
      'A non-zero vector v is an eigenvector of square matrix A with eigenvalue λ if Av = λv, equivalently (A − λI)v = 0. Eigenvalues are roots of the characteristic polynomial det(A − λI) = λ² − tr(A)λ + det(A) = 0.',
    paperSolvingSteps: [
      'Compute trace tr(A) = a₁₁ + a₂₂ and determinant det(A) = a₁₁a₂₂ − a₁₂a₂₁.',
      'Form characteristic equation λ² − tr(A)λ + det(A) = 0 and solve for λ₁, λ₂.',
      'For each λᵢ, form matrix (A − λᵢI) and solve (A − λᵢI)v = 0.',
      'Normalize or choose clean integer components for each eigenvector vᵢ.',
    ],
    examTip:
      'Quick exam sanity check: the sum of your eigenvalues MUST equal tr(A), and their product MUST equal det(A)!',
    keywords: ['eigenvalue', 'eigenvector', 'characteristic', 'trace'],
    workedExamples: [
      {
        id: 'ex-u2-eig-1',
        title: 'Eigenvalues & Eigenvectors of 2×2 Matrix',
        problemStatement: 'Find the eigenvalues and eigenvectors of A = [[4, 1], [2, 3]].',
        given: ['Matrix A = [[4, 1], [2, 3]]'],
        formula: 'λ² − tr(A)λ + det(A) = 0,   (A − λI)v = 0',
        steps: [
          {
            explanation: 'Compute trace and determinant of A.',
            math: 'tr(A) = 4 + 3 = 7,   det(A) = 4(3) − 1(2) = 10',
          },
          {
            explanation: 'Solve characteristic quadratic λ² − 7λ + 10 = 0.',
            math: '(λ − 5)(λ − 2) = 0  ⇒  λ₁ = 5,  λ₂ = 2',
          },
          {
            explanation: 'Find eigenvector for λ₁ = 5 from (A − 5I)v = 0.',
            math: '[[-1, 1], [2, -2]]v = 0  ⇒  −x + y = 0  ⇒  v₁ = (1, 1)',
          },
          {
            explanation: 'Find eigenvector for λ₂ = 2 from (A − 2I)v = 0.',
            math: '[[2, 1], [2, 1]]v = 0  ⇒  2x + y = 0  ⇒  v₂ = (1, −2)',
          },
        ],
        conclusion: '∴ Eigenvalues are λ₁ = 5 with v₁ = (1, 1), and λ₂ = 2 with v₂ = (1, −2).',
        targetTab: 'unit2',
      },
      {
        id: 'ex-u2-eig-2',
        title: 'Symmetric Matrix Orthogonal Eigenvectors',
        problemStatement: 'Find eigenvalues and eigenvectors of A = [[2, 1], [1, 2]].',
        given: ['Symmetric matrix A = [[2, 1], [1, 2]]'],
        formula: 'det(A − λI) = (2 − λ)² − 1 = 0',
        steps: [
          {
            explanation: 'Expand characteristic equation and factor.',
            math: 'λ² − 4λ + 3 = 0  ⇒  (λ − 3)(λ − 1) = 0  ⇒  λ₁ = 3, λ₂ = 1',
          },
          {
            explanation: 'Solve (A − 3I)v = 0 and (A − I)v = 0.',
            math: 'For λ₁ = 3: v₁ = (1, 1);   For λ₂ = 1: v₂ = (1, −1) (Notice v₁·v₂ = 0!)',
          },
        ],
        conclusion: '∴ λ₁ = 3, v₁ = (1, 1) and λ₂ = 1, v₂ = (1, −1).',
        targetTab: 'unit2',
      },
    ],
  },

  // =========================================================================
  // UNIT III — COMBINATORICS & RECURSION
  // =========================================================================
  {
    id: 'u3-counting-principles',
    unit: 'unit3',
    unitLabel: 'Unit III — Combinatorics & Recursion',
    topicTitle: 'Counting Principles, Circular & Repetition Permutations',
    bookSource: 'Kenneth Rosen (Ch. 6: Counting)',
    definitionAndTheorem:
      'Product Rule: sequential choices multiply (n₁ × n₂ × …). Sum Rule: disjoint choices add (n₁ + n₂). Circular permutation of n distinct items around a circle is (n − 1)!. With repetition: nʳ strings of length r; multiset with identical repeats r₁, r₂, … gives n! / (r₁!·r₂!·…).',
    paperSolvingSteps: [
      'Decide if choices are sequential (multiply) or mutually exclusive (add).',
      'Check if objects sit in a circle (use (n − 1)!) or a line.',
      'Check if items repeat or are indistinguishable (use nʳ or multiset n! / Π rᵢ!).',
      'Simplify factorial ratios before multiplying large numbers.',
    ],
    examTip:
      'In multiset word permutations like MISSISSIPPI, ALWAYS sum your repetition counts plus unique letters (1 + 4 + 4 + 2 = 11) to verify you didn’t miss a letter!',
    keywords: ['circular', 'repetition', 'multiset', 'counting', 'product rule', 'sum rule'],
    workedExamples: [
      {
        id: 'ex-u3-cnt-1',
        title: 'Circular Seating Permutation',
        problemStatement: 'In how many ways can 6 students sit around a round table?',
        given: ['Number of distinct students n = 6', 'Arrangement: Circular (rotations equivalent)'],
        formula: 'P_circular(n) = (n − 1)!',
        steps: [
          {
            explanation: 'Fix 1 student as the reference seat to remove rotational symmetry.',
            math: 'Remaining positions = 6 − 1 = 5',
          },
          {
            explanation: 'Arrange the remaining 5 students linearly.',
            math: '5! = 5 × 4 × 3 × 2 × 1 = 120',
          },
        ],
        conclusion: '∴ There are 120 distinct circular seating arrangements.',
        targetTab: 'unit3',
      },
      {
        id: 'ex-u3-cnt-2',
        title: 'Multiset Permutation (MISSISSIPPI)',
        problemStatement: 'How many distinct arrangements exist of the letters in MISSISSIPPI?',
        given: ['Total letters n = 11', 'Repeats: I occurs 4 times, S occurs 4 times, P occurs 2 times, M occurs 1 time'],
        formula: 'n! / (r₁! · r₂! · … · rₖ!)',
        steps: [
          {
            explanation: 'Substitute n = 11 and repetition factorials.',
            math: '11! / (4! · 4! · 2! · 1!) = 39916800 / (24 × 24 × 2)',
          },
          {
            explanation: 'Compute denominator 1152 and divide.',
            math: '39916800 / 1152 = 34650',
          },
        ],
        conclusion: '∴ There are 34,650 distinct permutations of MISSISSIPPI.',
        targetTab: 'unit3',
      },
    ],
  },
  {
    id: 'u3-perm-comb-binomial',
    unit: 'unit3',
    unitLabel: 'Unit III — Combinatorics & Recursion',
    topicTitle: 'Permutations (nPr), Combinations (nCr) & Binomial Theorem',
    bookSource: 'Kenneth Rosen / MIT Math for CS',
    definitionAndTheorem:
      'When order matters (arrangements), ⁿPᵣ = n! / (n − r)!. When order does NOT matter (committees/subsets), ⁿCᵣ = n! / (r!(n − r)!). Binomial Theorem expands (x + y)ⁿ = Σ_{k=0}^n ⁿCₖ · xⁿ⁻ᵏ · yᵏ.',
    paperSolvingSteps: [
      'Determine whether order matters (use nPr) or order does not matter (use nCr).',
      'Write the factorial formula and cancel the larger denominator factorial.',
      'For (a + b)ⁿ, compute binomial coefficients ⁿCₖ for k = 0 to n.',
      'Multiply each ⁿCₖ by descending powers of a and ascending powers of b.',
    ],
    examTip:
      'Use symmetry ⁿCᵣ = ⁿC_{n−r} to save time: e.g., ¹⁰C₈ = ¹⁰C₂ = (10 × 9) / 2 = 45!',
    keywords: ['permutation', 'combination', 'npr', 'ncr', 'binomial', 'factorial'],
    workedExamples: [
      {
        id: 'ex-u3-pc-1',
        title: 'Choose a 3-Member Committee from 8 Students',
        problemStatement: 'Compute ⁸C₃ (number of 3-person committees from 8 students).',
        given: ['Total students n = 8', 'Committee size r = 3 (order does not matter)'],
        formula: 'ⁿCᵣ = n! / (r! · (n − r)!)',
        steps: [
          {
            explanation: 'Substitute n = 8 and r = 3, canceling 5! from numerator and denominator.',
            math: '⁸C₃ = 8! / (3! · 5!) = (8 × 7 × 6) / (3 × 2 × 1)',
          },
          {
            explanation: 'Simplify 3 × 2 × 1 = 6 with 6 in numerator.',
            math: '⁸C₃ = 8 × 7 = 56',
          },
        ],
        conclusion: '∴ There are 56 different 3-member committees possible.',
        solverQuery: '8C3',
        targetTab: 'universal',
      },
      {
        id: 'ex-u3-pc-2',
        title: 'Binomial Expansion of (2x − 3)³',
        problemStatement: 'Expand (2x − 3)³ using the Binomial Theorem.',
        given: ['a = 2x,  b = −3,  n = 3'],
        formula: '(a + b)³ = ³C₀a³ + ³C₁a²b + ³C₂ab² + ³C₃b³',
        steps: [
          {
            explanation: 'Write binomial coefficients [1, 3, 3, 1] and substitute a = 2x, b = −3.',
            math: '1(2x)³ + 3(2x)²(−3) + 3(2x)(−3)² + 1(−3)³',
          },
          {
            explanation: 'Evaluate each term carefully.',
            math: '8x³ + 3(4x²)(−3) + 3(2x)(9) − 27 = 8x³ − 36x² + 54x − 27',
          },
        ],
        conclusion: '∴ (2x − 3)³ = 8x³ − 36x² + 54x − 27.',
        solverQuery: 'expand((2x - 3)^3)',
        targetTab: 'universal',
      },
    ],
  },
  {
    id: 'u3-pigeonhole',
    unit: 'unit3',
    unitLabel: 'Unit III — Combinatorics & Recursion',
    topicTitle: 'Pigeonhole Principle (Basic & Generalized)',
    bookSource: 'Kenneth Rosen (Sec. 6.2) / MIT Math for CS',
    definitionAndTheorem:
      'Basic Pigeonhole Principle: If k + 1 or more objects (pigeons) are placed into k boxes (pigeonholes), then at least one box contains two or more objects. Generalized Form: If N objects are placed into k boxes, at least one box contains at least ⌈N / k⌉ objects.',
    paperSolvingSteps: [
      'Identify what represents the "pigeons" (N objects) and what represents the "pigeonholes" (k boxes).',
      'Compute ⌈N / k⌉ using ceiling division.',
      'To guarantee at least m objects in one box, find minimum N = k(m − 1) + 1.',
    ],
    examTip:
      'For "how many items must we pick to guarantee a pair" problems, imagine the worst-case scenario (1 of each box) and add +1!',
    keywords: ['pigeonhole', 'ceiling', 'worst case', 'guarantee'],
    workedExamples: [
      {
        id: 'ex-u3-php-1',
        title: 'Generalized Pigeonhole Birthday Month',
        problemStatement: 'What is the minimum number of students in a class to guarantee at least 4 share a birth month?',
        given: ['Number of boxes (months) k = 12', 'Required minimum in one box m = 4'],
        formula: 'N_min = k(m − 1) + 1  ⇔  ⌈N / k⌉ ≥ m',
        steps: [
          {
            explanation: 'Worst case puts (4 − 1) = 3 students in each of the 12 months.',
            math: 'Worst-case total = 12 × 3 = 36 students',
          },
          {
            explanation: 'Add 1 more student to force at least one month to reach 4.',
            math: 'N_min = 36 + 1 = 37  (Verify: ⌈37 / 12⌉ = ⌈3.083⌉ = 4)',
          },
        ],
        conclusion: '∴ At least 37 students are required to guarantee 4 share a birth month.',
        targetTab: 'unit3',
      },
      {
        id: 'ex-u3-php-2',
        title: 'Minimum Socks Picked in the Dark',
        problemStatement: 'A drawer has 10 black and 12 white socks. How many must you pick to guarantee a matching pair?',
        given: ['Colors (boxes) k = 2 (Black, White)', 'Target match m = 2'],
        formula: 'N_min = k(m − 1) + 1',
        steps: [
          {
            explanation: 'Worst case draws 1 black and 1 white sock (2 socks, no pair).',
            math: 'k(m − 1) = 2(2 − 1) = 2',
          },
          {
            explanation: 'The 3rd sock must match one of the two colors.',
            math: 'N_min = 2 + 1 = 3',
          },
        ],
        conclusion: '∴ Picking 3 socks guarantees at least one matching pair.',
        targetTab: 'unit3',
      },
    ],
  },
  {
    id: 'u3-recurrence',
    unit: 'unit3',
    unitLabel: 'Unit III — Combinatorics & Recursion',
    topicTitle: 'Linear Homogeneous Recurrence Relations',
    bookSource: 'Kenneth Rosen (Ch. 8: Advanced Counting Techniques)',
    definitionAndTheorem:
      'A linear homogeneous recurrence of order 2, aₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂, has characteristic equation r² − c₁r − c₂ = 0. If roots r₁ ≠ r₂ are distinct, the closed form is aₙ = A·r₁ⁿ + B·r₂ⁿ; if r₁ = r₂ = r, aₙ = (A + B·n)·rⁿ. Constants A, B are solved from initial conditions a₀, a₁.',
    paperSolvingSteps: [
      'Write the recurrence in standard form aₙ − c₁aₙ₋₁ − c₂aₙ₋₂ = 0.',
      'Replace aₙ₋ₖ with r^(2−k) to obtain characteristic equation r² − c₁r − c₂ = 0.',
      'Solve for roots r₁, r₂ and write general solution (distinct vs repeated root).',
      'Plug in a₀ and a₁ to solve for A and B.',
    ],
    examTip:
      'Always check your closed-form formula against a₂ computed directly from the recurrence relation to be 100% certain A and B are right!',
    keywords: ['recurrence', 'fibonacci', 'characteristic roots', 'homogeneous', 'recursion'],
    workedExamples: [
      {
        id: 'ex-u3-rec-1',
        title: 'Solve 2nd-Order Recurrence with Distinct Roots',
        problemStatement: 'Solve aₙ = 5aₙ₋₁ − 6aₙ₋₂ with initial values a₀ = 1, a₁ = 4.',
        given: ['c₁ = 5,  c₂ = −6', 'Initial terms: a₀ = 1,  a₁ = 4'],
        formula: 'r² − 5r + 6 = 0  ⇒  aₙ = A·r₁ⁿ + B·r₂ⁿ',
        steps: [
          {
            explanation: 'Factor the characteristic quadratic.',
            math: 'r² − 5r + 6 = (r − 2)(r − 3) = 0  ⇒  r₁ = 2, r₂ = 3',
          },
          {
            explanation: 'Use a₀ = 1 and a₁ = 4 to solve A + B = 1 and 2A + 3B = 4.',
            math: 'Subtracting 2(A + B = 1) gives B = 2, and A = 1 − 2 = −1',
          },
          {
            explanation: 'Verify at n = 2: recurrence gives 5(4) − 6(1) = 14; formula gives −(2)² + 2(3)² = −4 + 18 = 14.',
            math: 'aₙ = −2ⁿ + 2·3ⁿ',
          },
        ],
        conclusion: '∴ The closed-form solution is aₙ = 2·3ⁿ − 2ⁿ.',
        targetTab: 'unit3',
      },
      {
        id: 'ex-u3-rec-2',
        title: 'Generate Fibonacci Recurrence Terms',
        problemStatement: 'Compute terms a₀ through a₆ for aₙ = aₙ₋₁ + aₙ₋₂ with a₀ = 0, a₁ = 1.',
        given: ['c₁ = 1,  c₂ = 1', 'a₀ = 0,  a₁ = 1'],
        formula: 'r² − r − 1 = 0  ⇒  r = (1 ± √5) / 2',
        steps: [
          {
            explanation: 'Compute each term iteratively by adding the previous two.',
            math: 'a₂ = 1,  a₃ = 2,  a₄ = 3,  a₅ = 5,  a₆ = 8',
          },
        ],
        conclusion: '∴ The Fibonacci sequence up to n = 6 is 0, 1, 1, 2, 3, 5, 8.',
        targetTab: 'unit3',
      },
    ],
  },

  // =========================================================================
  // UNIT IV — GRAPH THEORY FOR COMPUTER APPLICATIONS
  // =========================================================================
  {
    id: 'u4-adj-matrix',
    unit: 'unit4',
    unitLabel: 'Unit IV — Graph Theory',
    topicTitle: 'Graph Representation & Adjacency Matrix',
    bookSource: 'Kenneth Rosen (Ch. 10) / MIT Math for CS',
    definitionAndTheorem:
      'For graph G = (V, E) with |V| = n vertices ordered v₁…vₙ, the Adjacency Matrix A is an n×n matrix where Aᵢⱼ = 1 (or edge weight w) if edge (vᵢ, vⱼ) ∈ E, else 0. For simple undirected graphs, A is symmetric (A = Aᵀ) with zeros on the main diagonal.',
    paperSolvingSteps: [
      'List and order the vertex set V = {v₁, v₂, …, vₙ}.',
      'Create an n×n grid labeled with V along rows and columns.',
      'For each edge (u, v), set A[u][v] = 1 (or w); for undirected graphs also set A[v][u] = 1.',
      'Fill all remaining entries with 0.',
    ],
    examTip:
      'For an undirected graph, the sum of entries in Row i equals the degree deg(vᵢ), and your matrix MUST be symmetric across the diagonal!',
    keywords: ['adjacency matrix', 'graph representation', 'cycle detection', 'acyclic'],
    workedExamples: [
      {
        id: 'ex-u4-adj-1',
        title: 'Undirected Graph Adjacency Matrix & Cycle',
        problemStatement: 'Construct the adjacency matrix for V = {A, B, C, D} with edges A-B, B-C, C-A, C-D.',
        given: ['V = {A, B, C, D}', 'Undirected edges: {A,B}, {B,C}, {C,A}, {C,D}'],
        formula: 'A[i][j] = 1 if {vᵢ, vⱼ} ∈ E, else 0',
        steps: [
          {
            explanation: 'Fill symmetric entries for edges A-B, B-C, A-C, C-D.',
            math: 'Row A: [0,1,1,0], Row B: [1,0,1,0], Row C: [1,1,0,1], Row D: [0,0,1,0]',
          },
          {
            explanation: 'Detect back-edge cycle A → B → C → A.',
            math: 'Cycle found: A → B → C → A',
          },
        ],
        conclusion: '∴ The 4×4 symmetric adjacency matrix is constructed and contains cycle A → B → C → A.',
        targetTab: 'unit4',
      },
      {
        id: 'ex-u4-adj-2',
        title: 'Directed Acyclic Graph (DAG) Matrix',
        problemStatement: 'Build adjacency matrix for directed edges A→B, A→C, B→D, C→D.',
        given: ['V = {A, B, C, D}', 'Directed edges: (A,B), (A,C), (B,D), (C,D)'],
        formula: 'A[i][j] = 1 only in direction i → j',
        steps: [
          {
            explanation: 'Set directed entries row by row.',
            math: 'Row A: [0,1,1,0], Row B: [0,0,0,1], Row C: [0,0,0,1], Row D: [0,0,0,0]',
          },
        ],
        conclusion: '∴ All edges move forward with no back-edges; the graph is a DAG (Acyclic).',
        targetTab: 'unit4',
      },
    ],
  },
  {
    id: 'u4-degrees-handshaking',
    unit: 'unit4',
    unitLabel: 'Unit IV — Graph Theory',
    topicTitle: 'Vertex Degree & Handshaking Theorem',
    bookSource: 'Kenneth Rosen / MIT Math for CS',
    definitionAndTheorem:
      'Handshaking Theorem: In any undirected graph G = (V, E), Σ_{v ∈ V} deg(v) = 2|E|. Corollary: Every undirected graph has an EVEN number of vertices of odd degree. In directed graphs, Σ deg⁺(v) = Σ deg⁻(v) = |E|.',
    paperSolvingSteps: [
      'Count edges incident on each vertex v (a self-loop contributes +2 to degree).',
      'For directed graphs, count incoming arrows (in-degree deg⁻) and outgoing arrows (out-degree deg⁺).',
      'Sum all vertex degrees and verify Σ deg(v) = 2|E|.',
      'Count how many vertices have odd degree (must be even!).',
    ],
    examTip:
      'If a question asks "Can a graph have 5 vertices of degree 3?", immediately multiply 5 × 3 = 15 (odd) — since 2|E| is always even, answer NO by the Handshaking Theorem!',
    keywords: ['handshaking', 'degree', 'in-degree', 'out-degree', 'odd degree'],
    workedExamples: [
      {
        id: 'ex-u4-deg-1',
        title: 'Verify Handshaking Theorem on 5-Vertex Graph',
        problemStatement: 'Verify Σ deg(v) = 2|E| for V = {A,B,C,D,E} and edges A-B, A-C, B-C, B-D, C-E.',
        given: ['|V| = 5 vertices', '|E| = 5 undirected edges'],
        formula: 'Σ_{v ∈ V} deg(v) = 2|E|',
        steps: [
          {
            explanation: 'Count degrees of each vertex.',
            math: 'deg(A)=2, deg(B)=3, deg(C)=3, deg(D)=1, deg(E)=1',
          },
          {
            explanation: 'Sum all degrees and compare with 2|E|.',
            math: 'Σ deg(v) = 2 + 3 + 3 + 1 + 1 = 10 = 2(5) = 2|E|',
          },
        ],
        conclusion: '∴ Σ deg(v) = 10 = 2|E| holds, with 4 odd-degree vertices (even count).',
        targetTab: 'unit4',
      },
      {
        id: 'ex-u4-deg-2',
        title: 'Directed Graph In-Degree & Out-Degree Balance',
        problemStatement: 'Verify in-degree and out-degree sums for A→B, B→C, C→A, A→D.',
        given: ['Directed graph with |E| = 4 edges'],
        formula: 'Σ deg⁺(v) = Σ deg⁻(v) = |E|',
        steps: [
          {
            explanation: 'Compute (in, out) for each vertex.',
            math: 'A:(1,2), B:(1,1), C:(1,1), D:(1,0)',
          },
          {
            explanation: 'Sum in-degrees and out-degrees.',
            math: 'Σ deg⁻ = 4 = |E| and Σ deg⁺ = 4 = |E|',
          },
        ],
        conclusion: '∴ Both total in-degree and total out-degree equal |E| = 4.',
        targetTab: 'unit4',
      },
    ],
  },
  {
    id: 'u4-euler-hamilton',
    unit: 'unit4',
    unitLabel: 'Unit IV — Graph Theory',
    topicTitle: 'Euler & Hamiltonian Paths / Cycles',
    bookSource: 'Kenneth Rosen (Sec. 10.5)',
    definitionAndTheorem:
      'An Euler Circuit visits every EDGE once and returns to start: exists in a connected graph iff every vertex has EVEN degree. An Euler Path exists iff exactly 0 or 2 vertices have odd degree. A Hamiltonian Cycle visits every VERTEX exactly once (Dirac’s Theorem: sufficient if deg(v) ≥ n/2 for n ≥ 3).',
    paperSolvingSteps: [
      'Check if the graph is connected.',
      'For Euler Path/Circuit, compute degree of every vertex and count odd-degree vertices.',
      '0 odd vertices ⇒ Euler Circuit; 2 odd vertices ⇒ Euler Path (starts/ends at odd vertices).',
      'For Hamiltonian Cycle, check vertex-visiting path without repeating intermediate vertices.',
    ],
    examTip:
      'Memory trick: Euler = Edges (starts with E), Hamiltonian = Vertices (must visit every vertex once without skipping).',
    keywords: ['euler', 'eulerian', 'hamilton', 'hamiltonian'],
    workedExamples: [
      {
        id: 'ex-u4-eul-1',
        title: 'Determine Euler Path vs Circuit',
        problemStatement: 'Does V = {A,B,C,D} with edges A-B, B-C, C-D, D-A, A-C have an Euler circuit or path?',
        given: ['Vertices: A, B, C, D', 'Edges: 5'],
        formula: '0 odd vertices ⇒ Euler Circuit;  2 odd vertices ⇒ Euler Path',
        steps: [
          {
            explanation: 'Compute vertex degrees.',
            math: 'deg(A) = 3 (odd), deg(B) = 2, deg(C) = 3 (odd), deg(D) = 2',
          },
          {
            explanation: 'Count odd-degree vertices: A and C (2 odd vertices).',
            math: 'Path starting at A, ending at C: A → B → C → D → A → C',
          },
        ],
        conclusion: '∴ The graph has no Euler Circuit, but has an Euler Path between A and C.',
        targetTab: 'unit4',
      },
      {
        id: 'ex-u4-eul-2',
        title: 'Euler Circuit on K₅ Complete Graph',
        problemStatement: 'Show that complete graph K₅ has an Euler Circuit.',
        given: ['Complete graph K₅ with n = 5 vertices'],
        formula: 'In Kₙ, every vertex has degree n − 1',
        steps: [
          {
            explanation: 'Compute degree of each vertex in K₅.',
            math: 'deg(v) = 5 − 1 = 4 (Even) for all 5 vertices',
          },
        ],
        conclusion: '∴ Because K₅ is connected and has 0 odd-degree vertices, it has an Euler Circuit.',
        targetTab: 'unit4',
      },
    ],
  },
  {
    id: 'u4-bfs-dfs-dijkstra',
    unit: 'unit4',
    unitLabel: 'Unit IV — Graph Theory',
    topicTitle: "BFS (Queue), DFS (Stack) & Dijkstra's Algorithm",
    bookSource: 'MIT Math for CS / CLRS Algorithms',
    definitionAndTheorem:
      "Breadth-First Search (BFS) uses a FIFO Queue to explore vertices level-by-level and finds unweighted shortest paths. Depth-First Search (DFS) uses a LIFO Stack (or recursion) to explore as deep as possible before backtracking. Dijkstra's Algorithm finds shortest weighted paths for non-negative weights via greedy relaxation d[v] = min(d[v], d[u] + w(u,v)).",
    paperSolvingSteps: [
      'Initialize Queue (BFS) or Stack (DFS) with start vertex and mark visited.',
      'At each step, Dequeue (BFS) or Pop (DFS) the current vertex.',
      'Insert all unvisited neighbors in alphabetical/list order and update trace table.',
      'For Dijkstra, pick the unvisited vertex with smallest d[u] and relax outgoing edges.',
    ],
    examTip:
      'In BFS, mark a neighbor as discovered the moment you ENQUEUE it — otherwise the same vertex gets pushed multiple times!',
    keywords: ['bfs', 'dfs', 'queue', 'stack', 'traversal', 'dijkstra', 'shortest path'],
    workedExamples: [
      {
        id: 'ex-u4-trv-1',
        title: 'BFS Queue Trace from Vertex A',
        problemStatement: 'Perform BFS starting at A on edges A-B, A-C, B-D, C-E, D-E.',
        given: ['Start vertex: A', 'Adjacency: A:[B,C], B:[A,D], C:[A,E], D:[B,E], E:[C,D]'],
        formula: 'FIFO Queue: Dequeue front u, enqueue undiscovered neighbors',
        steps: [
          {
            explanation: 'Step 0–1: Enqueue A; dequeue A and enqueue B, C.',
            math: 'Visited: A  |  Queue: [B, C]',
          },
          {
            explanation: 'Step 2–3: Dequeue B (enqueue D); dequeue C (enqueue E).',
            math: 'Visited: A → B → C  |  Queue: [D, E]',
          },
          {
            explanation: 'Step 4–5: Dequeue D and E (all neighbors already discovered).',
            math: 'BFS Order = A → B → C → D → E',
          },
        ],
        conclusion: '∴ The BFS level-order traversal from A is A → B → C → D → E.',
        targetTab: 'unit4',
      },
      {
        id: 'ex-u4-trv-2',
        title: "Dijkstra's Weighted Shortest Path",
        problemStatement: 'Find shortest path from A to D with A-B:2, A-C:5, B-C:1, B-D:4, C-D:1.',
        given: ['Source = A, Target = D', 'Weights: A-B=2, A-C=5, B-C=1, B-D=4, C-D=1'],
        formula: 'd[v] = min(d[v], d[u] + w(u, v))',
        steps: [
          {
            explanation: 'From A(0), update d[B]=2, d[C]=5, d[D]=∞.',
            math: 'Pick B (min=2): relax B→C gives 2+1=3 < 5; B→D gives 2+4=6',
          },
          {
            explanation: 'Pick C (min=3): relax C→D gives 3+1=4 < 6.',
            math: 'd[D] = 4 via path A → B → C → D',
          },
        ],
        conclusion: '∴ Shortest weighted path is A → B → C → D with total weight 4.',
        targetTab: 'unit4',
      },
    ],
  },

  // =========================================================================
  // UNIT V — VECTOR & VECTOR SPACE
  // =========================================================================
  {
    id: 'u5-vectors-proj',
    unit: 'unit5',
    unitLabel: 'Unit V — Vector & Vector Space',
    topicTitle: '2D/3D Vector Operations & Orthogonal Projection',
    bookSource: 'Gilbert Strang (Ch. 1: Vectors)',
    definitionAndTheorem:
      'For vector a = (a₁, a₂, a₃), Euclidean norm is ‖a‖ = √(a₁² + a₂² + a₃²) and unit vector is â = a / ‖a‖. The vector projection of a onto non-zero vector b is proj_b(a) = ((a·b) / ‖b‖²) · b.',
    paperSolvingSteps: [
      'Write vectors a and b in component form (a₁, a₂, a₃).',
      'Compute magnitudes ‖a‖ and ‖b‖ using sum of squares.',
      'Compute dot product a·b = Σ aᵢbᵢ.',
      'Substitute into proj_b(a) = ((a·b)/‖b‖²)·b and simplify components.',
    ],
    examTip:
      'Check the denominator of proj_b(a): it divides by ‖b‖² (which is b·b, WITHOUT the square root), NOT ‖b‖.',
    keywords: ['vector', 'magnitude', 'unit vector', 'projection', 'norm'],
    workedExamples: [
      {
        id: 'ex-u5-vec-1',
        title: 'Unit Vector & Vector Projection',
        problemStatement: 'Find the projection of a = (3, 4, 0) onto b = (1, 0, 0) and the unit vector â.',
        given: ['a = (3, 4, 0)', 'b = (1, 0, 0)'],
        formula: 'â = a / ‖a‖,   proj_b(a) = ((a·b) / ‖b‖²) · b',
        steps: [
          {
            explanation: 'Compute ‖a‖ and unit vector â.',
            math: '‖a‖ = √(3² + 4² + 0²) = √25 = 5  ⇒  â = (3/5, 4/5, 0)',
          },
          {
            explanation: 'Compute a·b and ‖b‖², then project.',
            math: 'a·b = 3(1) + 0 + 0 = 3,  ‖b‖² = 1  ⇒  proj_b(a) = (3/1)(1, 0, 0) = (3, 0, 0)',
          },
        ],
        conclusion: '∴ â = (3/5, 4/5, 0) and proj_b(a) = (3, 0, 0).',
        targetTab: 'unit5',
      },
      {
        id: 'ex-u5-vec-2',
        title: 'Angle Between Two 2D Vectors',
        problemStatement: 'Find the angle θ between u = (1, √3) and v = (1, 0).',
        given: ['u = (1, √3)', 'v = (1, 0)'],
        formula: 'cos θ = (u · v) / (‖u‖ · ‖v‖)',
        steps: [
          {
            explanation: 'Compute dot product and magnitudes.',
            math: 'u·v = 1(1) + √3(0) = 1;  ‖u‖ = √(1 + 3) = 2;  ‖v‖ = 1',
          },
          {
            explanation: 'Solve for θ = arccos(1/2).',
            math: 'cos θ = 1 / (2·1) = 1/2  ⇒  θ = 60°',
          },
        ],
        conclusion: '∴ The angle between u and v is 60° (π/3 rad).',
        targetTab: 'unit5',
      },
    ],
  },
  {
    id: 'u5-dot-cross',
    unit: 'unit5',
    unitLabel: 'Unit V — Vector & Vector Space',
    topicTitle: 'Dot Product & Cross Product',
    bookSource: 'Gilbert Strang / Engineering Vector Calculus',
    definitionAndTheorem:
      'Dot product a·b = Σ aᵢbᵢ equals 0 iff a ⊥ b (orthogonal). Cross product in ℝ³ is a × b = |î  ĵ  k̂; a₁ a₂ a₃; b₁ b₂ b₃|, producing a vector perpendicular to both a and b with magnitude ‖a × b‖ = Area of parallelogram spanned by a and b.',
    paperSolvingSteps: [
      'For Dot Product, multiply matching components and add.',
      'For Cross Product, write the 3×3 determinant with î, ĵ, k̂ in Row 1.',
      'Expand carefully with the minus sign on the ĵ component.',
      'Take ‖a × b‖ for parallelogram area (and ½‖a × b‖ for triangle area).',
    ],
    examTip:
      'Cross product is anti-commutative (a × b = −(b × a)) and ONLY defined as a 3D vector in ℝ³!',
    keywords: ['dot product', 'cross product', 'parallelogram area', 'perpendicular'],
    workedExamples: [
      {
        id: 'ex-u5-dc-1',
        title: '3D Cross Product & Parallelogram Area',
        problemStatement: 'Compute u × v and area of parallelogram for u = (2, 3, 4) and v = (5, 6, 7).',
        given: ['u = (2, 3, 4)', 'v = (5, 6, 7)'],
        formula: 'u × v = (u₂v₃ − u₃v₂)î − (u₁v₃ − u₃v₁)ĵ + (u₁v₂ − u₂v₁)k̂',
        steps: [
          {
            explanation: 'Evaluate î, ĵ, and k̂ components.',
            math: 'î: 3(7) − 4(6) = −3;  ĵ: −(2(7) − 4(5)) = +6;  k̂: 2(6) − 3(5) = −3',
          },
          {
            explanation: 'Compute magnitude ‖u × v‖ for parallelogram area.',
            math: '‖u × v‖ = √((−3)² + 6² + (−3)²) = √54 ≈ 7.3485',
          },
        ],
        conclusion: '∴ u × v = (−3, 6, −3) and parallelogram area = √54 ≈ 7.3485.',
        solverQuery: 'cross([2, 3, 4], [5, 6, 7])',
        targetTab: 'universal',
      },
      {
        id: 'ex-u5-dc-2',
        title: 'Orthogonality Check via Dot Product',
        problemStatement: 'Verify whether a = (2, -1, 3) and b = (1, 5, 1) are orthogonal.',
        given: ['a = (2, -1, 3)', 'b = (1, 5, 1)'],
        formula: 'a ⊥ b  ⇔  a · b = 0',
        steps: [
          {
            explanation: 'Multiply corresponding components and sum.',
            math: 'a · b = 2(1) + (−1)(5) + 3(1) = 2 − 5 + 3 = 0',
          },
        ],
        conclusion: '∴ Since a · b = 0, vectors a and b are orthogonal (θ = 90°).',
        targetTab: 'unit5',
      },
    ],
  },
  {
    id: 'u5-triple-product',
    unit: 'unit5',
    unitLabel: 'Unit V — Vector & Vector Space',
    topicTitle: 'Scalar & Vector Triple Products',
    bookSource: 'Vector Algebra (FWU BCAM112 Unit V)',
    definitionAndTheorem:
      'Scalar Triple Product [a b c] = a · (b × c) equals the 3×3 determinant with rows a, b, c; |[a b c]| is the volume of the parallelepiped, and [a b c] = 0 iff a, b, c are Coplanar. Vector Triple Product satisfies the BAC-CAB identity: a × (b × c) = (a·c)b − (a·b)c.',
    paperSolvingSteps: [
      'Compute b × c first (or form 3×3 determinant of a, b, c).',
      'Take dot product a · (b × c) to find Scalar Triple Product [a b c].',
      'Check if [a b c] = 0 (Coplanar) or take |[a b c]| for volume.',
      'For Vector Triple Product, evaluate a × (b × c) or verify using (a·c)b − (a·b)c.',
    ],
    examTip:
      'Remember the BAC-CAB rule: a × (b × c) = b(a·c) − c(a·b). Notice that the outer cross product lies in the plane of b and c!',
    keywords: ['scalar triple', 'vector triple', 'coplanar', 'parallelepiped', 'bac-cab'],
    workedExamples: [
      {
        id: 'ex-u5-tp-1',
        title: 'Scalar & Vector Triple Products of 3D Vectors',
        problemStatement: 'Find [a b c] and a × (b × c) for a = (2, -1, 3), b = (1, 4, -2), c = (3, 2, 1).',
        given: ['a = (2, -1, 3)', 'b = (1, 4, -2)', 'c = (3, 2, 1)'],
        formula: '[a b c] = a · (b × c);   a × (b × c) = (a·c)b − (a·b)c',
        steps: [
          {
            explanation: 'Compute b × c = (4(1)−(−2)(2), (−2)(3)−1(1), 1(2)−4(3)).',
            math: 'b × c = (8, −7, −10)',
          },
          {
            explanation: 'Compute Scalar Triple Product [a b c] = a · (b × c).',
            math: '[a b c] = 2(8) + (−1)(−7) + 3(−10) = 16 + 7 − 30 = −7  ⇒  Volume = 7 (Non-coplanar)',
          },
          {
            explanation: 'Apply BAC-CAB rule with a·c = 7 and a·b = −8.',
            math: 'a × (b × c) = 7(1, 4, -2) − (−8)(3, 2, 1) = (31, 44, -6)',
          },
        ],
        conclusion: '∴ [a b c] = −7 (Volume = 7, non-coplanar) and a × (b × c) = (31, 44, −6).',
        targetTab: 'unit5',
      },
      {
        id: 'ex-u5-tp-2',
        title: 'Coplanarity Test via Scalar Triple Product',
        problemStatement: 'Test if a = (1, 2, 3), b = (2, 1, 1), c = (3, 3, 4) are coplanar.',
        given: ['a = (1, 2, 3), b = (2, 1, 1), c = (3, 3, 4)'],
        formula: 'Vectors a, b, c are coplanar ⇔ [a b c] = 0',
        steps: [
          {
            explanation: 'Notice c = a + b, or compute b × c = (1, -5, 3).',
            math: '[a b c] = 1(1) + 2(−5) + 3(3) = 1 − 10 + 9 = 0',
          },
        ],
        conclusion: '∴ Since [a b c] = 0, the vectors are Coplanar.',
        targetTab: 'unit5',
      },
    ],
  },
  {
    id: 'u5-subspaces',
    unit: 'unit5',
    unitLabel: 'Unit V — Vector & Vector Space',
    topicTitle: 'Vector Spaces & Subspaces',
    bookSource: 'Gilbert Strang (Ch. 3: Vector Spaces and Subspaces)',
    definitionAndTheorem:
      'A non-empty subset W ⊆ V is a Subspace of vector space V iff W is closed under: (1) Zero vector 0 ∈ W, (2) Vector Addition: u, v ∈ W ⇒ u + v ∈ W, and (3) Scalar Multiplication: c ∈ ℝ, u ∈ W ⇒ c·u ∈ W (equivalently c₁u + c₂v ∈ W).',
    paperSolvingSteps: [
      'First check whether the zero vector 0 satisfies the defining condition of W.',
      'Take two arbitrary vectors u, v ∈ W and verify u + v still belongs to W.',
      'Take arbitrary scalar c and verify c·u still belongs to W.',
      'If any axiom fails (such as 0 ∉ W or non-linear constraint), give a counterexample.',
    ],
    examTip:
      'Quick check: ANY equation of a line or plane that does NOT pass through the origin (e.g. x + y = 1) CANNOT be a subspace because 0 + 0 ≠ 1!',
    keywords: ['vector space', 'subspace', 'closure', 'span'],
    workedExamples: [
      {
        id: 'ex-u5-sub-1',
        title: 'Verify a Plane Through Origin is a Subspace',
        problemStatement: 'Verify whether W = {(x, y, z) ∈ ℝ³ | 2x − y + 3z = 0} is a subspace of ℝ³.',
        given: ['Condition: 2x − y + 3z = 0'],
        formula: 'W is a subspace iff 0 ∈ W and W is closed under c₁u + c₂v.',
        steps: [
          {
            explanation: 'Check zero vector (0, 0, 0).',
            math: '2(0) − 0 + 3(0) = 0  ⇒  0 ∈ W',
          },
          {
            explanation: 'Check closure under c₁u + c₂v for u, v ∈ W.',
            math: '2(c₁x₁ + c₂x₂) − (c₁y₁ + c₂y₂) + 3(c₁z₁ + c₂z₂) = c₁(0) + c₂(0) = 0',
          },
        ],
        conclusion: '∴ W contains 0 and is closed under linear combinations, so W is a subspace of ℝ³.',
        targetTab: 'unit5',
      },
      {
        id: 'ex-u5-sub-2',
        title: 'Disprove Non-Homogeneous Subset',
        problemStatement: 'Show W = {(x, y) ∈ ℝ² | x + 2y = 5} is NOT a subspace of ℝ².',
        given: ['Condition: x + 2y = 5'],
        formula: 'Every subspace must contain the zero vector 0.',
        steps: [
          {
            explanation: 'Test (0, 0) in the equation x + 2y = 5.',
            math: '0 + 2(0) = 0 ≠ 5  ⇒  (0, 0) ∉ W',
          },
        ],
        conclusion: '∴ Since the zero vector is not in W, W is NOT a subspace of ℝ².',
        targetTab: 'unit5',
      },
    ],
  },
  {
    id: 'u5-basis-gram-schmidt',
    unit: 'unit5',
    unitLabel: 'Unit V — Vector & Vector Space',
    topicTitle: 'Linear Independence, Basis, Dimension & Gram-Schmidt',
    bookSource: 'Gilbert Strang (Ch. 3 & Ch. 4: Orthogonality)',
    definitionAndTheorem:
      'Vectors {v₁, …, vₖ} are Linearly Independent iff c₁v₁ + … + cₖvₖ = 0 has only the trivial solution cᵢ = 0 (equivalently pivot count = k). Pivot columns form a Basis of Span{v₁…vₖ}, and Dimension = rank = number of basis vectors. Gram-Schmidt produces orthogonal vectors uₖ = vₖ − Σ ((vₖ·uⱼ)/(uⱼ·uⱼ))uⱼ and orthonormal basis eₖ = uₖ / ‖uₖ‖.',
    paperSolvingSteps: [
      'Arrange v₁, …, vₖ as columns of matrix M and reduce M to Row Echelon Form.',
      'Linearly Independent iff rank(M) = k; dim(Span) = rank(M); Basis = pivot columns.',
      'For Gram-Schmidt, set u₁ = v₁, then subtract projections onto prior uⱼ vectors.',
      'Normalize each non-zero uₖ via eₖ = uₖ / ‖uₖ‖ to obtain the orthonormal basis.',
    ],
    examTip:
      'For square n×n matrices (e.g. 3 vectors in ℝ³), the fastest check for Linear Independence is det(M) ≠ 0!',
    keywords: [
      'linear independence',
      'linearly independent',
      'linearly dependent',
      'basis',
      'dimension',
      'gram-schmidt',
      'orthonormal',
      'orthogonal',
    ],
    workedExamples: [
      {
        id: 'ex-u5-gs-1',
        title: 'Linear Independence & Gram-Schmidt in ℝ³',
        problemStatement: 'Test independence and find an orthonormal basis for v₁=(1,1,0), v₂=(1,0,1), v₃=(0,1,1).',
        given: ['v₁ = (1, 1, 0)', 'v₂ = (1, 0, 1)', 'v₃ = (0, 1, 1)'],
        formula: 'uₖ = vₖ − Σ ((vₖ·uⱼ)/(uⱼ·uⱼ)) uⱼ,   eₖ = uₖ / ‖uₖ‖',
        steps: [
          {
            explanation: 'Check determinant of column matrix M = [[1,1,0],[1,0,1],[0,1,1]].',
            math: 'det(M) = −2 ≠ 0  ⇒  Linearly Independent, dim = 3',
          },
          {
            explanation: 'Set u₁ = v₁ = (1, 1, 0) and compute u₂ = v₂ − proj_{u₁}(v₂).',
            math: 'v₂·u₁ = 1,  u₁·u₁ = 2  ⇒  u₂ = (1,0,1) − (1/2)(1,1,0) = (1/2, −1/2, 1)',
          },
          {
            explanation: 'Normalize u₁, u₂, and u₃ = (−1/3, 1/3, 1/3) to unit vectors.',
            math: 'e₁ = (1/√2, 1/√2, 0),  e₂ = (1/√6, −1/√6, 2/√6),  e₃ = (−1/√3, 1/√3, 1/√3)',
          },
        ],
        conclusion: '∴ Vectors are linearly independent (dim = 3) with orthonormal basis {e₁, e₂, e₃}.',
        targetTab: 'unit5',
      },
      {
        id: 'ex-u5-gs-2',
        title: 'Dependent Vectors Basis Reduction',
        problemStatement: 'Find the dimension and a basis for Span{(1, 2), (2, 4), (3, 1)}.',
        given: ['v₁ = (1, 2),  v₂ = (2, 4),  v₃ = (3, 1) in ℝ²'],
        formula: 'Basis consists of pivot columns of [v₁ v₂ v₃].',
        steps: [
          {
            explanation: 'Reduce column matrix [[1,2,3],[2,4,1]] via R₂ ← R₂ − 2R₁.',
            math: 'REF = [[1, 2, 3], [0, 0, -5]]  ⇒  Pivots in Col 1 and Col 3',
          },
        ],
        conclusion: '∴ The set is Linearly Dependent, dim(Span) = 2, and Basis = {(1, 2), (3, 1)}.',
        targetTab: 'unit5',
      },
    ],
  },

  // =========================================================================
  // UNIT VI — OPTIMIZATION
  // =========================================================================
  {
    id: 'u6-lpp-formulation',
    unit: 'unit6',
    unitLabel: 'Unit VI — Optimization',
    topicTitle: 'LPP Formulation & Standard Form',
    bookSource: 'Hamdy Taha (Operations Research, Ch. 2)',
    definitionAndTheorem:
      'A Linear Programming Problem (LPP) consists of: (1) Decision variables x₁, x₂, … ≥ 0, (2) A linear Objective Function Z = Σ cᵢxᵢ to Maximize or Minimize, and (3) Linear Constraints Σ aᵢⱼxⱼ (≤, ≥, =) bᵢ.',
    paperSolvingSteps: [
      'Define clear decision variables x₁, x₂, … representing quantities to determine.',
      'Write the objective function Z = c₁x₁ + c₂x₂ + … (Maximize profit or Minimize cost).',
      'Translate each resource limit or requirement into linear inequalities.',
      'State non-negativity restrictions x₁, x₂, … ≥ 0.',
    ],
    examTip:
      'In word problems, check units carefully across every constraint (e.g. hours ≤ total available hours, kg ≤ kg)!',
    keywords: ['formulation', 'decision variable', 'objective function', 'non-negativity'],
    workedExamples: [
      {
        id: 'ex-u6-form-1',
        title: 'Production Profit Maximization Formulation',
        problemStatement: 'Product A gives Rs 40 profit (2 hrs M1, 1 hr M2); Product B gives Rs 30 profit (1 hr M1, 2 hrs M2). Available: 20 hrs M1, 16 hrs M2.',
        given: ['Profit: A = 40, B = 30', 'Machine M1 limit = 20 hrs; Machine M2 limit = 16 hrs'],
        formula: 'Max Z = c₁x₁ + c₂x₂  subject to  Ax ≤ b,  x ≥ 0',
        steps: [
          {
            explanation: 'Let x₁ = units of Product A, x₂ = units of Product B.',
            math: 'Maximize Z = 40x₁ + 30x₂',
          },
          {
            explanation: 'Write machine-hour inequalities and non-negativity.',
            math: '2x₁ + x₂ ≤ 20,   x₁ + 2x₂ ≤ 16,   x₁ ≥ 0, x₂ ≥ 0',
          },
        ],
        conclusion: '∴ Optimal LPP model: Max Z = 40x₁ + 30x₂ s.t. 2x₁ + x₂ ≤ 20, x₁ + 2x₂ ≤ 16, x₁, x₂ ≥ 0.',
        targetTab: 'unit6',
      },
      {
        id: 'ex-u6-form-2',
        title: 'Diet Cost Minimization Formulation',
        problemStatement: 'Minimize cost of Food 1 (Rs 20, 1g protein, 3g carbs) and Food 2 (Rs 10, 2g protein, 1g carbs) needing ≥ 30g carbs.',
        given: ['Cost: F1 = 20, F2 = 10', 'Min carbs = 30g'],
        formula: 'Min Z = 20x₁ + 10x₂  subject to  ≥ constraints',
        steps: [
          {
            explanation: 'Translate minimum requirement into ≥ constraint.',
            math: 'Min Z = 20x₁ + 10x₂  s.t.  3x₁ + x₂ ≥ 30,  x₁, x₂ ≥ 0',
          },
        ],
        conclusion: '∴ Formulated minimization LPP ready for Graphical or Big-M Simplex.',
        targetTab: 'unit6',
      },
    ],
  },
  {
    id: 'u6-graphical-lpp',
    unit: 'unit6',
    unitLabel: 'Unit VI — Optimization',
    topicTitle: 'Graphical Corner-Point Method (2 Variables)',
    bookSource: 'Hamdy Taha (Operations Research, Ch. 2)',
    definitionAndTheorem:
      'Fundamental Theorem of LPP: Whenever a finite optimal solution exists for a linear program, it MUST occur at one of the extreme (corner) points of the convex feasible region.',
    paperSolvingSteps: [
      'Treat each inequality as an equality line aᵢx₁ + bᵢx₂ = rhsᵢ and find intercepts.',
      'Find all pairwise intersections between boundary lines and axes x₁ = 0, x₂ = 0.',
      'Filter intersection points that satisfy EVERY constraint simultaneously (feasible vertices).',
      'Evaluate Z = c₁x₁ + c₂x₂ at each feasible corner vertex and pick the optimal value.',
    ],
    examTip:
      'Always test the origin (0, 0) against each inequality to determine whether the feasible half-plane shades toward or away from (0, 0)!',
    keywords: ['graphical', 'corner-point', 'corner point', 'feasible region', '2-variable lpp'],
    workedExamples: [
      {
        id: 'ex-u6-gr-1',
        title: '2-Variable Profit Corner-Point Solution',
        problemStatement: 'Maximize Z = 40x₁ + 30x₂ subject to 2x₁ + x₂ ≤ 20, x₁ + 2x₂ ≤ 16, x₁, x₂ ≥ 0.',
        given: ['Max Z = 40x₁ + 30x₂', 'L₁: 2x₁ + x₂ = 20', 'L₂: x₁ + 2x₂ = 16'],
        formula: 'Optimal Z* occurs at a feasible boundary intersection.',
        steps: [
          {
            explanation: 'Find axis corner points and intersection of L₁ and L₂.',
            math: 'L₁ ∩ L₂: x₁ = 8, x₂ = 4  ⇒  Feasible corners: (0,0), (10,0), (0,8), (8,4)',
          },
          {
            explanation: 'Evaluate Z = 40x₁ + 30x₂ at each feasible vertex.',
            math: 'Z(0,0)=0, Z(10,0)=400, Z(0,8)=240, Z(8,4)=40(8)+30(4)=440',
          },
        ],
        conclusion: '∴ Maximum Z* = 440 occurs at (x₁, x₂) = (8, 4).',
        targetTab: 'unit6',
      },
      {
        id: 'ex-u6-gr-2',
        title: '2-Variable Minimization Corner-Point',
        problemStatement: 'Minimize Z = 20x₁ + 10x₂ s.t. x₁ + 2x₂ ≤ 40, 3x₁ + x₂ ≥ 30, 4x₁ + 3x₂ ≥ 60, x₁,x₂ ≥ 0.',
        given: ['Min Z = 20x₁ + 10x₂', '3 constraints'],
        formula: 'Evaluate Z at bounded feasible vertices of intersection.',
        steps: [
          {
            explanation: 'Compute feasible corner vertices.',
            math: 'Vertices: (6, 12), (4, 18), (15, 0), (40, 0)',
          },
          {
            explanation: 'Evaluate Z = 20x₁ + 10x₂ at each vertex.',
            math: 'Z(6,12) = 240,  Z(4,18) = 260,  Z(15,0) = 300,  Z(40,0) = 800',
          },
        ],
        conclusion: '∴ Minimum Z* = 240 occurs at (x₁, x₂) = (6, 12).',
        targetTab: 'unit6',
      },
    ],
  },
  {
    id: 'u6-simplex',
    unit: 'unit6',
    unitLabel: 'Unit VI — Optimization',
    topicTitle: 'Simplex Method (Iterative Tableaus)',
    bookSource: 'Hamdy Taha (Ch. 3: The Simplex Method)',
    definitionAndTheorem:
      'Simplex converts inequalities into equations using slack (+sᵢ), surplus (−eᵢ), and artificial (+Aᵢ) variables, then moves from vertex to adjacent improving vertex. Entering variable has the most negative Z-row coefficient; Leaving variable has the minimum positive ratio RHS / pivotCol. Optimality holds when all Z-row entries ≥ 0.',
    paperSolvingSteps: [
      'Convert Minimize Z to Maximize Z′ = −Z if needed, and introduce sᵢ / eᵢ / Aᵢ.',
      'Build the initial Simplex Tableau with Z-row coefficients = −cⱼ.',
      'Pick entering variable (most negative Z-row entry) and leaving variable (min positive RHS / aᵢⱼ).',
      'Scale pivot row so pivot = 1, eliminate rest of pivot column, and repeat until Z-row ≥ 0.',
    ],
    examTip:
      'In the Minimum Ratio Test, NEVER divide by zero or a negative entry in the pivot column — only strictly positive entries (> 0) are eligible!',
    keywords: ['simplex', 'tableau', 'slack', 'surplus', 'pivot', 'ratio test'],
    workedExamples: [
      {
        id: 'ex-u6-sim-1',
        title: '3-Variable Simplex Maximization',
        problemStatement: 'Maximize Z = 3x₁ + 5x₂ + 4x₃ s.t. 2x₁ + 3x₂ ≤ 8, 2x₂ + 5x₃ ≤ 10, 3x₁ + 2x₂ + 4x₃ ≤ 15.',
        given: ['Max Z = 3x₁ + 5x₂ + 4x₃', 'Slack variables s₁, s₂, s₃ added to 3 constraints'],
        formula: 'Pivot on most negative Z-row coefficient & minimum positive ratio.',
        steps: [
          {
            explanation: 'Iteration 1: x₂ enters (−5 most negative); min ratio is 8/3 at s₁.',
            math: 'x₂ replaces s₁ in basis',
          },
          {
            explanation: 'Iterations 2–3: x₃ enters, then x₁ enters until all Z-row entries ≥ 0.',
            math: 'Optimal basis: x₁ = 89/41, x₂ = 50/41, x₃ = 62/41',
          },
        ],
        conclusion: '∴ Optimal Max Z* = 765/41 at (x₁, x₂, x₃) = (89/41, 50/41, 62/41).',
        targetTab: 'unit6',
      },
      {
        id: 'ex-u6-sim-2',
        title: '2-Variable Slack Simplex',
        problemStatement: 'Maximize Z = 40x₁ + 30x₂ s.t. 2x₁ + x₂ ≤ 20, x₁ + 2x₂ ≤ 16.',
        given: ['Max Z = 40x₁ + 30x₂', 'Slacks s₁, s₂'],
        formula: 'Z-row initially [−40, −30, 0, 0 | 0]',
        steps: [
          {
            explanation: 'Pivot 1: x₁ enters (−40), min(20/2=10, 16/1=16) ⇒ s₁ leaves.',
            math: 'After pivot 1: Z = 400 at x₁ = 10, x₂ = 0',
          },
          {
            explanation: 'Pivot 2: x₂ enters (−10), s₂ leaves ⇒ all Z-row ≥ 0.',
            math: 'Optimal: x₁ = 8, x₂ = 4, Z = 440',
          },
        ],
        conclusion: '∴ Max Z* = 440 at (x₁, x₂) = (8, 4).',
        targetTab: 'unit6',
      },
    ],
  },
  {
    id: 'u6-gradient-descent',
    unit: 'unit6',
    unitLabel: 'Unit VI — Optimization',
    topicTitle: 'Gradient Descent Iterative Optimization',
    bookSource: 'Gilbert Strang / MIT Math for CS / Numerical Optimization',
    definitionAndTheorem:
      'Gradient Descent minimizes a differentiable function f(x) iteratively by stepping opposite to the gradient (slope) f′(x): x_{k+1} = x_k − α · f′(x_k), where α > 0 is the step size (learning rate). If α is too small, convergence is slow; if α is too large, iterates overshoot and diverge.',
    paperSolvingSteps: [
      'Differentiate f(x) symbolically to obtain the gradient f′(x).',
      'Start at k = 0 with initial guess x₀ and chosen learning rate α.',
      'Compute slope f′(x_k) and update x_{k+1} = x_k − α · f′(x_k).',
      'Repeat iterations until |f′(x_k)| ≈ 0 or target step count is reached.',
    ],
    examTip:
      'Check the sign: at a point to the right of a minimum, f′(x_k) > 0, so subtracting α·f′(x_k) moves x_k LEFT toward the minimum!',
    keywords: ['gradient descent', 'learning rate', 'iterative optimization', 'x_{k+1}'],
    workedExamples: [
      {
        id: 'ex-u6-gd-1',
        title: 'Minimize Quadratic f(x) = x² − 4x + 5',
        problemStatement: 'Perform 3 steps of Gradient Descent on f(x) = x² − 4x + 5 starting at x₀ = 0 with α = 0.2.',
        given: ['f(x) = x² − 4x + 5', 'Initial guess x₀ = 0', 'Learning rate α = 0.2'],
        formula: 'x_{k+1} = x_k − α · f′(x_k)',
        steps: [
          {
            explanation: 'Find symbolic derivative f′(x) = 2x − 4.',
            math: 'f′(x) = 2x − 4',
          },
          {
            explanation: 'Step k = 0: f′(0) = −4 ⇒ x₁ = 0 − 0.2(−4) = 0.8.',
            math: 'x₁ = 0.8,  f(0.8) = 2.44',
          },
          {
            explanation: 'Steps k = 1, 2: x₂ = 0.8 − 0.2(−2.4) = 1.28; x₃ = 1.28 − 0.2(−1.44) = 1.568.',
            math: 'Approaching true minimum x* = 2 where f(2) = 1',
          },
        ],
        conclusion: '∴ After 3 steps, x₃ = 1.568 (converging smoothly toward x* = 2).',
        targetTab: 'unit6',
      },
      {
        id: 'ex-u6-gd-2',
        title: 'Polynomial Descent on x⁴ − 3x³ + 2',
        problemStatement: 'Minimize f(x) = x⁴ − 3x³ + 2 from x₀ = 3.5 with α = 0.04.',
        given: ['f(x) = x⁴ − 3x³ + 2', 'x₀ = 3.5, α = 0.04'],
        formula: 'f′(x) = 4x³ − 9x²,   x_{k+1} = x_k − 0.04·f′(x_k)',
        steps: [
          {
            explanation: 'Step k = 0: f′(3.5) = 4(42.875) − 9(12.25) = 61.25.',
            math: 'x₁ = 3.5 − 0.04(61.25) = 1.05',
          },
        ],
        conclusion: '∴ Iterates descend rapidly toward critical minimum x* = 9/4 = 2.25.',
        targetTab: 'unit6',
      },
    ],
  },
];
