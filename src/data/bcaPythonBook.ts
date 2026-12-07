// 100% Offline FWU BCA 1st Semester (BCAC114: Python Programming)
// Syllabus Notes, Syntax Guides & 38 Solved Lab Programs
// Grounded in:
//   - "Python Crash Course" (Eric Matthes)
//   - "Think Python" (Allen B. Downey)
//   - "Python for Data Analysis" (Wes McKinney)

export type BCAC114UnitId = 1 | 2 | 3 | 4 | 5 | 6;

export interface UnitSyntaxItem {
  syntax: string;
  meaning: string;
  example: string;
}

export interface BCAC114UnitGuide {
  unit: BCAC114UnitId;
  shortTitle: string;
  title: string;
  textbookRef: string;
  summary: string;
  keyConcepts: string[];
  syntaxQuickRef: UnitSyntaxItem[];
}

export interface LineExplanation {
  lineNumber: number;
  code: string;
  explanation: string;
}

export interface PythonLabProgram {
  id: string;
  unit: BCAC114UnitId;
  unitLabel: string;
  title: string;
  problemStatement: string;
  bookSource: string;
  keywords: string[];
  sampleInput?: string;
  algorithmSteps: string[];
  code: string;
  lineExplanations: LineExplanation[];
  expectedOutput: string;
}

export const BCAC114_UNIT_GUIDES: BCAC114UnitGuide[] = [
  {
    unit: 1,
    shortTitle: 'Unit 1: Basics & I/O',
    title: 'Unit 1 — Python Basics & Environment Setup',
    textbookRef: 'Python Crash Course (Ch. 1–2) & Think Python (Ch. 1–2)',
    summary:
      'Variables store references to typed objects dynamically. Master standard input/output (input(), print()), f-strings, arithmetic/bitwise operators, and explicit type casting.',
    keyConcepts: [
      'Dynamic typing: int, float, str, bool checked via type(x)',
      'Arithmetic (+, -, *, /, // floor, % modulo, ** power)',
      'input() always returns str — cast with int() or float()',
      'Formatted f-strings: f"Value = {x:.2f}"',
    ],
    syntaxQuickRef: [
      {
        syntax: 'x = int(input("N: "))',
        meaning: 'Read text input and cast to integer',
        example: 'age = int(input("Age: "))',
      },
      {
        syntax: 'a // b, a % b, a ** b',
        meaning: 'Floor division, remainder, exponentiation',
        example: '17 // 5 -> 3, 17 % 5 -> 2',
      },
      {
        syntax: 'print(f"{val:.2f}")',
        meaning: 'Print formatted floating-point value',
        example: 'print(f"Pi = {3.14159:.2f}")',
      },
    ],
  },
  {
    unit: 2,
    shortTitle: 'Unit 2: Control Flow',
    title: 'Unit 2 — Control Flow & Loops',
    textbookRef: 'Python Crash Course (Ch. 5, 7) & Think Python (Ch. 5, 7)',
    summary:
      'Branch execution with if-elif-else and automate repetition with for/range() and while loops. Control iteration cleanly using break, continue, and pass.',
    keyConcepts: [
      'Indentation (4 spaces) defines code blocks in Python',
      'if / elif / else evaluates top-to-bottom until first True branch',
      'for loop iterates sequences and range(start, stop, step)',
      'break exits loop early; continue skips to next iteration; pass is a no-op',
    ],
    syntaxQuickRef: [
      {
        syntax: 'if cond: ... elif cond2: ... else:',
        meaning: 'Multi-way conditional branching',
        example: 'if n > 0: print("+")',
      },
      {
        syntax: 'for i in range(1, n + 1):',
        meaning: 'Counted loop from 1 through n inclusive',
        example: 'for i in range(1, 6): print(i)',
      },
      {
        syntax: 'while cond: ... break / continue',
        meaning: 'Condition-controlled loop with flow jumps',
        example: 'while n > 0: n //= 10',
      },
    ],
  },
  {
    unit: 3,
    shortTitle: 'Unit 3: Functions',
    title: 'Unit 3 — Functions & Modular Programming',
    textbookRef: 'Think Python (Ch. 3, 6) & Python Crash Course (Ch. 8)',
    summary:
      'Decompose logic into reusable functions with positional, default, keyword, *args, and **kwargs parameters. Write recursive functions, lambda expressions, and import modules.',
    keyConcepts: [
      'def fn(params): returns a value via return (or None by default)',
      'Recursion needs a base case to terminate and a smaller subproblem call',
      'Default args (b=10), *args (tuple), **kwargs (dict)',
      'lambda x: expr for short inline functions with map/filter/sorted',
    ],
    syntaxQuickRef: [
      {
        syntax: 'def power(base, exp=2): return base ** exp',
        meaning: 'Function with default parameter',
        example: 'power(5) -> 25',
      },
      {
        syntax: 'def total(*args, **kwargs):',
        meaning: 'Accept variable positional and keyword arguments',
        example: 'total(10, 20, unit="Rs")',
      },
      {
        syntax: 'square = lambda x: x * x',
        meaning: 'Anonymous single-expression function',
        example: 'list(map(lambda x: x*2, [1,2,3]))',
      },
    ],
  },
  {
    unit: 4,
    shortTitle: 'Unit 4: Data Structures',
    title: 'Unit 4 — Strings, Lists, Tuples, Sets & Dictionaries',
    textbookRef: 'Python Crash Course (Ch. 3–4, 6) & Think Python (Ch. 10–12)',
    summary:
      'Work fluently with mutable lists and dictionaries, immutable tuples, unordered unique sets, negative indexing/slicing, and concise list/dictionary comprehensions.',
    keyConcepts: [
      'Lists [a, b]: mutable ordered sequences; slicing seq[start:stop:step]',
      'Tuples (a, b): immutable records ideal for unpacking x, y = pt',
      'Sets {a, b}: unique elements supporting union |, intersection &, difference -',
      'Dicts {k: v}: key-value maps with .keys(), .values(), .items(), .get()',
    ],
    syntaxQuickRef: [
      {
        syntax: 'seq[::-1]',
        meaning: 'Reverse any string or list using step -1',
        example: '"madam"[::-1] -> "madam"',
      },
      {
        syntax: '[x**2 for x in range(5) if x % 2 == 0]',
        meaning: 'Filtered list comprehension',
        example: '[0, 4, 16]',
      },
      {
        syntax: 'for k, v in d.items():',
        meaning: 'Iterate dictionary key-value pairs',
        example: 'for sub, m in marks.items(): ...',
      },
    ],
  },
  {
    unit: 5,
    shortTitle: 'Unit 5: Files & Exceptions',
    title: 'Unit 5 — Exception Handling & File Operations',
    textbookRef: 'Python Crash Course (Ch. 10) & Think Python (Ch. 14)',
    summary:
      'Prevent crashes using try-except-finally blocks and custom exception classes. Read and write text, CSV, and JSON files safely using the with context manager.',
    keyConcepts: [
      'try runs risky code; except catches specific errors; finally always runs',
      'raise CustomError("message") signals domain validation failures',
      'with open("file.txt", "r") as f: guarantees automatic file closing',
      'csv.reader / csv.DictReader and json.loads / json.dumps parse structured files',
    ],
    syntaxQuickRef: [
      {
        syntax: 'try: ... except ZeroDivisionError as e: ... finally:',
        meaning: 'Structured exception handling with cleanup',
        example: 'except ValueError: print("Invalid")',
      },
      {
        syntax: 'with open("sample.txt", "r") as f:',
        meaning: 'Context-managed file reading',
        example: 'text = f.read()',
      },
      {
        syntax: 'class MyError(Exception): pass',
        meaning: 'Define a custom user exception class',
        example: 'raise MyError("Out of range")',
      },
    ],
  },
  {
    unit: 6,
    shortTitle: 'Unit 6: Python Libraries',
    title: 'Unit 6 — NumPy, Pandas & Matplotlib',
    textbookRef: 'Python for Data Analysis — Wes McKinney (Ch. 4, 5, 9)',
    summary:
      'Perform vectorized numerical computing with NumPy arrays, analyze tabular datasets with Pandas Series & DataFrames, and visualize trends using Matplotlib plots.',
    keyConcepts: [
      'NumPy ndarray: vectorized math, shape, slicing, transpose .T, np.dot()',
      'Pandas Series & DataFrame: column selection, boolean filtering, groupby()',
      'Matplotlib pyplot: plt.plot(), plt.bar(), plt.scatter(), labels & plt.show()',
    ],
    syntaxQuickRef: [
      {
        syntax: 'arr = np.array([[1, 2], [3, 4]])',
        meaning: 'Create 2D NumPy matrix',
        example: 'arr.mean(), arr.shape, np.dot(A, B)',
      },
      {
        syntax: 'df[df["Marks"] >= 80]',
        meaning: 'Filter Pandas DataFrame rows by condition',
        example: 'df.groupby("Dept")["Marks"].mean()',
      },
      {
        syntax: 'plt.plot(x, y); plt.title("..."); plt.show()',
        meaning: 'Render line chart with title',
        example: 'plt.bar(subjects, scores); plt.show()',
      },
    ],
  },
];

