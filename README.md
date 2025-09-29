#  JSON - CEL conformance-tests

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

This package is automatically generated from the official CEL specification using a Git submodule. The generation process:

1. Uses CEL spec as a Git submodule for version tracking
2. Generates Python protobuf classes using `protoc`
3. Converts textproto files to JSON using Python protobuf libraries
4. Builds TypeScript definitions and package exports

### CI/CD Pipeline

The project includes automated GitHub Actions workflows:

#### PR Check Workflow (`.github/workflows/pr-check.yml`)
- **Triggered on**: Pull requests and pushes to main branch
- **Purpose**: Validate that code generation works correctly
- **Steps**:
  - Checks out code with submodules
  - Sets up Node.js 18 and pnpm
  - Builds Docker image for Python/protoc dependencies
  - Runs the full build process
  - Verifies all build artifacts are generated
  - Ensures no tracked files are modified during build
  - Runs type checking

#### NPM Publish Workflow (`.github/workflows/publish.yml`)
- **Triggered on**: New tags pushed to main (format: `v*`)
- **Purpose**: Automatically publish new versions to NPM
- **Steps**:
  - Validates tag version matches package.json
  - Builds the complete package
  - Verifies build quality and test coverage
  - Creates GitHub release with build statistics
  - Publishes to NPM with provenance
  - Verifies successful publication

#### Publishing a New Version
To publish a new version:

1. **Update CEL spec version** (if needed):
   ```bash
   pnpm sync:tag  # Switch to latest CEL spec tag
   pnpm build     # This updates package.json version to match CEL spec
   ```

2. **Create and push a tag**:
   ```bash
   git add package.json  # If version was updated
   git commit -m "Update to CEL spec vX.Y.Z"
   git tag v0.24.0  # Use version from package.json
   git push origin main --tags
   ```

3. **Monitor the workflow**: The GitHub Action will automatically build and publish to NPM.

**Note**: The package version automatically syncs with CEL spec tags during build. If building from a CEL spec tag (e.g., `v0.24.0`), the package version becomes `0.24.0`.

### Setup for Development

```bash
# Clone with submodules
git clone --recurse-submodules https://github.com/your-org/cel-conformance-tests.git
cd cel-conformance-tests

# Or if already cloned
git submodule update --init --recursive

# Install dependencies
pnpm install
```

### Building

```bash
# Update cel-spec to latest and build
pnpm build

# Just update cel-spec submodule (respects current tag/branch)
pnpm sync

# Type check
pnpm type-check
```

### CEL Spec Version Management

The package automatically synchronizes its version with the CEL spec version when building from a tagged release.

```bash
# Check current CEL spec version (tag or commit)
pnpm cel:version

# List available CEL spec tags
pnpm cel:tags

# Switch to latest stable tag (and rebuild to sync package version)
pnpm sync:tag && pnpm build

# Switch to master branch (latest development)
pnpm sync:latest

# Switch to specific tag manually (and rebuild to sync package version)
cd vendor/cel-spec && git checkout tags/v0.23.0
cd ../.. && pnpm build
```

**Automatic Version Synchronization:**
- When building from a CEL spec tag (e.g., `v0.24.0`), the package version automatically becomes `0.24.0`
- When building from a branch or commit, the package version remains unchanged
- The build process updates both `package.json` and the metadata to stay in sync

### Requirements

- **Docker** - Handles all Python/protoc dependencies automatically
- **Node.js** 18+ - For TypeScript compilation and package management

### Docker Setup

```bash
# Build the Docker image (one-time setup)
pnpm docker:build

# Build using Docker (automatically uses container if available)
pnpm build

# Test Docker image
pnpm docker:test
```

## License

MIT - See [LICENSE](/LICENSE) file for details.

## Contributing

This package is automatically generated. For issues with the tests themselves, please refer to the [CEL specification repository](https://github.com/google/cel-spec). For issues with this package, please file issues in the [cel-js repository](https://github.com/ChromeGG/cel-js).
