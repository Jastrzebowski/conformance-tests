/**
 * Transform raw textproto data into clean conformance test format
 */

import type {
  RawTextprotoFile,
  RawTextprotoSection,
  RawTextprotoTest,
  ConformanceTestSuite,
  ConformanceTestSection,
  ConformanceTest,
  CelSpecInfo
} from '../types/index.js';

/**
 * Transform raw textproto file into conformance test suite
 */
export function transformToConformanceTestSuite(
  raw: RawTextprotoFile,
  specInfo: CelSpecInfo,
  packageVersion: string
): ConformanceTestSuite {
  const sections = raw.section.map(transformSection);
  const totalTests = sections.reduce((sum, section) => sum + section.tests.length, 0);
  
  return {
    name: raw.name,
    description: raw.description,
    sections,
    celSpecVersion: specInfo.version,
    celSpecCommit: specInfo.commit,
    generatedAt: new Date().toISOString(),
    totalTests,
  };
}

/**
 * Transform raw section into conformance test section
 */
function transformSection(raw: RawTextprotoSection): ConformanceTestSection {
  return {
    name: raw.name,
    description: raw.description,
    tests: raw.test.map(transformTest),
  };
}

/**
 * Transform raw test into conformance test
 */
function transformTest(raw: RawTextprotoTest): ConformanceTest {
  const test: ConformanceTest = {
    name: raw.name,
    expr: raw.expr,
  };
  
  // Optional fields
  if (raw.description) {
    test.description = raw.description;
  }
  
  if (raw.disable_macros) {
    test.disableMacros = raw.disable_macros;
  }
  
  if (raw.disable_check) {
    test.disableCheck = raw.disable_check;
  }
  
  if (raw.check_only) {
    test.checkOnly = raw.check_only;
  }
  
  if (raw.container) {
    test.container = raw.container;
  }
  
  if (raw.locale) {
    test.locale = raw.locale;
  }
  
  // Bindings
  if (raw.bindings && Object.keys(raw.bindings).length > 0) {
    test.bindings = raw.bindings;
  }
  
  // Type environment
  if (raw.type_env && raw.type_env.length > 0) {
    test.typeEnv = raw.type_env.map(decl => ({
      name: decl.name,
      type: formatTypeDeclaration(decl),
    }));
  }
  
  // Expected result or error
  if (raw.eval_error) {
    test.expectError = true;
    if (raw.eval_error.errors?.[0]?.message) {
      test.errorMessage = raw.eval_error.errors[0].message;
    }
  } else if (raw.value !== undefined) {
    test.expected = raw.value;
  }
  
  return test;
}

/**
 * Format type declaration from raw format
 */
function formatTypeDeclaration(decl: any): string {
  if (decl.ident?.type) {
    return formatType(decl.ident.type);
  }
  
  if (decl.function?.overloads) {
    const overloads = decl.function.overloads.map((overload: any) => {
      const params = overload.params?.map((p: any) => formatType(p)) || [];
      const result = overload.result_type ? formatType(overload.result_type) : 'any';
      return `(${params.join(', ')}) -> ${result}`;
    });
    return overloads.join(' | ');
  }
  
  return 'any';
}

/**
 * Format type from raw type object
 */
function formatType(type: any): string {
  if (typeof type === 'string') {
    return type;
  }
  
  if (type.primitive) {
    return type.primitive;
  }
  
  if (type.message_type) {
    return type.message_type;
  }
  
  if (type.list_type?.elem_type) {
    return `list<${formatType(type.list_type.elem_type)}>`;
  }
  
  if (type.map_type) {
    const keyType = formatType(type.map_type.key_type);
    const valueType = formatType(type.map_type.value_type);
    return `map<${keyType}, ${valueType}>`;
  }
  
  if (type.type_param) {
    return type.type_param;
  }
  
  return 'any';
}

/**
 * Generate test statistics
 */
export function generateTestStats(suites: ConformanceTestSuite[]): {
  totalSuites: number;
  totalTests: number;
  testsByCategory: Record<string, number>;
  errorTests: number;
  successTests: number;
} {
  const totalSuites = suites.length;
  let totalTests = 0;
  let errorTests = 0;
  let successTests = 0;
  const testsByCategory: Record<string, number> = {};
  
  for (const suite of suites) {
    totalTests += suite.totalTests;
    testsByCategory[suite.name] = suite.totalTests;
    
    for (const section of suite.sections) {
      for (const test of section.tests) {
        if (test.expectError) {
          errorTests++;
        } else {
          successTests++;
        }
      }
    }
  }
  
  return {
    totalSuites,
    totalTests,
    testsByCategory,
    errorTests,
    successTests,
  };
}