export const BCAC114_LAB_PROGRAMS: PythonLabProgram[] = [
  // ===================== UNIT 1: PYTHON BASICS & I/O =====================
  {
    id: 'u1-vars-types',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Variables, Dynamic Typing & type() Inspection',
    problemStatement:
      'Write a Python program to store a student name, roll number, GPA, and enrollment status in variables, then display each value along with its Python data type.',
    bookSource: 'Python Crash Course (Ch. 2)',
    keywords: ['variables', 'data types', 'type', 'int', 'float', 'str', 'bool', 'basics'],
    algorithmSteps: [
      'Start the program and assign string, integer, float, and boolean literals to descriptive variables.',
      'Use the built-in type(var).__name__ or type(var) representation inside f-strings.',
      'Print each variable name, stored value, and detected data type cleanly.',
    ],
    code: `name = "Kiran Joshi"
roll_no = 104
gpa = 3.85
is_active = True

print(f"Name: {name} -> {type(name)}")
print(f"Roll: {roll_no} -> {type(roll_no)}")
print(f"GPA: {gpa} -> {type(gpa)}")
print(f"Active: {is_active} -> {type(is_active)}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'name = "Kiran Joshi"', explanation: 'Creates a string (str) variable storing the student name.' },
      { lineNumber: 2, code: 'roll_no = 104', explanation: 'Creates an integer (int) variable without needing explicit type declaration.' },
      { lineNumber: 3, code: 'gpa = 3.85', explanation: 'Stores a decimal number as a floating-point (float) object.' },
      { lineNumber: 4, code: 'is_active = True', explanation: 'Stores a boolean (bool) truth value (note capital T in True).' },
      { lineNumber: 6, code: 'print(f"Name: {name} -> {type(name)}")', explanation: 'Uses an f-string and type() to show both the value and its runtime class.' },
      { lineNumber: 7, code: 'print(f"Roll: {roll_no} -> {type(roll_no)}")', explanation: 'Displays the integer value and <class \'int\'>.' },
      { lineNumber: 8, code: 'print(f"GPA: {gpa} -> {type(gpa)}")', explanation: 'Displays the float value and <class \'float\'>.' },
      { lineNumber: 9, code: 'print(f"Active: {is_active} -> {type(is_active)}")', explanation: 'Displays the boolean value and <class \'bool\'>.' },
    ],
    expectedOutput: `Name: Kiran Joshi -> <class 'str'>
Roll: 104 -> <class 'int'>
GPA: 3.85 -> <class 'float'>
Active: True -> <class 'bool'>`,
  },
  {
    id: 'u1-temp-conv',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Celsius to Fahrenheit Temperature Converter',
    problemStatement:
      'Write a Python program to convert a temperature given in degrees Celsius into degrees Fahrenheit using the formula F = (C * 9/5) + 32.',
    bookSource: 'Think Python (Ch. 2)',
    keywords: ['temperature', 'celsius', 'fahrenheit', 'arithmetic', 'f-string', 'converter'],
    algorithmSteps: [
      'Initialize a numeric variable celsius with the input temperature value (25).',
      'Apply the conversion formula: fahrenheit = (celsius * 9 / 5) + 32.',
      'Format the output to 1 decimal place using an f-string and print it.',
    ],
    code: `celsius = 25
fahrenheit = (celsius * 9 / 5) + 32
print(f"{celsius} C = {fahrenheit:.1f} F")`,
    lineExplanations: [
      { lineNumber: 1, code: 'celsius = 25', explanation: 'Assigns the temperature in Celsius (25) to variable celsius.' },
      { lineNumber: 2, code: 'fahrenheit = (celsius * 9 / 5) + 32', explanation: 'Computes Fahrenheit following operator precedence (parentheses first).' },
      { lineNumber: 3, code: 'print(f"{celsius} C = {fahrenheit:.1f} F")', explanation: 'Prints the converted temperature rounded to 1 decimal place via :.1f.' },
    ],
    expectedOutput: `25 C = 77.0 F`,
  },
  {
    id: 'u1-swap-input',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Read Input & Swap Two Numbers Without Temp Variable',
    problemStatement:
      'Write a Python program that reads two integers using input(), converts them with int(), and swaps their values using Python tuple unpacking.',
    bookSource: 'Python Crash Course (Ch. 2, 7)',
    keywords: ['input', 'swap', 'tuple unpacking', 'stdin', 'integers', 'io'],
    sampleInput: '14\n29',
    algorithmSteps: [
      'Read two lines from standard input using input() and convert each string to an integer via int().',
      'Display the initial values of a and b before swapping.',
      'Swap both values in a single statement using tuple unpacking: a, b = b, a.',
      'Print the swapped values of a and b.',
    ],
    code: `a = int(input("Enter first number: "))
b = int(input("Enter second number: "))
print(f"Before swap: a = {a}, b = {b}")
a, b = b, a
print(f"After swap: a = {a}, b = {b}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'a = int(input("Enter first number: "))', explanation: 'Prompts the user, reads text, and converts it into integer a.' },
      { lineNumber: 2, code: 'b = int(input("Enter second number: "))', explanation: 'Reads the second line and converts it into integer b.' },
      { lineNumber: 3, code: 'print(f"Before swap: a = {a}, b = {b}")', explanation: 'Shows original values so the swap can be verified.' },
      { lineNumber: 4, code: 'a, b = b, a', explanation: 'Simultaneously packs (b, a) on the right and unpacks into a, b without a temporary variable.' },
      { lineNumber: 5, code: 'print(f"After swap: a = {a}, b = {b}")', explanation: 'Prints the exchanged values.' },
    ],
    expectedOutput: `Enter first number: 14
Enter second number: 29
Before swap: a = 14, b = 29
After swap: a = 29, b = 14`,
  },
  {
    id: 'u1-simple-interest',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Type Conversion & Simple Interest Calculator',
    problemStatement:
      'Write a Python program that converts string inputs for principal, rate, and time into floats, then calculates simple interest and total payable amount.',
    bookSource: 'Think Python (Ch. 2)',
    keywords: ['type conversion', 'float', 'simple interest', 'casting', 'formula'],
    algorithmSteps: [
      'Store principal, annual rate, and time as strings to simulate raw form/text input.',
      'Cast each string into a floating-point number using float().',
      'Calculate simple interest SI = (P * R * T) / 100 and total = P + SI.',
      'Print both SI and total formatted to two decimal places.',
    ],
    code: `p_str = "15000"
r_str = "8.5"
t_str = "2"

principal = float(p_str)
rate = float(r_str)
time = float(t_str)

si = (principal * rate * time) / 100
total = principal + si
print(f"Simple Interest: {si:.2f}")
print(f"Total Amount: {total:.2f}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'p_str = "15000"', explanation: 'Holds the principal amount initially as a string literal.' },
      { lineNumber: 2, code: 'r_str = "8.5"', explanation: 'Holds the interest rate as a string.' },
      { lineNumber: 3, code: 't_str = "2"', explanation: 'Holds the time in years as a string.' },
      { lineNumber: 5, code: 'principal = float(p_str)', explanation: 'Converts string "15000" into floating-point number 15000.0.' },
      { lineNumber: 6, code: 'rate = float(r_str)', explanation: 'Converts string "8.5" into float 8.5.' },
      { lineNumber: 7, code: 'time = float(t_str)', explanation: 'Converts string "2" into float 2.0.' },
      { lineNumber: 9, code: 'si = (principal * rate * time) / 100', explanation: 'Computes Simple Interest using (P * R * T) / 100.' },
      { lineNumber: 10, code: 'total = principal + si', explanation: 'Adds interest to principal to get the final payable amount.' },
      { lineNumber: 11, code: 'print(f"Simple Interest: {si:.2f}")', explanation: 'Prints SI rounded to 2 decimal places.' },
      { lineNumber: 12, code: 'print(f"Total Amount: {total:.2f}")', explanation: 'Prints Total Amount rounded to 2 decimal places.' },
    ],
    expectedOutput: `Simple Interest: 2550.00
Total Amount: 17550.00`,
  },
  {
    id: 'u1-operators',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Arithmetic, Floor Division, Modulo & Power Operators',
    problemStatement:
      'Demonstrate Python division (/), floor division (//), modulus (%), and exponentiation (**) operators on two integers x = 17 and y = 5.',
    bookSource: 'Think Python (Ch. 2)',
    keywords: ['operators', 'floor division', 'modulo', 'exponent', 'remainder'],
    algorithmSteps: [
      'Initialize x = 17 and y = 5.',
      'Evaluate regular division (/), floor division (//), remainder (%), and power (**).',
      'Display each result clearly with its operator symbol.',
    ],
    code: `x = 17
y = 5

print("Division (/):", x / y)
print("Floor Division (//):", x // y)
print("Modulo (%):", x % y)
print("Power (**):", x ** 2)`,
    lineExplanations: [
      { lineNumber: 1, code: 'x = 17', explanation: 'Sets dividend x to 17.' },
      { lineNumber: 2, code: 'y = 5', explanation: 'Sets divisor y to 5.' },
      { lineNumber: 4, code: 'print("Division (/):", x / y)', explanation: 'True division always produces a float (3.4).' },
      { lineNumber: 5, code: 'print("Floor Division (//):", x // y)', explanation: 'Floor division discards the fractional part and returns 3.' },
      { lineNumber: 6, code: 'print("Modulo (%):", x % y)', explanation: 'Modulo returns the integer remainder after 17 // 5, which is 2.' },
      { lineNumber: 7, code: 'print("Power (**):", x ** 2)', explanation: 'Exponentiation raises 17 to the power of 2 (289).' },
    ],
    expectedOutput: `Division (/): 3.4
Floor Division (//): 3
Modulo (%): 2
Power (**): 289`,
  },
  {
    id: 'u1-circle-math',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Circle Area & Circumference Using math.pi',
    problemStatement:
      'Import the math module to compute the area and circumference of a circle of radius 7, rounded to 2 decimal places.',
    bookSource: 'Think Python (Ch. 3)',
    keywords: ['math', 'pi', 'circle', 'area', 'circumference', 'round'],
    algorithmSteps: [
      'Import the standard math module to access math.pi.',
      'Set radius = 7.',
      'Compute area = math.pi * radius ** 2 and circumference = 2 * math.pi * radius.',
      'Round and display both results to 2 decimal places.',
    ],
    code: `import math

radius = 7
area = math.pi * (radius ** 2)
circumference = 2 * math.pi * radius

print("Area:", round(area, 2))
print("Circumference:", round(circumference, 2))`,
    lineExplanations: [
      { lineNumber: 1, code: 'import math', explanation: 'Loads Python\'s built-in mathematical constants and functions module.' },
      { lineNumber: 3, code: 'radius = 7', explanation: 'Assigns circle radius 7.' },
      { lineNumber: 4, code: 'area = math.pi * (radius ** 2)', explanation: 'Applies pi * r^2 using high-precision math.pi.' },
      { lineNumber: 5, code: 'circumference = 2 * math.pi * radius', explanation: 'Applies 2 * pi * r for perimeter.' },
      { lineNumber: 7, code: 'print("Area:", round(area, 2))', explanation: 'Rounds area to 2 decimal places (153.94).' },
      { lineNumber: 8, code: 'print("Circumference:", round(circumference, 2))', explanation: 'Rounds circumference to 2 decimal places (43.98).' },
    ],
    expectedOutput: `Area: 153.94
Circumference: 43.98`,
  },

  // ===================== UNIT 2: CONTROL FLOW & LOOPS =====================
  {
    id: 'u2-grade-classifier',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Student Grade & Pass/Fail Classifier (if-elif-else)',
    problemStatement:
      'Write a Python program using if-elif-else statements to assign a letter grade (A, B+, B, C, or F) based on a student\'s percentage score.',
    bookSource: 'Python Crash Course (Ch. 5)',
    keywords: ['if', 'elif', 'else', 'grade', 'conditional', 'branching'],
    algorithmSteps: [
      'Assign the student score (e.g., marks = 78).',
      'Check thresholds from highest to lowest: >= 80 is A, >= 70 is B+, >= 60 is B, >= 45 is C, otherwise F.',
      'Print the marks and resulting letter grade.',
    ],
    code: `marks = 78

if marks >= 80:
    grade = "A"
elif marks >= 70:
    grade = "B+"
elif marks >= 60:
    grade = "B"
elif marks >= 45:
    grade = "C"
else:
    grade = "F"

print(f"Marks: {marks} -> Grade: {grade}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'marks = 78', explanation: 'Sets the exam score to evaluate.' },
      { lineNumber: 3, code: 'if marks >= 80:', explanation: 'First condition tests distinction level (>= 80).' },
      { lineNumber: 4, code: '    grade = "A"', explanation: 'Runs only when marks >= 80.' },
      { lineNumber: 5, code: 'elif marks >= 70:', explanation: 'Checked only if previous condition was False; 78 >= 70 is True.' },
      { lineNumber: 6, code: '    grade = "B+"', explanation: 'Assigns "B+" and skips the remaining elif/else branches.' },
      { lineNumber: 7, code: 'elif marks >= 60:', explanation: 'Lower grade tier check.' },
      { lineNumber: 9, code: 'elif marks >= 45:', explanation: 'Minimum pass tier check.' },
      { lineNumber: 11, code: 'else:', explanation: 'Fallback branch when score is below 45.' },
      { lineNumber: 14, code: 'print(f"Marks: {marks} -> Grade: {grade}")', explanation: 'Outputs the final classified grade.' },
    ],
    expectedOutput: `Marks: 78 -> Grade: B+`,
  },
  {
    id: 'u2-leap-year',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Leap Year Checker Using Logical Operators',
    problemStatement:
      'Determine whether a given year is a leap year. A year is a leap year if it is divisible by 400, OR divisible by 4 and not divisible by 100.',
    bookSource: 'Think Python (Ch. 5)',
    keywords: ['leap year', 'logical', 'and', 'or', 'modulo', 'if else'],
    algorithmSteps: [
      'Initialize year = 2024.',
      'Test the compound boolean expression: (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0).',
      'Print whether the year is a leap year or not.',
    ],
    code: `year = 2024

if (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0):
    print(f"{year} is a Leap Year")
else:
    print(f"{year} is Not a Leap Year")`,
    lineExplanations: [
      { lineNumber: 1, code: 'year = 2024', explanation: 'Stores the calendar year to test.' },
      { lineNumber: 3, code: 'if (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0):', explanation: 'Checks Gregorian leap-year rules using % and logical and/or.' },
      { lineNumber: 4, code: '    print(f"{year} is a Leap Year")', explanation: 'Executes when the compound condition evaluates to True.' },
      { lineNumber: 5, code: 'else:', explanation: 'Executes when the year is a common year.' },
      { lineNumber: 6, code: '    print(f"{year} is Not a Leap Year")', explanation: 'Prints non-leap year message.' },
    ],
    expectedOutput: `2024 is a Leap Year`,
  },
  {
    id: 'u2-prime-number',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Prime Number Checker (for Loop & break)',
    problemStatement:
      'Write a Python program to check whether a given positive integer (num = 17) is a prime number using a for loop and the break statement.',
    bookSource: 'Python Crash Course (Ch. 7)',
    keywords: ['prime number', 'prime', 'for loop', 'break', 'divisible'],
    algorithmSteps: [
      'Initialize num = 17 and assume is_prime = True.',
      'If num <= 1, set is_prime = False immediately.',
      'Otherwise loop i from 2 up to num - 1; if num % i == 0, set is_prime = False and break out of the loop.',
      'After the loop, print whether num is prime based on is_prime.',
    ],
    code: `num = 17
is_prime = True

if num <= 1:
    is_prime = False
else:
    for i in range(2, num):
        if num % i == 0:
            is_prime = False
            break

if is_prime:
    print(f"{num} is a prime number")
else:
    print(f"{num} is not prime")`,
    lineExplanations: [
      { lineNumber: 1, code: 'num = 17', explanation: 'Target integer to test for primality.' },
      { lineNumber: 2, code: 'is_prime = True', explanation: 'Boolean flag initially assuming the number is prime.' },
      { lineNumber: 4, code: 'if num <= 1:', explanation: 'Numbers 0, 1, and negatives are not prime by definition.' },
      { lineNumber: 7, code: '    for i in range(2, num):', explanation: 'Tests every potential divisor from 2 to num - 1.' },
      { lineNumber: 8, code: '        if num % i == 0:', explanation: 'If remainder is 0, i divides num evenly.' },
      { lineNumber: 9, code: '            is_prime = False', explanation: 'Marks flag False as soon as a factor is found.' },
      { lineNumber: 10, code: '            break', explanation: 'Stops unnecessary further iterations immediately.' },
      { lineNumber: 12, code: 'if is_prime:', explanation: 'Checks final flag state after loop completion.' },
      { lineNumber: 13, code: '    print(f"{num} is a prime number")', explanation: 'Prints confirmation that 17 is prime.' },
    ],
    expectedOutput: `17 is a prime number`,
  },
  {
    id: 'u2-fibonacci',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Fibonacci Sequence Generator (First 8 Terms)',
    problemStatement:
      'Generate and print the first 8 terms of the Fibonacci series (0, 1, 1, 2, 3, 5, 8, 13) iteratively.',
    bookSource: 'Think Python (Ch. 7)',
    keywords: ['fibonacci', 'series', 'sequence', 'for loop', 'join'],
    algorithmSteps: [
      'Initialize the first two Fibonacci terms a = 0 and b = 1, and an empty list terms.',
      'Repeat 8 times: append str(a) to terms, then update a, b = b, a + b.',
      'Join all collected terms with spaces and print the sequence.',
    ],
    code: `a, b = 0, 1
terms = []

for _ in range(8):
    terms.append(str(a))
    a, b = b, a + b

print("Fibonacci:", " ".join(terms))`,
    lineExplanations: [
      { lineNumber: 1, code: 'a, b = 0, 1', explanation: 'Initializes the starting two values of the Fibonacci sequence.' },
      { lineNumber: 2, code: 'terms = []', explanation: 'Creates an empty list to collect formatted terms.' },
      { lineNumber: 4, code: 'for _ in range(8):', explanation: 'Iterates 8 times (_ indicates the loop index itself is unused).' },
      { lineNumber: 5, code: '    terms.append(str(a))', explanation: 'Converts the current term to a string and appends it to terms.' },
      { lineNumber: 6, code: '    a, b = b, a + b', explanation: 'Advances both variables simultaneously: next a becomes b, next b becomes a + b.' },
      { lineNumber: 8, code: 'print("Fibonacci:", " ".join(terms))', explanation: 'Joins the string list with spaces into one neat output line.' },
    ],
    expectedOutput: `Fibonacci: 0 1 1 2 3 5 8 13`,
  },
  {
    id: 'u2-number-palindrome',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Reverse Number & Integer Palindrome (while Loop)',
    problemStatement:
      'Use a while loop to reverse the digits of an integer (12321) and check whether it is a palindrome number.',
    bookSource: 'Think Python (Ch. 7)',
    keywords: ['palindrome', 'while loop', 'reverse number', 'digits', 'modulo'],
    algorithmSteps: [
      'Store the original number in n = 12321 and keep a copy in temp = n; set rev = 0.',
      'While temp > 0: extract last digit = temp % 10, shift rev = rev * 10 + digit, and drop last digit via temp //= 10.',
      'Compare rev == n to announce whether the number is a palindrome.',
    ],
    code: `n = 12321
temp = n
rev = 0

while temp > 0:
    digit = temp % 10
    rev = rev * 10 + digit
    temp //= 10

print("Reversed:", rev)
if rev == n:
    print(f"{n} is a palindrome number")
else:
    print(f"{n} is not a palindrome number")`,
    lineExplanations: [
      { lineNumber: 1, code: 'n = 12321', explanation: 'Original number preserved for final comparison.' },
      { lineNumber: 2, code: 'temp = n', explanation: 'Working copy modified inside the while loop.' },
      { lineNumber: 3, code: 'rev = 0', explanation: 'Accumulator variable that builds the reversed number.' },
      { lineNumber: 5, code: 'while temp > 0:', explanation: 'Continues extracting digits until temp becomes 0.' },
      { lineNumber: 6, code: '    digit = temp % 10', explanation: 'Gets the rightmost digit of temp.' },
      { lineNumber: 7, code: '    rev = rev * 10 + digit', explanation: 'Shifts existing digits left and appends the extracted digit.' },
      { lineNumber: 8, code: '    temp //= 10', explanation: 'Removes the rightmost digit using integer floor division.' },
      { lineNumber: 10, code: 'print("Reversed:", rev)', explanation: 'Displays the reversed integer.' },
      { lineNumber: 11, code: 'if rev == n:', explanation: 'Checks if reversed digits match original number.' },
    ],
    expectedOutput: `Reversed: 12321
12321 is a palindrome number`,
  },
  {
    id: 'u2-armstrong',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Armstrong Number Checker (Sum of Cubed Digits)',
    problemStatement:
      'Write a Python program to check if a 3-digit integer (153) is an Armstrong number (sum of cubes of its digits equals the number itself).',
    bookSource: 'Think Python (Ch. 7)',
    keywords: ['armstrong', 'digits', 'while loop', 'power', 'sum'],
    algorithmSteps: [
      'Initialize num = 153, temp = num, and total = 0.',
      'Loop while temp > 0: take digit = temp % 10, add digit ** 3 to total, and floor-divide temp by 10.',
      'Check if total == num and print the result.',
    ],
    code: `num = 153
temp = num
total = 0

while temp > 0:
    digit = temp % 10
    total += digit ** 3
    temp //= 10

if total == num:
    print(f"{num} is an Armstrong number")
else:
    print(f"{num} is not an Armstrong number")`,
    lineExplanations: [
      { lineNumber: 1, code: 'num = 153', explanation: 'Number to check (1^3 + 5^3 + 3^3 = 1 + 125 + 27 = 153).' },
      { lineNumber: 2, code: 'temp = num', explanation: 'Copy used to strip digits without losing num.' },
      { lineNumber: 3, code: 'total = 0', explanation: 'Accumulates the sum of cubed digits.' },
      { lineNumber: 5, code: 'while temp > 0:', explanation: 'Iterates once per digit.' },
      { lineNumber: 7, code: '    total += digit ** 3', explanation: 'Raises the extracted digit to the 3rd power and adds to total.' },
      { lineNumber: 8, code: '    temp //= 10', explanation: 'Moves to the next digit.' },
      { lineNumber: 10, code: 'if total == num:', explanation: 'Verifies whether sum of cubes equals original number.' },
    ],
    expectedOutput: `153 is an Armstrong number`,
  },
  {
    id: 'u2-patterns',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Star Pyramid & Number Pattern (Nested Loops + continue/pass)',
    problemStatement:
      'Print a 4-row right-angled star pattern and a filtered number sequence using nested loops, continue, and pass.',
    bookSource: 'Python Crash Course (Ch. 7)',
    keywords: ['star pattern', 'number pattern', 'nested loop', 'continue', 'pass', 'pyramid'],
    algorithmSteps: [
      'Loop row from 1 to 4 and print ("*" * row) padded or spaced cleanly.',
      'Demonstrate continue by skipping even numbers in range(1, 6) to print odd numbers.',
      'Include a placeholder pass branch to show valid empty block syntax.',
    ],
    code: `rows = 4
for i in range(1, rows + 1):
    print(" " * (rows - i) + "* " * i)

odds = []
for n in range(1, 6):
    if n % 2 == 0:
        continue
    elif n == 99:
        pass
    odds.append(str(n))
print("Odd numbers:", ", ".join(odds))`,
    lineExplanations: [
      { lineNumber: 1, code: 'rows = 4', explanation: 'Defines pyramid height of 4 rows.' },
      { lineNumber: 2, code: 'for i in range(1, rows + 1):', explanation: 'Iterates row count i from 1 to 4.' },
      { lineNumber: 3, code: '    print(" " * (rows - i) + "* " * i)', explanation: 'Combines leading spaces and repeated "* " stars per row.' },
      { lineNumber: 6, code: 'for n in range(1, 6):', explanation: 'Loops n from 1 to 5.' },
      { lineNumber: 7, code: '    if n % 2 == 0:', explanation: 'Detects even numbers.' },
      { lineNumber: 8, code: '        continue', explanation: 'Skips appending even values and jumps to next loop cycle.' },
      { lineNumber: 10, code: '        pass', explanation: 'Null operation placeholder keeping empty elif syntactically valid.' },
      { lineNumber: 12, code: 'print("Odd numbers:", ", ".join(odds))', explanation: 'Prints the collected odd numbers.' },
    ],
    expectedOutput: `   * 
  * * 
 * * * 
* * * * 
Odd numbers: 1, 3, 5`,
  },

  // ===================== UNIT 3: FUNCTIONS & MODULAR PROGRAMMING =====================
  {
    id: 'u3-factorial-recursion',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Factorial Using Recursion',
    problemStatement:
      'Define a recursive Python function factorial(n) that computes n! and test it for n = 5.',
    bookSource: 'Think Python (Ch. 6)',
    keywords: ['factorial recursion', 'factorial', 'recursion', 'function', 'base case'],
    algorithmSteps: [
      'Define function factorial(n).',
      'Specify the base case: if n <= 1, return 1.',
      'Otherwise return n * factorial(n - 1).',
      'Call factorial(5) and print the computed result.',
    ],
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(5)
print(f"5! = {result}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'def factorial(n):', explanation: 'Declares function factorial accepting one parameter n.' },
      { lineNumber: 2, code: '    if n <= 1:', explanation: 'Base case stopping infinite recursion at 0! = 1 and 1! = 1.' },
      { lineNumber: 3, code: '        return 1', explanation: 'Returns 1 directly for base case.' },
      { lineNumber: 4, code: '    return n * factorial(n - 1)', explanation: 'Recursive step multiplying n by factorial of (n - 1).' },
      { lineNumber: 6, code: 'result = factorial(5)', explanation: 'Invokes factorial(5) -> 5 * 4 * 3 * 2 * 1 = 120.' },
      { lineNumber: 7, code: 'print(f"5! = {result}")', explanation: 'Prints 5! = 120.' },
    ],
    expectedOutput: `5! = 120`,
  },
  {
    id: 'u3-gcd-lcm',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Recursive Euclidean GCD & LCM Functions',
    problemStatement:
      'Write two modular functions gcd(a, b) using Euclid\'s recursive algorithm and lcm(a, b) = (a * b) // gcd(a, b).',
    bookSource: 'Think Python (Ch. 6)',
    keywords: ['gcd', 'lcm', 'recursion', 'euclidean', 'function'],
    algorithmSteps: [
      'Define gcd(a, b): if b == 0 return a; else return gcd(b, a % b).',
      'Define lcm(a, b) using (a * b) // gcd(a, b).',
      'Test both functions on 48 and 18 and print the answers.',
    ],
    code: `def gcd(a, b):
    if b == 0:
        return a
    return gcd(b, a % b)

def lcm(a, b):
    return (a * b) // gcd(a, b)

print("GCD(48, 18) =", gcd(48, 18))
print("LCM(48, 18) =", lcm(48, 18))`,
    lineExplanations: [
      { lineNumber: 1, code: 'def gcd(a, b):', explanation: 'Defines recursive Greatest Common Divisor function.' },
      { lineNumber: 2, code: '    if b == 0:', explanation: 'Base case: when remainder b reaches 0, a is the GCD.' },
      { lineNumber: 3, code: '        return a', explanation: 'Returns final divisor.' },
      { lineNumber: 4, code: '    return gcd(b, a % b)', explanation: 'Reduces problem size using Euclidean remainder a % b.' },
      { lineNumber: 6, code: 'def lcm(a, b):', explanation: 'Defines Least Common Multiple helper.' },
      { lineNumber: 7, code: '    return (a * b) // gcd(a, b)', explanation: 'Uses exact integer identity LCM * GCD = a * b.' },
      { lineNumber: 9, code: 'print("GCD(48, 18) =", gcd(48, 18))', explanation: 'Displays GCD = 6.' },
      { lineNumber: 10, code: 'print("LCM(48, 18) =", lcm(48, 18))', explanation: 'Displays LCM = 144.' },
    ],
    expectedOutput: `GCD(48, 18) = 6
LCM(48, 18) = 144`,
  },
  {
    id: 'u3-default-scope',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Default Arguments, Keyword Arguments & Scope',
    problemStatement:
      'Show how default parameter values, keyword arguments, and local vs global variable scope behave in Python functions.',
    bookSource: 'Python Crash Course (Ch. 8)',
    keywords: ['default arguments', 'keyword arguments', 'scope', 'local', 'global'],
    algorithmSteps: [
      'Define a global variable college = "FWU".',
      'Create function student_card(name, sem=1, dept="BCA") with default values.',
      'Call it once using positional args and once using keyword args, and inspect local vs global scope.',
    ],
    code: `college = "FWU"

def student_card(name, sem=1, dept="BCA"):
    tag = f"{name} | {dept} Sem-{sem} | {college}"
    return tag

print(student_card("Sita"))
print(student_card(dept="CSIT", name="Rohan", sem=2))`,
    lineExplanations: [
      { lineNumber: 1, code: 'college = "FWU"', explanation: 'Global variable accessible inside functions for reading.' },
      { lineNumber: 3, code: 'def student_card(name, sem=1, dept="BCA"):', explanation: 'Sets default values sem=1 and dept="BCA" when omitted by caller.' },
      { lineNumber: 4, code: '    tag = f"{name} | {dept} Sem-{sem} | {college}"', explanation: 'tag is a local variable existing only during the function call.' },
      { lineNumber: 5, code: '    return tag', explanation: 'Returns the formatted card string.' },
      { lineNumber: 7, code: 'print(student_card("Sita"))', explanation: 'Uses default values sem=1 and dept="BCA".' },
      { lineNumber: 8, code: 'print(student_card(dept="CSIT", name="Rohan", sem=2))', explanation: 'Passes arguments by keyword in any order.' },
    ],
    expectedOutput: `Sita | BCA Sem-1 | FWU
Rohan | CSIT Sem-2 | FWU`,
  },
  {
    id: 'u3-args-kwargs',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Variable Arguments with *args and **kwargs',
    problemStatement:
      'Write a function build_bill(*prices, **meta) that sums an arbitrary number of item prices (*args) and formats optional metadata (**kwargs).',
    bookSource: 'Python Crash Course (Ch. 8)',
    keywords: ['args', 'kwargs', 'variable arguments', 'arbitrary arguments', 'function'],
    algorithmSteps: [
      'Define build_bill(*prices, **meta) where prices collects positional values into a tuple and meta collects keyword pairs into a dict.',
      'Sum all numbers in prices using sum(prices).',
      'Read optional keys like customer from meta with .get() and print the bill summary.',
    ],
    code: `def build_bill(*prices, **meta):
    total = sum(prices)
    customer = meta.get("customer", "Guest")
    discount = meta.get("discount", 0)
    print(f"Customer: {customer} | Items: {len(prices)} | Net: {total - discount}")

build_bill(250, 120, 80, customer="Nabin", discount=50)`,
    lineExplanations: [
      { lineNumber: 1, code: 'def build_bill(*prices, **meta):', explanation: '*prices packs extra positional arguments; **meta packs extra keyword arguments.' },
      { lineNumber: 2, code: '    total = sum(prices)', explanation: 'Sums all item prices passed into *prices.' },
      { lineNumber: 3, code: '    customer = meta.get("customer", "Guest")', explanation: 'Safely reads customer name from **meta dict with fallback "Guest".' },
      { lineNumber: 4, code: '    discount = meta.get("discount", 0)', explanation: 'Reads optional discount value, defaulting to 0.' },
      { lineNumber: 5, code: '    print(f"Customer: {customer} | Items: {len(prices)} | Net: {total - discount}")', explanation: 'Prints item count and net payable total.' },
      { lineNumber: 7, code: 'build_bill(250, 120, 80, customer="Nabin", discount=50)', explanation: 'Calls build_bill with 3 prices and 2 keyword arguments.' },
    ],
    expectedOutput: `Customer: Nabin | Items: 3 | Net: 400`,
  },
  {
    id: 'u3-lambda-map-filter',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Lambda Functions with map() and filter()',
    problemStatement:
      'Use anonymous lambda functions with map() to square a list of numbers and filter() to keep only numbers greater than 10.',
    bookSource: 'Think Python (Ch. 19) & Python for Data Analysis',
    keywords: ['lambda', 'map', 'filter', 'anonymous function', 'higher order'],
    algorithmSteps: [
      'Create a list nums = [2, 3, 4, 5].',
      'Apply map(lambda x: x ** 2, nums) and convert to list.',
      'Apply filter(lambda x: x > 10, squares) and convert to list.',
      'Print both derived lists.',
    ],
    code: `nums = [2, 3, 4, 5]
squares = list(map(lambda x: x ** 2, nums))
above_ten = list(filter(lambda x: x > 10, squares))

print("Squares:", squares)
print("Above 10:", above_ten)`,
    lineExplanations: [
      { lineNumber: 1, code: 'nums = [2, 3, 4, 5]', explanation: 'Input list of base integers.' },
      { lineNumber: 2, code: 'squares = list(map(lambda x: x ** 2, nums))', explanation: 'Applies an inline lambda squaring function to every item in nums.' },
      { lineNumber: 3, code: 'above_ten = list(filter(lambda x: x > 10, squares))', explanation: 'Keeps only squared elements where x > 10 is True.' },
      { lineNumber: 5, code: 'print("Squares:", squares)', explanation: 'Displays [4, 9, 16, 25].' },
      { lineNumber: 6, code: 'print("Above 10:", above_ten)', explanation: 'Displays [16, 25].' },
    ],
    expectedOutput: `Squares: [4, 9, 16, 25]
Above 10: [16, 25]`,
  },
  {
    id: 'u3-modules-demo',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Using math & random Standard Modules',
    problemStatement:
      'Import math and random modules with seed(42) to compute a square root, factorial, and a reproducible random integer between 1 and 100.',
    bookSource: 'Python Crash Course (Ch. 8–9)',
    keywords: ['module', 'import', 'math', 'random', 'seed', 'sqrt'],
    algorithmSteps: [
      'Import math and random.',
      'Seed the pseudo-random generator with random.seed(42) for reproducible output.',
      'Compute math.sqrt(144), math.factorial(4), and random.randint(1, 100).',
      'Print all three outputs.',
    ],
    code: `import math
import random

random.seed(42)
lucky = random.randint(1, 100)
print("sqrt(2):", round(math.sqrt(2), 2))
print("4!:", math.factorial(4))
print("Lucky Draw (seed 42):", lucky)`,
    lineExplanations: [
      { lineNumber: 1, code: 'import math', explanation: 'Imports standard math library functions.' },
      { lineNumber: 2, code: 'import random', explanation: 'Imports random number generation utilities.' },
      { lineNumber: 4, code: 'random.seed(42)', explanation: 'Fixes the PRNG seed so randint produces the same repeatable result.' },
      { lineNumber: 5, code: 'lucky = random.randint(1, 100)', explanation: 'Picks a random integer in [1, 100].' },
      { lineNumber: 6, code: 'print("sqrt(2):", round(math.sqrt(2), 2))', explanation: 'Prints 1.41.' },
      { lineNumber: 7, code: 'print("4!:", math.factorial(4))', explanation: 'Prints 24.' },
      { lineNumber: 8, code: 'print("Lucky Draw (seed 42):", lucky)', explanation: 'Prints the seeded random integer (82).' },
    ],
    expectedOutput: `sqrt(2): 1.41
4!: 24
Lucky Draw (seed 42): 82`,
  },

  // ===================== UNIT 4: DATA STRUCTURES =====================
  {
    id: 'u4-string-palindrome',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'String Palindrome & Vowel Counter (Slicing)',
    problemStatement:
      'Check if a given word ("madam") is a palindrome using string slicing [::-1] and count the number of vowels in it.',
    bookSource: 'Think Python (Ch. 8)',
    keywords: ['palindrome', 'string', 'slicing', 'vowels', 'reverse'],
    algorithmSteps: [
      'Store word = "madam" and define vowels = "aeiou".',
      'Loop over each character in word.lower(); if it is in vowels, increment vowel_count.',
      'Compare word == word[::-1] to determine palindrome status and print both results.',
    ],
    code: `word = "madam"
vowels = "aeiou"
vowel_count = 0

for ch in word.lower():
    if ch in vowels:
        vowel_count += 1

status = "is a palindrome" if word == word[::-1] else "is not a palindrome"
print(f"{word} {status} | Vowels: {vowel_count}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'word = "madam"', explanation: 'Initializes input string word.' },
      { lineNumber: 2, code: 'vowels = "aeiou"', explanation: 'Reference string containing lowercase vowels.' },
      { lineNumber: 3, code: 'vowel_count = 0', explanation: 'Counter initialized to 0.' },
      { lineNumber: 5, code: 'for ch in word.lower():', explanation: 'Iterates character-by-character in lowercase.' },
      { lineNumber: 6, code: '    if ch in vowels:', explanation: 'Membership test checks if character is a vowel.' },
      { lineNumber: 7, code: '        vowel_count += 1', explanation: 'Increments vowel counter.' },
      { lineNumber: 9, code: 'status = "is a palindrome" if word == word[::-1] else "is not a palindrome"', explanation: 'Reverses word using slice [::-1] and compares via ternary expression.' },
      { lineNumber: 10, code: 'print(f"{word} {status} | Vowels: {vowel_count}")', explanation: 'Displays palindrome check and vowel count.' },
    ],
    expectedOutput: `madam is a palindrome | Vowels: 2`,
  },
  {
    id: 'u4-list-stats',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'List Slicing, Sorting & Second Largest Element',
    problemStatement:
      'Given a list of integers, remove duplicates, sort them, use slicing to extract the top two values, and print the second largest number.',
    bookSource: 'Python Crash Course (Ch. 3–4)',
    keywords: ['list', 'slicing', 'second largest', 'sort', 'sorted', 'duplicates'],
    algorithmSteps: [
      'Create list scores = [45, 88, 72, 88, 95, 63].',
      'Convert to set and back with sorted(set(scores)) to get ascending unique values.',
      'Index [-2] for second largest and slice [-3:] for the top 3 scores.',
    ],
    code: `scores = [45, 88, 72, 88, 95, 63]
unique_sorted = sorted(set(scores))

print("Sorted Unique:", unique_sorted)
print("Top 3:", unique_sorted[-3:])
print("Second Largest:", unique_sorted[-2])`,
    lineExplanations: [
      { lineNumber: 1, code: 'scores = [45, 88, 72, 88, 95, 63]', explanation: 'Creates a Python list with duplicate value 88.' },
      { lineNumber: 2, code: 'unique_sorted = sorted(set(scores))', explanation: 'set() strips duplicates; sorted() returns an ascending list.' },
      { lineNumber: 4, code: 'print("Sorted Unique:", unique_sorted)', explanation: 'Displays [45, 63, 72, 88, 95].' },
      { lineNumber: 5, code: 'print("Top 3:", unique_sorted[-3:])', explanation: 'Negative slice [-3:] fetches the last three elements.' },
      { lineNumber: 6, code: 'print("Second Largest:", unique_sorted[-2])', explanation: 'Negative index -2 gets the second item from the end (88).' },
    ],
    expectedOutput: `Sorted Unique: [45, 63, 72, 88, 95]
Top 3: [72, 88, 95]
Second Largest: 88`,
  },
  {
    id: 'u4-matrix-addition',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: '2x2 Matrix Addition Using Nested Lists',
    problemStatement:
      'Write a Python program to add two 2x2 matrices A and B represented as nested lists and print the resultant matrix row by row.',
    bookSource: 'Think Python (Ch. 10)',
    keywords: ['matrix addition', 'matrix', 'nested list', '2d list', 'row'],
    algorithmSteps: [
      'Define two 2x2 nested lists A and B and an empty result matrix.',
      'Loop over row index i in range(len(A)).',
      'For each row, build new_row by summing A[i][j] + B[i][j] for column j in range(len(A[0])).',
      'Append each new_row to result and print every row.',
    ],
    code: `A = [[1, 2], [3, 4]]
B = [[5, 6], [7, 8]]
result = []

for i in range(len(A)):
    row = []
    for j in range(len(A[0])):
        row.append(A[i][j] + B[i][j])
    result.append(row)

print("Matrix Sum:")
for r in result:
    print(r)`,
    lineExplanations: [
      { lineNumber: 1, code: 'A = [[1, 2], [3, 4]]', explanation: 'First 2x2 matrix stored as a list of row lists.' },
      { lineNumber: 2, code: 'B = [[5, 6], [7, 8]]', explanation: 'Second 2x2 matrix.' },
      { lineNumber: 3, code: 'result = []', explanation: 'Empty list to hold summed rows.' },
      { lineNumber: 5, code: 'for i in range(len(A)):', explanation: 'Outer loop iterates over row indices 0 and 1.' },
      { lineNumber: 6, code: '    row = []', explanation: 'Creates a fresh row list for each matrix row.' },
      { lineNumber: 7, code: '    for j in range(len(A[0])):', explanation: 'Inner loop iterates over column indices 0 and 1.' },
      { lineNumber: 8, code: '        row.append(A[i][j] + B[i][j])', explanation: 'Adds corresponding elements at (i, j).' },
      { lineNumber: 9, code: '    result.append(row)', explanation: 'Adds completed row to result matrix.' },
      { lineNumber: 12, code: 'for r in result:', explanation: 'Iterates through rows of result to print cleanly.' },
    ],
    expectedOutput: `Matrix Sum:
[6, 8]
[10, 12]`,
  },
  {
    id: 'u4-tuples',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Tuples, Unpacking & Euclidean Distance',
    problemStatement:
      'Store two 2D points as immutable tuples, unpack their (x, y) coordinates, and calculate the Euclidean distance between them.',
    bookSource: 'Think Python (Ch. 12) & Python Crash Course (Ch. 4)',
    keywords: ['tuple', 'unpacking', 'immutable', 'coordinates', 'distance'],
    algorithmSteps: [
      'Define point1 = (2, 3) and point2 = (5, 7) as tuples.',
      'Unpack coordinates using x1, y1 = point1 and x2, y2 = point2.',
      'Compute distance = math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2) and print.',
    ],
    code: `import math

p1 = (2, 3)
p2 = (5, 7)
x1, y1 = p1
x2, y2 = p2

dist = math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
print("Point 1:", p1)
print("Point 2:", p2)
print(f"Distance: {dist:.2f}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'import math', explanation: 'Imports math module for sqrt().' },
      { lineNumber: 3, code: 'p1 = (2, 3)', explanation: 'Creates an immutable tuple representing point (2, 3).' },
      { lineNumber: 4, code: 'p2 = (5, 7)', explanation: 'Creates tuple for second point (5, 7).' },
      { lineNumber: 5, code: 'x1, y1 = p1', explanation: 'Unpacks both values of tuple p1 into x1 and y1.' },
      { lineNumber: 6, code: 'x2, y2 = p2', explanation: 'Unpacks both values of tuple p2 into x2 and y2.' },
      { lineNumber: 8, code: 'dist = math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)', explanation: 'Applies Euclidean distance formula sqrt(dx^2 + dy^2).' },
      { lineNumber: 11, code: 'print(f"Distance: {dist:.2f}")', explanation: 'Prints Distance: 5.00.' },
    ],
    expectedOutput: `Point 1: (2, 3)
Point 2: (5, 7)
Distance: 5.00`,
  },
  {
    id: 'u4-set-operations',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Set Union, Intersection & Difference',
    problemStatement:
      'Create two sets of BCA programming clubs and compute their union, intersection, and difference.',
    bookSource: 'Think Python (Ch. 19)',
    keywords: ['set', 'union', 'intersection', 'difference', 'unique'],
    algorithmSteps: [
      'Initialize set python_club and set web_club using curly braces.',
      'Compute union with | (or .union()), intersection with &, and difference with -.',
      'Print sorted lists of each set result for deterministic display.',
    ],
    code: `python_club = {"Asha", "Bikash", "Nita", "Rohan"}
web_club = {"Nita", "Rohan", "Suman"}

print("Both Clubs:", sorted(python_club & web_club))
print("All Members:", sorted(python_club | web_club))
print("Only Python:", sorted(python_club - web_club))`,
    lineExplanations: [
      { lineNumber: 1, code: 'python_club = {"Asha", "Bikash", "Nita", "Rohan"}', explanation: 'Creates a set of unique student names.' },
      { lineNumber: 2, code: 'web_club = {"Nita", "Rohan", "Suman"}', explanation: 'Creates a second set of student names.' },
      { lineNumber: 4, code: 'print("Both Clubs:", sorted(python_club & web_club))', explanation: '& computes intersection (students in both clubs).' },
      { lineNumber: 5, code: 'print("All Members:", sorted(python_club | web_club))', explanation: '| computes union (all unique students across both clubs).' },
      { lineNumber: 6, code: 'print("Only Python:", sorted(python_club - web_club))', explanation: '- computes set difference (in python_club but not web_club).' },
    ],
    expectedOutput: `Both Clubs: ['Nita', 'Rohan']
All Members: ['Asha', 'Bikash', 'Nita', 'Rohan', 'Suman']
Only Python: ['Asha', 'Bikash']`,
  },
  {
    id: 'u4-dict-marks',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Dictionary Student Marks & Top Subject Finder',
    problemStatement:
      'Store BCA 1st Semester subject marks in a dictionary, calculate average marks, and identify the highest-scoring subject using .items().',
    bookSource: 'Python Crash Course (Ch. 6)',
    keywords: ['dictionary', 'dict', 'items', 'values', 'average', 'marks'],
    algorithmSteps: [
      'Create dictionary marks mapping course codes to numeric scores.',
      'Compute average = sum(marks.values()) / len(marks).',
      'Loop over sub, score in marks.items() to track the highest score and subject.',
      'Print the average and highest-scoring subject.',
    ],
    code: `marks = {
    "BCAM112": 82,
    "BCAC113": 79,
    "BCAC114": 91,
    "BCAC115": 81
}

avg = sum(marks.values()) / len(marks)
top_sub = ""
top_score = -1

for sub, score in marks.items():
    if score > top_score:
        top_score = score
        top_sub = sub

print(f"Average Marks: {avg:.2f}")
print(f"Top Subject: {top_sub} ({top_score})")`,
    lineExplanations: [
      { lineNumber: 1, code: 'marks = {', explanation: 'Opens a dictionary literal mapping course codes to marks.' },
      { lineNumber: 8, code: 'avg = sum(marks.values()) / len(marks)', explanation: 'Sums all dictionary values and divides by number of subjects.' },
      { lineNumber: 12, code: 'for sub, score in marks.items():', explanation: 'Unpacks each key-value pair from marks.' },
      { lineNumber: 13, code: '    if score > top_score:', explanation: 'Updates tracking variables when a higher mark is seen.' },
      { lineNumber: 17, code: 'print(f"Average Marks: {avg:.2f}")', explanation: 'Prints Average Marks: 83.25.' },
      { lineNumber: 18, code: 'print(f"Top Subject: {top_sub} ({top_score})")', explanation: 'Prints Top Subject: BCAC114 (91).' },
    ],
    expectedOutput: `Average Marks: 83.25
Top Subject: BCAC114 (91)`,
  },
  {
    id: 'u4-comprehensions',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'List & Dictionary Comprehensions',
    problemStatement:
      'Use a list comprehension to generate squares of even numbers from 1 to 10, and a dictionary comprehension to map words to their lengths.',
    bookSource: 'Python Crash Course (Ch. 4) & Think Python (Ch. 19)',
    keywords: ['list comprehension', 'dict comprehension', 'comprehension', 'squares'],
    algorithmSteps: [
      'Write [n ** 2 for n in range(1, 11) if n % 2 == 0] to build filtered squares.',
      'Define words = ["python", "bca", "code"].',
      'Write {w: len(w) for w in words} to construct the word-length dictionary.',
      'Print both structures.',
    ],
    code: `even_squares = [n ** 2 for n in range(1, 11) if n % 2 == 0]
words = ["python", "bca", "code"]
word_lengths = {w: len(w) for w in words}

print("Even Squares:", even_squares)
print("Word Lengths:", word_lengths)`,
    lineExplanations: [
      { lineNumber: 1, code: 'even_squares = [n ** 2 for n in range(1, 11) if n % 2 == 0]', explanation: 'Loops 1..10, filters even values, and squares each in one readable expression.' },
      { lineNumber: 2, code: 'words = ["python", "bca", "code"]', explanation: 'Sample list of words.' },
      { lineNumber: 3, code: 'word_lengths = {w: len(w) for w in words}', explanation: 'Dictionary comprehension creating key=word and value=length.' },
      { lineNumber: 5, code: 'print("Even Squares:", even_squares)', explanation: 'Displays [4, 16, 36, 64, 100].' },
      { lineNumber: 6, code: 'print("Word Lengths:", word_lengths)', explanation: 'Displays {\'python\': 6, \'bca\': 3, \'code\': 4}.' },
    ],
    expectedOutput: `Even Squares: [4, 16, 36, 64, 100]
Word Lengths: {'python': 6, 'bca': 3, 'code': 4}`,
  },

  // ===================== UNIT 5: EXCEPTION HANDLING & FILE OPERATIONS =====================
  {
    id: 'u5-try-except-finally',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Safe Division with try / except / finally',
    problemStatement:
      'Demonstrate exception handling using try, except ZeroDivisionError, and finally blocks so cleanup always executes even after an error.',
    bookSource: 'Python Crash Course (Ch. 10)',
    keywords: ['try', 'except', 'finally', 'ZeroDivisionError', 'exception handling'],
    algorithmSteps: [
      'Define function safe_divide(a, b).',
      'Inside try, compute and print a / b.',
      'Catch ZeroDivisionError and print a friendly error message.',
      'Use finally to log that the operation block finished.',
    ],
    code: `def safe_divide(a, b):
    try:
        res = a / b
        print(f"{a} / {b} = {res}")
    except ZeroDivisionError:
        print("Error: Cannot divide by zero!")
    finally:
        print("Division check completed.")

safe_divide(10, 2)
safe_divide(10, 0)`,
    lineExplanations: [
      { lineNumber: 1, code: 'def safe_divide(a, b):', explanation: 'Defines a division wrapper function.' },
      { lineNumber: 2, code: '    try:', explanation: 'Marks code that could raise a runtime exception.' },
      { lineNumber: 3, code: '        res = a / b', explanation: 'Performs division; raises ZeroDivisionError if b == 0.' },
      { lineNumber: 5, code: '    except ZeroDivisionError:', explanation: 'Catches division-by-zero specifically instead of crashing.' },
      { lineNumber: 7, code: '    finally:', explanation: 'Always executes whether an exception occurred or not.' },
      { lineNumber: 10, code: 'safe_divide(10, 2)', explanation: 'Succeeds and prints 5, then runs finally.' },
      { lineNumber: 11, code: 'safe_divide(10, 0)', explanation: 'Triggers except block, then still runs finally.' },
    ],
    expectedOutput: `10 / 2 = 5
Division check completed.
Error: Cannot divide by zero!
Division check completed.`,
  },
  {
    id: 'u5-value-error',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Parsing Integer Input Safely (ValueError)',
    problemStatement:
      'Iterate over mixed string entries ["45", "abc", "92"] and convert valid numbers to integers while catching ValueError for non-numeric strings.',
    bookSource: 'Python Crash Course (Ch. 10)',
    keywords: ['ValueError', 'try', 'except', 'validation', 'int'],
    algorithmSteps: [
      'Create a list of raw inputs raw_items = ["45", "abc", "92"].',
      'For each item, try converting int(item) and append to valid_nums.',
      'If ValueError occurs, catch it and report which entry was skipped.',
      'Print the list of successfully parsed numbers.',
    ],
    code: `raw_items = ["45", "abc", "92"]
valid_nums = []

for item in raw_items:
    try:
        valid_nums.append(int(item))
    except ValueError:
        print(f"Skipping invalid number: {item}")

print("Valid Integers:", valid_nums)`,
    lineExplanations: [
      { lineNumber: 1, code: 'raw_items = ["45", "abc", "92"]', explanation: 'Mix of valid numeric strings and invalid text.' },
      { lineNumber: 2, code: 'valid_nums = []', explanation: 'Stores successfully converted integers.' },
      { lineNumber: 4, code: 'for item in raw_items:', explanation: 'Processes each raw entry.' },
      { lineNumber: 6, code: '        valid_nums.append(int(item))', explanation: 'Raises ValueError when item is "abc".' },
      { lineNumber: 7, code: '    except ValueError:', explanation: 'Handles invalid literal for int() gracefully.' },
      { lineNumber: 10, code: 'print("Valid Integers:", valid_nums)', explanation: 'Displays [45, 92].' },
    ],
    expectedOutput: `Skipping invalid number: abc
Valid Integers: [45, 92]`,
  },
  {
    id: 'u5-custom-exception',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Custom Exception Class & raise Statement',
    problemStatement:
      'Create a user-defined exception class InvalidMarksError inheriting from Exception, raise it when marks are outside 0..100, and catch it with except.',
    bookSource: 'Think Python (Ch. 15–18)',
    keywords: ['custom exception', 'raise', 'Exception', 'class', 'validation'],
    algorithmSteps: [
      'Define class InvalidMarksError(Exception): pass.',
      'Write validate_marks(m) that raises InvalidMarksError if m < 0 or m > 100.',
      'Call validate_marks inside a try-except block with both valid (88) and invalid (115) values.',
    ],
    code: `class InvalidMarksError(Exception):
    pass

def validate_marks(m):
    if m < 0 or m > 100:
        raise InvalidMarksError(f"Marks {m} must be between 0 and 100")
    return f"Accepted marks: {m}"

for score in [88, 115]:
    try:
        print(validate_marks(score))
    except InvalidMarksError as err:
        print("Caught Custom Error:", err)`,
    lineExplanations: [
      { lineNumber: 1, code: 'class InvalidMarksError(Exception):', explanation: 'Defines a new exception type derived from built-in Exception.' },
      { lineNumber: 2, code: '    pass', explanation: 'Inherits standard Exception behavior with no extra methods needed.' },
      { lineNumber: 4, code: 'def validate_marks(m):', explanation: 'Validation helper function.' },
      { lineNumber: 5, code: '    if m < 0 or m > 100:', explanation: 'Checks domain constraint for exam marks.' },
      { lineNumber: 6, code: '        raise InvalidMarksError(f"Marks {m} must be between 0 and 100")', explanation: 'Explicitly throws the custom exception with a clear message.' },
      { lineNumber: 12, code: '    except InvalidMarksError as err:', explanation: 'Catches our custom exception and binds its message to err.' },
    ],
    expectedOutput: `Accepted marks: 88
Caught Custom Error: Marks 115 must be between 0 and 100`,
  },
  {
    id: 'u5-file-word-count',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Write & Read Text File — Line & Word Count (with open)',
    problemStatement:
      'Write lines into a file "notes.txt" using with open(..., "w"), then reopen it in "r" mode to count total lines and words.',
    bookSource: 'Python Crash Course (Ch. 10) & Think Python (Ch. 14)',
    keywords: ['file word count', 'file', 'with open', 'word count', 'read', 'write'],
    algorithmSteps: [
      'Open "notes.txt" in write mode ("w") using a with statement and write two lines of text.',
      'Reopen "notes.txt" in read mode ("r") and read its contents via f.read().',
      'Split into lines via .splitlines() and words via .split().',
      'Print total line count and total word count.',
    ],
    code: `with open("notes.txt", "w") as f:
    f.write("Python is fun and clean\\nFWU BCA Semester One\\n")

with open("notes.txt", "r") as f:
    content = f.read()

lines = content.strip().splitlines()
words = content.split()
print("Lines:", len(lines))
print("Words:", len(words))`,
    lineExplanations: [
      { lineNumber: 1, code: 'with open("notes.txt", "w") as f:', explanation: 'Opens notes.txt for writing and closes it automatically on block exit.' },
      { lineNumber: 2, code: '    f.write("Python is fun and clean\\nFWU BCA Semester One\\n")', explanation: 'Writes two newline-separated sentences into the file.' },
      { lineNumber: 4, code: 'with open("notes.txt", "r") as f:', explanation: 'Reopens notes.txt in read-only mode.' },
      { lineNumber: 5, code: '    content = f.read()', explanation: 'Reads the full text string from the file.' },
      { lineNumber: 7, code: 'lines = content.strip().splitlines()', explanation: 'Breaks text into individual non-empty lines.' },
      { lineNumber: 8, code: 'words = content.split()', explanation: 'Splits text by whitespace to produce a list of words.' },
      { lineNumber: 9, code: 'print("Lines:", len(lines))', explanation: 'Prints total lines (2).' },
      { lineNumber: 10, code: 'print("Words:", len(words))', explanation: 'Prints total words (9).' },
    ],
    expectedOutput: `Lines: 2
Words: 9`,
  },
  {
    id: 'u5-csv-reader',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Read & Analyze CSV File Using csv Module',
    problemStatement:
      'Use Python\'s csv module and with open("students.csv", "r") to parse student records and list students scoring above 80.',
    bookSource: 'Python Crash Course (Ch. 16)',
    keywords: ['csv', 'file', 'DictReader', 'with open', 'students.csv'],
    algorithmSteps: [
      'Write sample student rows into "students.csv" using with open(..., "w").',
      'Import csv and open "students.csv" in "r" mode.',
      'Use csv.DictReader(f) to iterate rows by column header and filter Marks > 80.',
    ],
    code: `import csv

with open("students.csv", "w") as f:
    f.write("Name,Dept,Marks\\nAarav,BCA,86\\nBina,BCA,74\\nChirag,BCA,92\\n")

with open("students.csv", "r") as f:
    reader = csv.DictReader(f)
    for row in reader:
        if int(row["Marks"]) > 80:
            print(f"{row['Name']} ({row['Dept']}): {row['Marks']}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'import csv', explanation: 'Imports standard CSV parser library.' },
      { lineNumber: 3, code: 'with open("students.csv", "w") as f:', explanation: 'Creates a sample CSV file in sandbox storage.' },
      { lineNumber: 6, code: 'with open("students.csv", "r") as f:', explanation: 'Opens the CSV file for reading.' },
      { lineNumber: 7, code: '    reader = csv.DictReader(f)', explanation: 'Maps each CSV row into a dictionary keyed by header names.' },
      { lineNumber: 9, code: '        if int(row["Marks"]) > 80:', explanation: 'Converts string column "Marks" to int and filters > 80.' },
      { lineNumber: 10, code: '            print(f"{row[\'Name\']} ({row[\'Dept\']}): {row[\'Marks\']}")', explanation: 'Prints matching honor-roll students.' },
    ],
    expectedOutput: `Aarav (BCA): 86
Chirag (BCA): 92`,
  },
  {
    id: 'u5-json-file',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'Save & Load JSON Configuration (json Module)',
    problemStatement:
      'Serialize a Python dictionary to "config.json" using json.dump() and load it back using json.load().',
    bookSource: 'Python Crash Course (Ch. 10)',
    keywords: ['json', 'dump', 'load', 'dumps', 'file', 'serialization'],
    algorithmSteps: [
      'Import json and create a dictionary course with code, title, and credits.',
      'Open "config.json" in "w" mode and write JSON with json.dump(course, f).',
      'Reopen "config.json" in "r" mode and parse back into a dictionary with json.load(f).',
      'Print the restored dictionary fields.',
    ],
    code: `import json

course = {"code": "BCAC114", "title": "Python Programming", "credits": 3}

with open("config.json", "w") as f:
    json.dump(course, f)

with open("config.json", "r") as f:
    loaded = json.load(f)

print("Loaded Code:", loaded["code"])
print("Loaded Title:", loaded["title"])`,
    lineExplanations: [
      { lineNumber: 1, code: 'import json', explanation: 'Imports Python\'s built-in JSON encoder/decoder.' },
      { lineNumber: 3, code: 'course = {"code": "BCAC114", "title": "Python Programming", "credits": 3}', explanation: 'Creates a Python dict to persist.' },
      { lineNumber: 5, code: 'with open("config.json", "w") as f:', explanation: 'Opens config.json for writing.' },
      { lineNumber: 6, code: '    json.dump(course, f)', explanation: 'Serializes the Python dict into JSON text inside file f.' },
      { lineNumber: 8, code: 'with open("config.json", "r") as f:', explanation: 'Opens config.json for reading.' },
      { lineNumber: 9, code: '    loaded = json.load(f)', explanation: 'Deserializes JSON back into a Python dictionary.' },
      { lineNumber: 11, code: 'print("Loaded Code:", loaded["code"])', explanation: 'Verifies restored key access.' },
    ],
    expectedOutput: `Loaded Code: BCAC114
Loaded Title: Python Programming`,
  },

  // ===================== UNIT 6: PYTHON LIBRARIES (NUMPY, PANDAS, MATPLOTLIB) =====================
  {
    id: 'u6-numpy-arrays',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'NumPy Array Creation, Vectorized Math & Stats',
    problemStatement:
      'Use NumPy to store student marks in an ndarray, add 5 bonus marks vectorized, and compute total, mean, and max score.',
    bookSource: 'Python for Data Analysis (Ch. 4)',
    keywords: ['numpy', 'array', 'mean', 'sum', 'vectorized', 'ndarray'],
    algorithmSteps: [
      'Import numpy as np.',
      'Create a 1D array marks = np.array([70, 80, 65, 90]).',
      'Add scalar 5 to every element via marks + 5 (broadcasting).',
      'Compute np.sum(bonus), np.mean(bonus), and np.max(bonus).',
    ],
    code: `import numpy as np

marks = np.array([70, 80, 65, 90])
bonus = marks + 5

print("Bonus Marks:", bonus)
print("Sum:", np.sum(bonus))
print("Mean:", np.mean(bonus))
print("Max:", np.max(bonus))`,
    lineExplanations: [
      { lineNumber: 1, code: 'import numpy as np', explanation: 'Standard NumPy alias np.' },
      { lineNumber: 3, code: 'marks = np.array([70, 80, 65, 90])', explanation: 'Creates a homogeneous 1D NumPy ndarray.' },
      { lineNumber: 4, code: 'bonus = marks + 5', explanation: 'Vectorized broadcasting adds 5 to every element without a Python loop.' },
      { lineNumber: 6, code: 'print("Bonus Marks:", bonus)', explanation: 'Prints [75 85 70 95].' },
      { lineNumber: 7, code: 'print("Sum:", np.sum(bonus))', explanation: 'Sums all array values (325).' },
      { lineNumber: 8, code: 'print("Mean:", np.mean(bonus))', explanation: 'Computes arithmetic mean (81.25).' },
      { lineNumber: 9, code: 'print("Max:", np.max(bonus))', explanation: 'Finds highest element (95).' },
    ],
    expectedOutput: `Bonus Marks: [75, 85, 70, 95]
Sum: 325
Mean: 81.25
Max: 95`,
  },
  {
    id: 'u6-numpy-matrix',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'NumPy 2D Matrix Shape, Slicing & Dot Product',
    problemStatement:
      'Create two 2x2 NumPy matrices, display shape and transpose, slice the first row, and compute their matrix product using np.dot().',
    bookSource: 'Python for Data Analysis (Ch. 4)',
    keywords: ['numpy', 'matrix', 'dot', 'transpose', 'slicing', 'shape'],
    algorithmSteps: [
      'Import numpy as np and define 2x2 matrices A and B.',
      'Inspect A.shape and compute transpose np.transpose(A).',
      'Compute matrix product prod = np.dot(A, B) and print it.',
    ],
    code: `import numpy as np

A = np.array([[1, 2], [3, 4]])
B = np.array([[2, 0], [1, 3]])
prod = np.dot(A, B)

print("Shape:", A.shape)
print("Transpose A:", np.transpose(A))
print("Dot Product:", prod)`,
    lineExplanations: [
      { lineNumber: 1, code: 'import numpy as np', explanation: 'Imports NumPy library.' },
      { lineNumber: 3, code: 'A = np.array([[1, 2], [3, 4]])', explanation: 'Constructs a 2x2 matrix A.' },
      { lineNumber: 4, code: 'B = np.array([[2, 0], [1, 3]])', explanation: 'Constructs a 2x2 matrix B.' },
      { lineNumber: 5, code: 'prod = np.dot(A, B)', explanation: 'Performs true matrix multiplication A x B.' },
      { lineNumber: 7, code: 'print("Shape:", A.shape)', explanation: 'Displays tuple (2, 2).' },
      { lineNumber: 8, code: 'print("Transpose A:", np.transpose(A))', explanation: 'Swaps rows and columns of A.' },
      { lineNumber: 9, code: 'print("Dot Product:", prod)', explanation: 'Displays [[4, 6], [10, 12]].' },
    ],
    expectedOutput: `Shape: (2, 2)
Transpose A: [[1, 3], [2, 4]]
Dot Product: [[4, 6], [10, 12]]`,
  },
  {
    id: 'u6-pandas-series',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'Pandas Series & Boolean Filtering',
    problemStatement:
      'Create a labeled Pandas Series of subject credits/scores, compute its average, and filter entries greater than 80.',
    bookSource: 'Python for Data Analysis (Ch. 5)',
    keywords: ['pandas', 'series', 'filter', 'mean', 'index'],
    algorithmSteps: [
      'Import pandas as pd.',
      'Build a Series s from values and subject code labels.',
      'Compute s.mean() and filter s[s > 80].',
    ],
    code: `import pandas as pd

s = pd.Series([82, 76, 91, 88], index=["Math", "C", "Python", "Web"])
print("Mean Score:", s.mean())
print("Above 80:")
print(s[s > 80])`,
    lineExplanations: [
      { lineNumber: 1, code: 'import pandas as pd', explanation: 'Standard Pandas import alias pd.' },
      { lineNumber: 3, code: 's = pd.Series([82, 76, 91, 88], index=["Math", "C", "Python", "Web"])', explanation: 'Creates a 1D labeled Series pairing subjects with scores.' },
      { lineNumber: 4, code: 'print("Mean Score:", s.mean())', explanation: 'Calculates average of Series values (84.25).' },
      { lineNumber: 6, code: 'print(s[s > 80])', explanation: 'Boolean mask keeps only subjects scoring above 80.' },
    ],
    expectedOutput: `Mean Score: 84.25
Above 80:
Math      82
Python    91
Web       88`,
  },
  {
    id: 'u6-pandas-dataframe',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'Pandas DataFrame Filter & GroupBy Mean',
    problemStatement:
      'Create a Pandas DataFrame of students, filter students with Marks >= 80, and compute average marks grouped by Dept.',
    bookSource: 'Python for Data Analysis (Ch. 5, 10)',
    keywords: ['pandas dataframe filter', 'pandas', 'dataframe', 'filter', 'groupby', 'mean'],
    algorithmSteps: [
      'Import pandas as pd.',
      'Create dictionary data and convert it via pd.DataFrame(data).',
      'Filter rows where df["Marks"] >= 80.',
      'Group by "Dept" and compute mean Marks via df.groupby("Dept")["Marks"].mean().',
    ],
    code: `import pandas as pd

data = {
    "Name": ["Asha", "Bikash", "Nita", "Rohan"],
    "Dept": ["BCA", "CSIT", "BCA", "CSIT"],
    "Marks": [86, 74, 92, 84]
}
df = pd.DataFrame(data)

print("Top Performers (Marks >= 80):")
print(df[df["Marks"] >= 80])
print("Dept Average:")
print(df.groupby("Dept")["Marks"].mean())`,
    lineExplanations: [
      { lineNumber: 1, code: 'import pandas as pd', explanation: 'Imports Pandas library as pd.' },
      { lineNumber: 3, code: 'data = {', explanation: 'Dictionary where each key is a DataFrame column.' },
      { lineNumber: 8, code: 'df = pd.DataFrame(data)', explanation: 'Constructs a 2D tabular DataFrame from dictionary columns.' },
      { lineNumber: 11, code: 'print(df[df["Marks"] >= 80])', explanation: 'Boolean row filter returning only students with Marks >= 80.' },
      { lineNumber: 13, code: 'print(df.groupby("Dept")["Marks"].mean())', explanation: 'Splits rows by Dept and averages Marks per department.' },
    ],
    expectedOutput: `Top Performers (Marks >= 80):
      Name  Dept  Marks
0     Asha   BCA     86
2     Nita   BCA     92
3    Rohan  CSIT     84
Dept Average:
BCA     89.0
CSIT    79.0`,
  },
  {
    id: 'u6-matplotlib-line',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'Matplotlib Line Chart — Weekly Study Hours',
    problemStatement:
      'Plot a line chart showing study hours across weekdays using matplotlib.pyplot with title and axis labels.',
    bookSource: 'Python for Data Analysis (Ch. 9) & Python Crash Course (Ch. 15)',
    keywords: ['matplotlib', 'plot', 'line chart', 'pyplot', 'plt', 'visualization'],
    algorithmSteps: [
      'Import matplotlib.pyplot as plt.',
      'Define x-axis days and y-axis hours lists.',
      'Call plt.plot(days, hours), set title, xlabel, and ylabel.',
      'Render the chart using plt.show().',
    ],
    code: `import matplotlib.pyplot as plt

days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
hours = [3, 4, 3.5, 5, 4.5]

plt.plot(days, hours)
plt.title("Weekly Python Study Hours")
plt.xlabel("Day")
plt.ylabel("Hours")
plt.show()`,
    lineExplanations: [
      { lineNumber: 1, code: 'import matplotlib.pyplot as plt', explanation: 'Imports pyplot plotting interface as plt.' },
      { lineNumber: 3, code: 'days = ["Mon", "Tue", "Wed", "Thu", "Fri"]', explanation: 'Category labels for the horizontal x-axis.' },
      { lineNumber: 4, code: 'hours = [3, 4, 3.5, 5, 4.5]', explanation: 'Numeric y-axis values.' },
      { lineNumber: 6, code: 'plt.plot(days, hours)', explanation: 'Plots a continuous line graph connecting (day, hours) points.' },
      { lineNumber: 7, code: 'plt.title("Weekly Python Study Hours")', explanation: 'Sets the chart heading.' },
      { lineNumber: 8, code: 'plt.xlabel("Day")', explanation: 'Labels the horizontal axis.' },
      { lineNumber: 9, code: 'plt.ylabel("Hours")', explanation: 'Labels the vertical axis.' },
      { lineNumber: 10, code: 'plt.show()', explanation: 'Displays the rendered figure.' },
    ],
    expectedOutput: `[Matplotlib Figure: Line Chart — "Weekly Python Study Hours" (5 points)]`,
  },
  {
    id: 'u6-matplotlib-bar',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'Matplotlib Bar Chart — BCA Subject Marks',
    problemStatement:
      'Create a bar chart comparing marks across 4 BCA 1st Semester subjects using plt.bar() and plt.show().',
    bookSource: 'Python for Data Analysis (Ch. 9)',
    keywords: ['matplotlib', 'bar chart', 'scatter', 'pyplot', 'plt', 'visualization'],
    algorithmSteps: [
      'Import matplotlib.pyplot as plt.',
      'Create subject labels and corresponding marks list.',
      'Plot bars with plt.bar(subjects, marks), add labels, and call plt.show().',
    ],
    code: `import matplotlib.pyplot as plt

subjects = ["BCAM112", "BCAC113", "BCAC114", "BCAC115"]
marks = [82, 79, 91, 84]

plt.bar(subjects, marks)
plt.title("BCA Sem 1 Marks Comparison")
plt.xlabel("Subject")
plt.ylabel("Marks")
plt.show()`,
    lineExplanations: [
      { lineNumber: 1, code: 'import matplotlib.pyplot as plt', explanation: 'Loads Matplotlib pyplot interface.' },
      { lineNumber: 3, code: 'subjects = ["BCAM112", "BCAC113", "BCAC114", "BCAC115"]', explanation: 'Bar category names.' },
      { lineNumber: 4, code: 'marks = [82, 79, 91, 84]', explanation: 'Bar heights representing student scores.' },
      { lineNumber: 6, code: 'plt.bar(subjects, marks)', explanation: 'Draws vertical bars for each subject.' },
      { lineNumber: 7, code: 'plt.title("BCA Sem 1 Marks Comparison")', explanation: 'Sets figure title.' },
      { lineNumber: 10, code: 'plt.show()', explanation: 'Displays the bar chart.' },
    ],
    expectedOutput: `[Matplotlib Figure: Bar Chart — "BCA Sem 1 Marks Comparison" (4 bars)]`,
  },
  // ===================== EXTRA CLASSIC BCA LAB PROBLEMS (UP TO 38) =====================
  {
    id: 'u2-mult-table',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Multiplication Table Generator (for Loop)',
    problemStatement:
      'Print the multiplication table of 7 from 7 x 1 up to 7 x 5 using a for loop.',
    bookSource: 'Python Crash Course (Ch. 4)',
    keywords: ['multiplication table', 'table', 'for loop', 'range'],
    algorithmSteps: [
      'Set n = 7.',
      'Loop i from 1 to 5 using range(1, 6).',
      'Print formatted equation f"{n} x {i} = {n * i}".',
    ],
    code: `n = 7
for i in range(1, 6):
    print(f"{n} x {i} = {n * i}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'n = 7', explanation: 'Base multiplier.' },
      { lineNumber: 2, code: 'for i in range(1, 6):', explanation: 'Loops i through 1, 2, 3, 4, 5.' },
      { lineNumber: 3, code: '    print(f"{n} x {i} = {n * i}")', explanation: 'Displays each multiplication row.' },
    ],
    expectedOutput: `7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35`,
  },
  {
    id: 'u2-sum-natural',
    unit: 2,
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Sum of First N Natural Numbers & Digit Sum',
    problemStatement:
      'Compute the sum of digits of integer 4567 using a while loop and compare with the sum of 1..10.',
    bookSource: 'Think Python (Ch. 7)',
    keywords: ['sum of digits', 'natural numbers', 'while', 'accumulator'],
    algorithmSteps: [
      'Initialize num = 4567 and digit_sum = 0.',
      'Repeatedly add num % 10 to digit_sum and floor-divide num by 10.',
      'Print the final digit sum.',
    ],
    code: `num = 4567
digit_sum = 0
while num > 0:
    digit_sum += num % 10
    num //= 10

print("Sum of digits of 4567:", digit_sum)`,
    lineExplanations: [
      { lineNumber: 1, code: 'num = 4567', explanation: 'Input integer whose digits will be summed.' },
      { lineNumber: 2, code: 'digit_sum = 0', explanation: 'Accumulator initialized to zero.' },
      { lineNumber: 3, code: 'while num > 0:', explanation: 'Runs while digits remain.' },
      { lineNumber: 4, code: '    digit_sum += num % 10', explanation: 'Extracts and adds the rightmost digit.' },
      { lineNumber: 5, code: '    num //= 10', explanation: 'Discards the processed rightmost digit.' },
      { lineNumber: 7, code: 'print("Sum of digits of 4567:", digit_sum)', explanation: 'Prints 22 (4 + 5 + 6 + 7).' },
    ],
    expectedOutput: `Sum of digits of 4567: 22`,
  },
  {
    id: 'u3-fib-recursion',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Recursive Fibonacci Term & List Builder',
    problemStatement:
      'Write a recursive function fib(n) to compute the nth Fibonacci number and print the first 7 terms.',
    bookSource: 'Think Python (Ch. 6)',
    keywords: ['fibonacci recursion', 'recursion', 'function', 'fibonacci'],
    algorithmSteps: [
      'Define fib(n): return n if n <= 1 else fib(n - 1) + fib(n - 2).',
      'Use a list comprehension [fib(i) for i in range(7)] to generate the first 7 terms.',
      'Print the resulting list.',
    ],
    code: `def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

series = [fib(i) for i in range(7)]
print("Recursive Fibonacci:", series)`,
    lineExplanations: [
      { lineNumber: 1, code: 'def fib(n):', explanation: 'Declares recursive Fibonacci function.' },
      { lineNumber: 2, code: '    if n <= 1:', explanation: 'Base cases: fib(0) = 0 and fib(1) = 1.' },
      { lineNumber: 3, code: '        return n', explanation: 'Returns 0 or 1 directly.' },
      { lineNumber: 4, code: '    return fib(n - 1) + fib(n - 2)', explanation: 'Sums previous two recursive Fibonacci calls.' },
      { lineNumber: 6, code: 'series = [fib(i) for i in range(7)]', explanation: 'Builds list for i = 0..6.' },
      { lineNumber: 7, code: 'print("Recursive Fibonacci:", series)', explanation: 'Prints [0, 1, 1, 2, 3, 5, 8].' },
    ],
    expectedOutput: `Recursive Fibonacci: [0, 1, 1, 2, 3, 5, 8]`,
  },
  {
    id: 'u4-word-freq',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Word Frequency Counter Using Dictionary',
    problemStatement:
      'Count how many times each word appears in a sentence using split() and a Python dictionary.',
    bookSource: 'Think Python (Ch. 11)',
    keywords: ['word frequency', 'dictionary', 'count', 'histogram', 'split'],
    algorithmSteps: [
      'Split the lowercase sentence into a list of words.',
      'Initialize empty dictionary freq = {}.',
      'Loop over each word and update freq[w] = freq.get(w, 0) + 1.',
      'Print the word frequency dictionary.',
    ],
    code: `text = "bca python lab makes python easy"
freq = {}

for w in text.split():
    freq[w] = freq.get(w, 0) + 1

print("Word Frequency:", freq)`,
    lineExplanations: [
      { lineNumber: 1, code: 'text = "bca python lab makes python easy"', explanation: 'Sample sentence with repeated word "python".' },
      { lineNumber: 2, code: 'freq = {}', explanation: 'Empty dictionary mapping word -> count.' },
      { lineNumber: 4, code: 'for w in text.split():', explanation: 'Splits sentence on spaces and iterates each word.' },
      { lineNumber: 5, code: '    freq[w] = freq.get(w, 0) + 1', explanation: 'Fetches current count (or 0 if unseen) and adds 1.' },
      { lineNumber: 7, code: 'print("Word Frequency:", freq)', explanation: 'Displays word counts.' },
    ],
    expectedOutput: `Word Frequency: {'bca': 1, 'python': 2, 'lab': 1, 'makes': 1, 'easy': 1}`,
  },
  {
    id: 'u1-bitwise-ops',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Bitwise AND, OR, XOR & Shift Operators',
    problemStatement:
      'Demonstrate bitwise operators (&, |, ^, <<, >>) on two integers a = 6 (0110) and b = 3 (0011).',
    bookSource: 'Think Python (Ch. 2)',
    keywords: ['bitwise', 'and', 'or', 'xor', 'shift', 'operators'],
    algorithmSteps: [
      'Assign a = 6 and b = 3.',
      'Evaluate a & b, a | b, a ^ b, and a << 1.',
      'Print each integer result.',
    ],
    code: `a = 6
b = 3
print("a & b =", a & b)
print("a | b =", a | b)
print("a ^ b =", a ^ b)
print("a << 1 =", a << 1)`,
    lineExplanations: [
      { lineNumber: 1, code: 'a = 6', explanation: 'Binary 0110.' },
      { lineNumber: 2, code: 'b = 3', explanation: 'Binary 0011.' },
      { lineNumber: 3, code: 'print("a & b =", a & b)', explanation: 'Bitwise AND gives 0010 (2).' },
      { lineNumber: 4, code: 'print("a | b =", a | b)', explanation: 'Bitwise OR gives 0111 (7).' },
      { lineNumber: 5, code: 'print("a ^ b =", a ^ b)', explanation: 'Bitwise XOR gives 0101 (5).' },
      { lineNumber: 6, code: 'print("a << 1 =", a << 1)', explanation: 'Left shift by 1 bit multiplies by 2 (12).' },
    ],
    expectedOutput: `a & b = 2
a | b = 7
a ^ b = 5
a << 1 = 12`,
  },
  {
    id: 'u3-prime-range-fn',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Generate All Prime Numbers in a Range (Function)',
    problemStatement:
      'Write a helper function is_prime(n) and use it to list all prime numbers between 10 and 30.',
    bookSource: 'Python Crash Course (Ch. 8)',
    keywords: ['prime number', 'prime range', 'function', 'list comprehension'],
    algorithmSteps: [
      'Define is_prime(n) returning False if n < 2, or checking divisors 2..n-1.',
      'Collect [x for x in range(10, 31) if is_prime(x)].',
      'Print the prime list.',
    ],
    code: `def is_prime(n):
    if n < 2:
        return False
    for i in range(2, n):
        if n % i == 0:
            return False
    return True

primes = [x for x in range(10, 31) if is_prime(x)]
print("Primes (10-30):", primes)`,
    lineExplanations: [
      { lineNumber: 1, code: 'def is_prime(n):', explanation: 'Reusable predicate function returning True/False.' },
      { lineNumber: 2, code: '    if n < 2:', explanation: '0 and 1 are not prime.' },
      { lineNumber: 4, code: '    for i in range(2, n):', explanation: 'Checks all candidate divisors.' },
      { lineNumber: 6, code: '            return False', explanation: 'Exits immediately if any divisor divides n.' },
      { lineNumber: 7, code: '    return True', explanation: 'Executed only if no divisor was found.' },
      { lineNumber: 9, code: 'primes = [x for x in range(10, 31) if is_prime(x)]', explanation: 'Filters 10..30 keeping only prime numbers.' },
      { lineNumber: 10, code: 'print("Primes (10-30):", primes)', explanation: 'Prints [11, 13, 17, 19, 23, 29].' },
    ],
    expectedOutput: `Primes (10-30): [11, 13, 17, 19, 23, 29]`,
  },
  {
    id: 'u4-linear-search',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Linear Search with enumerate() on a List',
    problemStatement:
      'Search for a target value (35) in a list using enumerate() and print its index position or a not-found message.',
    bookSource: 'Python Crash Course (Ch. 4)',
    keywords: ['linear search', 'enumerate', 'list', 'search', 'index'],
    algorithmSteps: [
      'Define list items = [12, 24, 35, 48, 50] and target = 35.',
      'Loop over idx, val in enumerate(items).',
      'When val == target, store found_idx = idx and break.',
      'Print the index position.',
    ],
    code: `items = [12, 24, 35, 48, 50]
target = 35
found_idx = -1

for idx, val in enumerate(items):
    if val == target:
        found_idx = idx
        break

print(f"Target {target} found at index: {found_idx}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'items = [12, 24, 35, 48, 50]', explanation: 'List to search sequentially.' },
      { lineNumber: 2, code: 'target = 35', explanation: 'Value we want to locate.' },
      { lineNumber: 3, code: 'found_idx = -1', explanation: 'Sentinel value indicating not found yet.' },
      { lineNumber: 5, code: 'for idx, val in enumerate(items):', explanation: 'enumerate() yields (index, value) pairs automatically.' },
      { lineNumber: 6, code: '    if val == target:', explanation: 'Checks current item against target.' },
      { lineNumber: 8, code: '        break', explanation: 'Stops loop as soon as target is located.' },
      { lineNumber: 10, code: 'print(f"Target {target} found at index: {found_idx}")', explanation: 'Prints index 2.' },
    ],
    expectedOutput: `Target 35 found at index: 2`,
  },
  {
    id: 'u5-oop-class',
    unit: 5,
    unitLabel: 'Unit 5 · Files & Exceptions',
    title: 'File Append & Exception-Safe File Reader',
    problemStatement:
      'Demonstrate catching FileNotFoundError when reading a missing file, and appending a new line to an existing file with mode "a".',
    bookSource: 'Python Crash Course (Ch. 10)',
    keywords: ['FileNotFoundError', 'append', 'with open', 'file', 'exception'],
    algorithmSteps: [
      'Attempt to open "missing.txt" inside a try-except FileNotFoundError block.',
      'Create "log.txt" in "w" mode, then append another line using "a" mode.',
      'Read back "log.txt" and print its contents.',
    ],
    code: `try:
    with open("missing.txt", "r") as f:
        print(f.read())
except FileNotFoundError:
    print("Handled: missing.txt does not exist")

with open("log.txt", "w") as f:
    f.write("Line 1: Start\\n")

with open("log.txt", "a") as f:
    f.write("Line 2: Complete\\n")

with open("log.txt", "r") as f:
    print(f.read().strip())`,
    lineExplanations: [
      { lineNumber: 1, code: 'try:', explanation: 'Attempts a file read that may fail if file is absent.' },
      { lineNumber: 2, code: '    with open("missing.txt", "r") as f:', explanation: 'Raises FileNotFoundError because missing.txt has not been created.' },
      { lineNumber: 4, code: 'except FileNotFoundError:', explanation: 'Catches missing file gracefully.' },
      { lineNumber: 7, code: 'with open("log.txt", "w") as f:', explanation: 'Creates log.txt with initial line.' },
      { lineNumber: 10, code: 'with open("log.txt", "a") as f:', explanation: 'Opens log.txt in append ("a") mode without erasing existing text.' },
      { lineNumber: 14, code: '    print(f.read().strip())', explanation: 'Reads and prints both lines.' },
    ],
    expectedOutput: `Handled: missing.txt does not exist
Line 1: Start
Line 2: Complete`,
  },
  {
    id: 'u6-matplotlib-scatter',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'Matplotlib Scatter Plot — Hours vs Exam Score',
    problemStatement:
      'Visualize the positive relationship between study hours and exam marks using plt.scatter().',
    bookSource: 'Python Crash Course (Ch. 15)',
    keywords: ['matplotlib', 'scatter', 'plot', 'correlation', 'plt'],
    algorithmSteps: [
      'Import matplotlib.pyplot as plt.',
      'Define lists study_hours and exam_scores.',
      'Plot points using plt.scatter(study_hours, exam_scores) and call plt.show().',
    ],
    code: `import matplotlib.pyplot as plt

study_hours = [1, 2, 3, 4, 5, 6]
exam_scores = [52, 60, 68, 76, 85, 92]

plt.scatter(study_hours, exam_scores)
plt.title("Study Hours vs Exam Score")
plt.xlabel("Hours Studied")
plt.ylabel("Score")
plt.show()`,
    lineExplanations: [
      { lineNumber: 1, code: 'import matplotlib.pyplot as plt', explanation: 'Imports Matplotlib pyplot.' },
      { lineNumber: 3, code: 'study_hours = [1, 2, 3, 4, 5, 6]', explanation: 'Independent variable values.' },
      { lineNumber: 4, code: 'exam_scores = [52, 60, 68, 76, 85, 92]', explanation: 'Dependent variable scores.' },
      { lineNumber: 6, code: 'plt.scatter(study_hours, exam_scores)', explanation: 'Plots discrete (x, y) scatter markers.' },
      { lineNumber: 7, code: 'plt.title("Study Hours vs Exam Score")', explanation: 'Sets scatter plot title.' },
      { lineNumber: 10, code: 'plt.show()', explanation: 'Displays the scatter plot.' },
    ],
    expectedOutput: `[Matplotlib Figure: Scatter Plot — "Study Hours vs Exam Score" (6 points)]`,
  },
  {
    id: 'u1-even-odd-ternary',
    unit: 1,
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Even/Odd & Sign Check Using Conditional Expression',
    problemStatement:
      'Use Python modulus (%) and conditional expressions to classify an integer as even/odd and positive/negative/zero.',
    bookSource: 'Python Crash Course (Ch. 5)',
    keywords: ['even', 'odd', 'ternary', 'modulus', 'positive', 'negative'],
    algorithmSteps: [
      'Assign n = 42.',
      'Evaluate parity = "Even" if n % 2 == 0 else "Odd".',
      'Check if n > 0, n < 0, or zero and print both classifications.',
    ],
    code: `n = 42
parity = "Even" if n % 2 == 0 else "Odd"
sign = "Positive" if n > 0 else ("Negative" if n < 0 else "Zero")
print(f"{n} is {parity} and {sign}")`,
    lineExplanations: [
      { lineNumber: 1, code: 'n = 42', explanation: 'Integer to inspect.' },
      { lineNumber: 2, code: 'parity = "Even" if n % 2 == 0 else "Odd"', explanation: 'Uses ternary expression with remainder check n % 2 == 0.' },
      { lineNumber: 3, code: 'sign = "Positive" if n > 0 else ("Negative" if n < 0 else "Zero")', explanation: 'Nested conditional expression determines sign.' },
      { lineNumber: 4, code: 'print(f"{n} is {parity} and {sign}")', explanation: 'Prints 42 is Even and Positive.' },
    ],
    expectedOutput: `42 is Even and Positive`,
  },
  {
    id: 'u3-power-recursion',
    unit: 3,
    unitLabel: 'Unit 3 · Functions',
    title: 'Recursive Power Function power(base, exp)',
    problemStatement:
      'Write a recursive function power(base, exp) that computes base^exp without using the ** operator.',
    bookSource: 'Think Python (Ch. 6)',
    keywords: ['power', 'recursion', 'exponent', 'function', 'base case'],
    algorithmSteps: [
      'Define power(base, exp): if exp == 0 return 1.',
      'Otherwise return base * power(base, exp - 1).',
      'Compute power(2, 5) and print the answer.',
    ],
    code: `def power(base, exp):
    if exp == 0:
        return 1
    return base * power(base, exp - 1)

print("2^5 =", power(2, 5))`,
    lineExplanations: [
      { lineNumber: 1, code: 'def power(base, exp):', explanation: 'Declares recursive exponentiation function.' },
      { lineNumber: 2, code: '    if exp == 0:', explanation: 'Base case: any number to the 0th power is 1.' },
      { lineNumber: 3, code: '        return 1', explanation: 'Stops recursion.' },
      { lineNumber: 4, code: '    return base * power(base, exp - 1)', explanation: 'Multiplies base by power(base, exp - 1).' },
      { lineNumber: 6, code: 'print("2^5 =", power(2, 5))', explanation: 'Prints 2^5 = 32.' },
    ],
    expectedOutput: `2^5 = 32`,
  },
  {
    id: 'u4-matrix-transpose',
    unit: 4,
    unitLabel: 'Unit 4 · Data Structures',
    title: 'Matrix Transpose Using Nested Comprehension',
    problemStatement:
      'Compute the transpose of a 2x3 matrix M using a nested list comprehension.',
    bookSource: 'Python Crash Course (Ch. 4) & Think Python (Ch. 10)',
    keywords: ['matrix', 'transpose', 'nested list', 'comprehension'],
    algorithmSteps: [
      'Define 2x3 matrix M = [[1, 2, 3], [4, 5, 6]].',
      'Build transpose T = [[M[r][c] for r in range(len(M))] for c in range(len(M[0]))].',
      'Print each transposed row.',
    ],
    code: `M = [[1, 2, 3], [4, 5, 6]]
T = [[M[r][c] for r in range(len(M))] for c in range(len(M[0]))]

print("Transpose:")
for row in T:
    print(row)`,
    lineExplanations: [
      { lineNumber: 1, code: 'M = [[1, 2, 3], [4, 5, 6]]', explanation: 'Original 2 rows x 3 columns matrix.' },
      { lineNumber: 2, code: 'T = [[M[r][c] for r in range(len(M))] for c in range(len(M[0]))]', explanation: 'Swaps row and column indices using nested comprehension.' },
      { lineNumber: 5, code: 'for row in T:', explanation: 'Iterates through the 3 resulting rows.' },
      { lineNumber: 6, code: '    print(row)', explanation: 'Prints [1, 4], [2, 5], and [3, 6].' },
    ],
    expectedOutput: `Transpose:
[1, 4]
[2, 5]
[3, 6]`,
  },
  {
    id: 'u6-numpy-slicing',
    unit: 6,
    unitLabel: 'Unit 6 · Libraries',
    title: 'NumPy Array Slicing & Boolean Mask Filtering',
    problemStatement:
      'Create a NumPy array from range 10..60, slice the middle elements, and extract only elements greater than 30 using a boolean mask.',
    bookSource: 'Python for Data Analysis (Ch. 4)',
    keywords: ['numpy', 'slicing', 'boolean mask', 'filter', 'arange'],
    algorithmSteps: [
      'Import numpy as np.',
      'Create arr = np.arange(10, 70, 10).',
      'Slice arr[1:4] and filter arr[arr > 30].',
    ],
    code: `import numpy as np

arr = np.arange(10, 70, 10)
print("Full Array:", arr)
print("Slice [1:4]:", arr[1:4])
print("Greater than 30:", arr[arr > 30])`,
    lineExplanations: [
      { lineNumber: 1, code: 'import numpy as np', explanation: 'Imports NumPy library.' },
      { lineNumber: 3, code: 'arr = np.arange(10, 70, 10)', explanation: 'Creates [10, 20, 30, 40, 50, 60] with step 10.' },
      { lineNumber: 4, code: 'print("Full Array:", arr)', explanation: 'Displays full 1D array.' },
      { lineNumber: 5, code: 'print("Slice [1:4]:", arr[1:4])', explanation: 'Extracts elements at indices 1, 2, 3.' },
      { lineNumber: 6, code: 'print("Greater than 30:", arr[arr > 30])', explanation: 'Applies vectorized boolean condition arr > 30.' },
    ],
    expectedOutput: `Full Array: [10, 20, 30, 40, 50, 60]
Slice [1:4]: [20, 30, 40]
Greater than 30: [40, 50, 60]`,
  },
];

export function searchPythonPrograms(
  query: string,
  unitFilter: BCAC114UnitId | 'all' = 'all'
): PythonLabProgram[] {
  const q = query.trim().toLowerCase();
  return BCAC114_LAB_PROGRAMS.filter((prog) => {
    if (unitFilter !== 'all' && prog.unit !== unitFilter) return false;
    if (!q) return true;
    const haystack = [
      prog.title,
      prog.problemStatement,
      prog.unitLabel,
      prog.bookSource,
      ...prog.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((token) => haystack.includes(token));
  });
}
