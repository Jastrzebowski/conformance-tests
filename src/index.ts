/**
 * @cel-js/conformance-tests
 * 
 * CEL conformance tests in JSON format, generated from google/cel-spec
 */

import { readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Re-export types
export type {
  ConformanceTest,
  ConformanceTestSection,
  ConformanceTestSuite,
  ConformanceMetadata
} from './types/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = __dirname; // We're already in the dist directory
const TESTS_DIR = join(DIST_DIR, 'tests');

/**
 * Lazy-loaded test suites cache
 */
const testSuitesCache = new Map<string, any>();
let metadataCache: any = null;

/**
 * Get conformance test metadata
 */
export async function getMetadata(): Promise<any> {
  if (metadataCache) {
    return metadataCache;
  }
  
  try {
    const metadataPath = join(DIST_DIR, 'metadata.json');
    const content = await readFile(metadataPath, 'utf-8');
    metadataCache = JSON.parse(content);
    return metadataCache;
  } catch (error) {
    throw new Error(`Failed to load conformance test metadata: ${error}`);
  }
}

/**
 * Get a specific test suite by name
 */
export async function getTestSuite(name: string): Promise<any> {
  if (testSuitesCache.has(name)) {
    return testSuitesCache.get(name);
  }
  
  try {
    const suitePath = join(TESTS_DIR, `${name}.json`);
    const content = await readFile(suitePath, 'utf-8');
    const suite = JSON.parse(content);
    testSuitesCache.set(name, suite);
    return suite;
  } catch (error) {
    throw new Error(`Failed to load test suite "${name}": ${error}`);
  }
}

/**
 * Get all available test suite names
 */
export async function getAvailableTestSuites(): Promise<string[]> {
  const metadata = await getMetadata();
  return metadata.suites;
}

/**
 * Get all test suites
 */
export async function getAllTestSuites(): Promise<any[]> {
  const suiteNames = await getAvailableTestSuites();
  const suites = [];
  
  for (const name of suiteNames) {
    const suite = await getTestSuite(name);
    suites.push(suite);
  }
  
  return suites;
}

/**
 * Get all tests from all suites (flattened)
 */
export async function getAllTests(): Promise<any[]> {
  const suites = await getAllTestSuites();
  const tests = [];
  
  for (const suite of suites) {
    for (const section of suite.section) {
      for (const test of section.test) {
        tests.push({
          ...test,
          suite: suite.name,
          section: section.name,
        });
      }
    }
  }
  
  return tests;
}

/**
 * Get tests by category/suite name
 */
export async function getTestsByCategory(category: string): Promise<any[]> {
  const suite = await getTestSuite(category);
  const tests = [];
  
  for (const section of suite.section) {
    for (const test of section.test) {
      tests.push({
        ...test,
        suite: suite.name,
        section: section.name,
      });
    }
  }
  
  return tests;
}

/**
 * Filter tests by criteria
 */
export async function filterTests(criteria: {
  suite?: string;
  section?: string;
  expectError?: boolean;
  hasBindings?: boolean;
}): Promise<any[]> {
  const allTests = await getAllTests();
  
  return allTests.filter(test => {
    if (criteria.suite && test.suite !== criteria.suite) return false;
    if (criteria.section && test.section !== criteria.section) return false;
    if (criteria.expectError !== undefined && test.expectError !== criteria.expectError) return false;
    if (criteria.hasBindings !== undefined) {
      const hasBindings = test.bindings && Object.keys(test.bindings).length > 0;
      if (hasBindings !== criteria.hasBindings) return false;
    }
    return true;
  });
}
