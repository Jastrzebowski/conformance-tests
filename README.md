# @cel-js/conformance-tests

CEL conformance tests in JSON format, automatically generated from the official [google/cel-spec](https://github.com/google/cel-spec) repository.

## Installation

```bash
npm install @cel-js/conformance-tests
# or
pnpm add @cel-js/conformance-tests
```

## Usage

### Basic Usage

```typescript
import { getTestSuite, getAllTests, getMetadata } from '@cel-js/conformance-tests';

// Get metadata about the test suite
const metadata = await getMetadata();
console.log(`Tests generated from CEL spec ${metadata.celSpecVersion}`);
console.log(`Total tests: ${metadata.totalTests}`);

// Get a specific test suite
const basicTests = await getTestSuite('basic');
console.log(`Basic suite has ${basicTests.totalTests} tests`);

// Get all tests (flattened)
const allTests = await getAllTests();
for (const test of allTests) {
  console.log(`${test.suite}/${test.section}/${test.name}: ${test.expr}`);
}
```

### Integration with Test Runners

#### Vitest Example

```typescript
import { describe, it, expect } from 'vitest';
import { getTestSuite } from '@cel-js/conformance-tests';
import { evaluate } from 'your-cel-implementation';

const suite = await getTestSuite('basic');

describe(`CEL Conformance: ${suite.name}`, () => {
  suite.sections.forEach(section => {
    describe(section.name, () => {
      section.tests.forEach(test => {
        it(test.name, () => {
          if (test.expectError) {
            expect(() => evaluate(test.expr, test.bindings)).toThrow();
          } else {
            const result = evaluate(test.expr, test.bindings);
            expect(result).toEqual(test.expected);
          }
        });
      });
    });
  });
});
```

#### Jest Example

```typescript
import { getTestsByCategory } from '@cel-js/conformance-tests';
import { evaluate } from 'your-cel-implementation';

describe('CEL Conformance Tests', () => {
  const testCategories = ['basic', 'comparisons', 'lists'];
  
  testCategories.forEach(category => {
    describe(category, () => {
      let tests;
      
      beforeAll(async () => {
        tests = await getTestsByCategory(category);
      });
      
      tests?.forEach(test => {
        it(test.name, () => {
          if (test.expectError) {
            expect(() => evaluate(test.expr, test.bindings)).toThrow();
          } else {
            const result = evaluate(test.expr, test.bindings);
            expect(result).toEqual(test.expected);
          }
        });
      });
    });
  });
});
```

### Filtering Tests

```typescript
import { filterTests } from '@cel-js/conformance-tests';

// Get only error tests
const errorTests = await filterTests({ expectError: true });

// Get tests with bindings
const testsWithBindings = await filterTests({ hasBindings: true });

// Get tests from specific suite and section
const specificTests = await filterTests({ 
  suite: 'basic', 
  section: 'self_eval_zeroish' 
});
```

## Test Structure

Each test has the following structure:

```typescript
interface ConformanceTest {
  name: string;              // Unique test name
  description?: string;      // Optional description
  expr: string;             // CEL expression to evaluate
  bindings?: Record<string, any>;  // Variable bindings
  expected?: any;           // Expected result (if not error test)
  expectError?: boolean;    // Whether test should produce error
  errorMessage?: string;    // Expected error message pattern
  disableMacros?: boolean;  // Disable macro expansion
  disableCheck?: boolean;   // Disable type checking
  checkOnly?: boolean;      // Only run type checking
  typeEnv?: Array<{name: string, type: string}>;  // Type environment
  container?: string;       // Container for name resolution
  locale?: string;          // Locale for evaluation
}
```

## Available Test Suites

The package includes tests for all major CEL features:

- **basic**: Basic literals and variables
- **comparisons**: Comparison operators
- **conversions**: Type conversions
- **dynamic**: Well-known protobuf types
- **enums**: Protobuf enums
- **fields**: Field selection
- **fp_math**: Floating-point arithmetic
- **integer_math**: Integer arithmetic
- **lists**: List operations
- **logic**: Logical operators
- **macros**: CEL macros
- **namespace**: Namespaces and qualified identifiers
- **parse**: Parsing tests
- **proto2**: Protocol Buffers v2
- **proto3**: Protocol Buffers v3
- **string**: String functions
- **timestamps**: Timestamp and duration operations
- **unknowns**: Unknown value handling

## API Reference

### Functions

- `getMetadata()`: Get test suite metadata
- `getTestSuite(name)`: Get specific test suite
- `getAvailableTestSuites()`: Get list of available suite names
- `getAllTestSuites()`: Get all test suites
- `getAllTests()`: Get all tests (flattened)
- `getTestsByCategory(category)`: Get tests from specific suite
- `filterTests(criteria)`: Filter tests by criteria

### Types

- `ConformanceTest`: Individual test structure
- `ConformanceTestSection`: Test section structure
- `ConformanceTestSuite`: Complete test suite structure
- `ConformanceMetadata`: Package metadata

## Development

This package is automatically generated from the official CEL specification. The generation process:

1. Fetches the latest CEL spec test files from GitHub
2. Parses the textproto format
3. Transforms into clean JSON structure
4. Generates TypeScript definitions

To regenerate (for maintainers):

```bash
pnpm generate  # Generate test data
pnpm build     # Build the package
```

## License

MIT - See LICENSE file for details.

## Contributing

This package is automatically generated. For issues with the tests themselves, please refer to the [CEL specification repository](https://github.com/google/cel-spec). For issues with this package, please file issues in the [cel-js repository](https://github.com/ChromeGG/cel-js).
