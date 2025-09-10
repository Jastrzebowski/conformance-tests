/**
 * CEL conformance test data structures
 */

export interface ConformanceTest {
  /** Unique test name */
  name: string;
  
  /** Optional test description */
  description?: string;
  
  /** The CEL expression to evaluate */
  expr: string;
  
  /** Variable bindings for evaluation */
  bindings?: Record<string, any>;
  
  /** Expected result value (if not expecting error) */
  expected?: any;
  
  /** Whether this test should produce an error */
  expectError?: boolean;
  
  /** Error message pattern (if expectError is true) */
  errorMessage?: string;
  
  /** Disable macro expansion in parsing */
  disableMacros?: boolean;
  
  /** Disable the check phase */
  disableCheck?: boolean;
  
  /** Only run check phase, skip evaluation */
  checkOnly?: boolean;
  
  /** Type environment for checking */
  typeEnv?: Array<{
    name: string;
    type: string;
  }>;
  
  /** Container for name resolution */
  container?: string;
  
  /** Locale for evaluation */
  locale?: string;
}

export interface ConformanceTestSection {
  /** Section name */
  name: string;
  
  /** Optional section description */
  description?: string;
  
  /** Tests in this section */
  tests: ConformanceTest[];
}

export interface ConformanceTestSuite {
  /** Suite name (matches filename) */
  name: string;
  
  /** Optional suite description */
  description?: string;
  
  /** Test sections */
  sections: ConformanceTestSection[];
  
  /** CEL spec version this was generated from */
  celSpecVersion: string;
  
  /** CEL spec commit SHA */
  celSpecCommit: string;
  
  /** When this suite was generated */
  generatedAt: string;
  
  /** Total number of tests in this suite */
  totalTests: number;
}

export interface ConformanceMetadata {
  /** CEL spec version */
  celSpecVersion: string;
  
  /** CEL spec commit SHA */
  celSpecCommit: string;
  
  /** When the data was generated */
  generatedAt: string;
  
  /** Total number of tests across all suites */
  totalTests: number;
  
  /** Available test suites */
  suites: string[];
  
  /** Package version */
  packageVersion: string;
}

/**
 * Raw textproto structures (internal use)
 */
export interface RawTextprotoTest {
  name: string;
  description?: string;
  expr: string;
  disable_macros?: boolean;
  disable_check?: boolean;
  check_only?: boolean;
  type_env?: Array<{
    name: string;
    ident?: { type?: any };
    function?: { overloads?: any[] };
  }>;
  container?: string;
  locale?: string;
  bindings?: Record<string, any>;
  value?: any;
  eval_error?: { errors?: Array<{ message?: string }> };
}

export interface RawTextprotoSection {
  name: string;
  description?: string;
  test: RawTextprotoTest[];
}

export interface RawTextprotoFile {
  name: string;
  description?: string;
  section: RawTextprotoSection[];
}
