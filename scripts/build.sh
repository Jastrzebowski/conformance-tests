#!/bin/bash
set -e

# CEL Conformance Tests Build Script
# Generates JSON test files from cel-spec textproto files

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CEL_SPEC_PATH="$PROJECT_ROOT/vendor/cel-spec"
PYTHON_GEN_PATH="$SCRIPT_DIR/python_gen"
DIST_PATH="$PROJECT_ROOT/dist"

echo "🚀 Building CEL Conformance Tests"
echo "   📁 Project root: $PROJECT_ROOT"
echo "   📁 CEL spec path: $CEL_SPEC_PATH"

# Check if cel-spec submodule is available
if [ ! -d "$CEL_SPEC_PATH" ]; then
    echo "❌ cel-spec submodule not found at $CEL_SPEC_PATH"
    echo "   Run: git submodule update --init --recursive"
    exit 1
fi

# Update submodule to latest
echo "🔄 Updating cel-spec submodule..."
cd "$CEL_SPEC_PATH"
git fetch origin
git checkout origin/master
CEL_COMMIT=$(git rev-parse HEAD)
CEL_SHORT_COMMIT=$(git rev-parse --short HEAD)
echo "   ✅ Updated to commit: $CEL_SHORT_COMMIT"

# Check for protoc
if ! command -v protoc &> /dev/null; then
    echo "❌ protoc not found. Please install Protocol Buffers compiler."
    echo "   macOS: brew install protobuf"
    echo "   Ubuntu: apt-get install protobuf-compiler"
    exit 1
fi

# Check for Python protobuf
echo "🐍 Checking Python dependencies..."
python3 -c "
try:
    from google.protobuf import text_format, json_format
    print('   ✅ Python protobuf available')
except ImportError:
    print('   ❌ Python protobuf not found')
    print('   Run: pip install protobuf')
    exit(1)
" || exit 1

# Clean and create directories
echo "🧹 Cleaning build directories..."
rm -rf "$PYTHON_GEN_PATH" "$DIST_PATH"
mkdir -p "$PYTHON_GEN_PATH" "$DIST_PATH/tests"

# Generate Python protobuf classes
echo "⚙️  Generating Python protobuf classes..."
cd "$CEL_SPEC_PATH"
protoc --python_out="$PYTHON_GEN_PATH" --proto_path=proto \
  proto/cel/expr/conformance/test/simple.proto \
  proto/cel/expr/conformance/proto2/test_all_types.proto \
  proto/cel/expr/conformance/proto3/test_all_types.proto \
  proto/cel/expr/conformance/proto2/test_all_types_extensions.proto \
  proto/cel/expr/*.proto

echo "   ✅ Generated Python classes"

# Convert textproto files to JSON
echo "🔄 Converting textproto files to JSON..."
cd "$SCRIPT_DIR"
python3 convert_textproto.py "$CEL_SPEC_PATH/tests/simple/testdata/" --batch -o "$DIST_PATH/tests/"

# Generate metadata
echo "📝 Generating metadata..."
PACKAGE_VERSION=$(node -p "require('$PROJECT_ROOT/package.json').version")
GENERATED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)

cat > "$DIST_PATH/metadata.json" << EOF
{
  "celSpecVersion": "$CEL_SHORT_COMMIT",
  "celSpecCommit": "$CEL_COMMIT",
  "celSpecUrl": "https://github.com/google/cel-spec/commit/$CEL_COMMIT",
  "generatedAt": "$GENERATED_AT",
  "packageVersion": "$PACKAGE_VERSION",
  "totalTests": $(find "$DIST_PATH/tests" -name "*.json" -exec jq -r 'if .section then [.section[].test | length] | add else 0 end' {} + | awk '{sum += $1} END {print sum}'),
  "totalSuites": $(find "$DIST_PATH/tests" -name "*.json" | wc -l | tr -d ' ')
}
EOF

# Copy index.js and types
echo "📦 Copying package files..."
cp "$PROJECT_ROOT/src/index.ts" "$DIST_PATH/index.ts"

# Build TypeScript
echo "🔨 Building TypeScript..."
cd "$PROJECT_ROOT"
npx tsc --project tsconfig.json --outDir "$DIST_PATH" --rootDir src

# Show summary
echo ""
echo "✅ Build completed successfully!"
echo "   📊 Generated $(cat "$DIST_PATH/metadata.json" | jq -r '.totalSuites') test suites"
echo "   📊 Generated $(cat "$DIST_PATH/metadata.json" | jq -r '.totalTests') individual tests"
echo "   📝 CEL spec commit: $CEL_SHORT_COMMIT"
echo "   📁 Output directory: $DIST_PATH"

# Cleanup
rm -rf "$PYTHON_GEN_PATH"
echo "   🧹 Cleaned up temporary files"
