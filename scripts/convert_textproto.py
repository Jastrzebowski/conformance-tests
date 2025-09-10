#!/usr/bin/env python3
"""
Convert CEL textproto conformance test files to JSON format.

This script uses the generated Python protobuf classes to parse textproto
files and convert them to JSON format for easier consumption in JavaScript.
"""

import sys
import json
import argparse
from pathlib import Path

# Add the generated Python modules to the path
sys.path.insert(0, str(Path(__file__).parent / 'python_gen'))

from google.protobuf import text_format, json_format
from google.protobuf import descriptor_pool
from google.protobuf import wrappers_pb2, struct_pb2, timestamp_pb2, duration_pb2

from cel.expr.conformance.test.simple_pb2 import SimpleTestFile

# Import proto2 and proto3 test types to register them in the descriptor pool
try:
    from cel.expr.conformance.proto2.test_all_types_pb2 import TestAllTypes as Proto2TestAllTypes
    # Import proto2 extensions
    from cel.expr.conformance.proto2 import test_all_types_extensions_pb2
    print("✅ Proto2 test types and extensions loaded")
except ImportError:
    print("⚠️  Proto2 test types not available")
    Proto2TestAllTypes = None

try:
    from cel.expr.conformance.proto3.test_all_types_pb2 import TestAllTypes as Proto3TestAllTypes
    print("✅ Proto3 test types loaded")
except ImportError:
    print("⚠️  Proto3 test types not available")
    Proto3TestAllTypes = None


def convert_textproto_to_json(textproto_content: str) -> dict:
    """
    Convert textproto content to JSON.
    
    Args:
        textproto_content: The textproto file content as a string
        
    Returns:
        Dictionary representation of the parsed protobuf message
    """
    # Create an instance of the SimpleTestFile message
    message = SimpleTestFile()
    
    # Parse the textproto content
    text_format.Parse(textproto_content, message)
    
    # Convert to JSON
    json_str = json_format.MessageToJson(
        message,
        preserving_proto_field_name=True,
        sort_keys=True,
        indent=2
    )
    
    return json.loads(json_str)


def process_file(input_path: Path, output_path: Path = None) -> dict:
    """
    Process a single textproto file.
    
    Args:
        input_path: Path to the input textproto file
        output_path: Optional path for JSON output file
        
    Returns:
        Dictionary representation of the converted data
    """
    print(f"📖 Reading {input_path}")
    
    # Read the textproto file
    with open(input_path, 'r', encoding='utf-8') as f:
        textproto_content = f.read()
    
    # Convert to JSON
    try:
        json_data = convert_textproto_to_json(textproto_content)
        print(f"✅ Successfully parsed {len(json_data.get('section', []))} sections")
        
        # Count total tests
        total_tests = sum(len(section.get('test', [])) for section in json_data.get('section', []))
        print(f"   📊 Total tests: {total_tests}")
        
        # Write output file if specified
        if output_path:
            print(f"💾 Writing {output_path}")
            with open(output_path, 'w', encoding='utf-8') as f:
                json.dump(json_data, f, indent=2, sort_keys=True)
        
        return json_data
        
    except Exception as e:
        print(f"❌ Error processing {input_path}: {e}")
        raise


def main():
    parser = argparse.ArgumentParser(
        description="Convert CEL textproto conformance test files to JSON"
    )
    parser.add_argument(
        'input',
        type=Path,
        help='Input textproto file or directory'
    )
    parser.add_argument(
        '-o', '--output',
        type=Path,
        help='Output JSON file or directory'
    )
    parser.add_argument(
        '--batch',
        action='store_true',
        help='Process all textproto files in input directory'
    )
    
    args = parser.parse_args()
    
    if args.batch:
        # Process all textproto files in directory
        if not args.input.is_dir():
            print(f"❌ Input must be a directory when using --batch")
            sys.exit(1)
            
        output_dir = args.output or (args.input.parent / 'json_output')
        output_dir.mkdir(exist_ok=True)
        
        print(f"🔄 Processing all textproto files in {args.input}")
        print(f"📁 Output directory: {output_dir}")
        
        textproto_files = list(args.input.glob('*.textproto'))
        if not textproto_files:
            print(f"❌ No textproto files found in {args.input}")
            sys.exit(1)
            
        results = {}
        for textproto_file in sorted(textproto_files):
            json_file = output_dir / f"{textproto_file.stem}.json"
            try:
                json_data = process_file(textproto_file, json_file)
                results[textproto_file.name] = {
                    'success': True,
                    'tests': sum(len(section.get('test', [])) for section in json_data.get('section', []))
                }
            except Exception as e:
                results[textproto_file.name] = {
                    'success': False,
                    'error': str(e)
                }
        
        # Print summary
        print(f"\n📋 Summary:")
        successful = sum(1 for r in results.values() if r['success'])
        total_tests = sum(r.get('tests', 0) for r in results.values() if r['success'])
        print(f"   ✅ Successful: {successful}/{len(results)} files")
        print(f"   📊 Total tests: {total_tests}")
        
        if successful < len(results):
            print(f"   ❌ Failed files:")
            for filename, result in results.items():
                if not result['success']:
                    print(f"      • {filename}: {result['error']}")
    
    else:
        # Process single file
        if not args.input.is_file():
            print(f"❌ Input file not found: {args.input}")
            sys.exit(1)
            
        output_file = args.output or (args.input.parent / f"{args.input.stem}.json")
        json_data = process_file(args.input, output_file)
        
        if not args.output:
            # Print to stdout if no output file specified
            print("\n" + "="*50)
            print(json.dumps(json_data, indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
