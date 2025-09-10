/**
 * Simple textproto parser for CEL conformance test files
 * 
 * Note: This is a simplified parser focused on the specific structure
 * of CEL conformance test files, not a full textproto implementation.
 */

import type { RawTextprotoFile, RawTextprotoSection, RawTextprotoTest } from '../types/index.js';

/**
 * Parse a textproto string into a structured object
 */
export function parseTextproto(content: string): RawTextprotoFile {
  const lines = content.split('\n');
  const result: RawTextprotoFile = {
    name: '',
    description: '',
    section: [],
  };
  
  let currentContext: 'root' | 'section' | 'test' = 'root';
  let currentSection: RawTextprotoSection | null = null;
  let currentTest: RawTextprotoTest | null = null;
  let braceDepth = 0;
  let currentField = '';
  let currentValue = '';
  let inString = false;
  let stringDelimiter = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    
    // Skip comments and empty lines
    if (line.startsWith('#') || line === '') {
      continue;
    }
    
    // Handle string continuation and values
    if (inString) {
      if (line.endsWith(stringDelimiter)) {
        currentValue += line.slice(0, -1);
        inString = false;
        setFieldValue(result, currentSection, currentTest, currentField, currentValue);
        currentField = '';
        currentValue = '';
        stringDelimiter = '';
      } else {
        currentValue += line + '\n';
      }
      continue;
    }
    
    // Handle braces for nested structures
    if (line.includes('{')) {
      braceDepth++;
      
      if (line.includes('section {')) {
        currentContext = 'section';
        currentSection = { name: '', test: [] };
      } else if (line.includes('test {')) {
        currentContext = 'test';
        currentTest = { name: '', expr: '' };
      }
      continue;
    }
    
    if (line.includes('}')) {
      braceDepth--;
      
      if (currentContext === 'test' && currentTest) {
        currentSection?.test.push(currentTest);
        currentTest = null;
        currentContext = 'section';
      } else if (currentContext === 'section' && currentSection) {
        result.section.push(currentSection);
        currentSection = null;
        currentContext = 'root';
      }
      continue;
    }
    
    // Parse field: value pairs
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    
    const field = line.substring(0, colonIndex).trim();
    let value = line.substring(colonIndex + 1).trim();
    
    // Handle string values
    if (value.startsWith('"') || value.startsWith("'")) {
      stringDelimiter = value[0]!;
      if (value.endsWith(stringDelimiter) && value.length > 1) {
        // Complete string on same line
        value = value.slice(1, -1);
      } else {
        // Multi-line string
        inString = true;
        currentField = field;
        currentValue = value.slice(1);
        continue;
      }
    }
    
    setFieldValue(result, currentSection, currentTest, field, value);
  }
  
  return result;
}

/**
 * Set field value on the appropriate object
 */
function setFieldValue(
  root: RawTextprotoFile,
  section: RawTextprotoSection | null,
  test: RawTextprotoTest | null,
  field: string,
  value: string
): void {
  const target = test || section || root;
  
  switch (field) {
    case 'name':
    case 'description':
    case 'expr':
    case 'container':
    case 'locale':
      (target as any)[field] = value;
      break;
      
    case 'disable_macros':
    case 'disable_check':
    case 'check_only':
      (target as any)[field] = value === 'true';
      break;
      
    case 'value':
      if (test) {
        test.value = parseValue(value);
      }
      break;
      
    case 'eval_error':
      if (test) {
        test.eval_error = { errors: [{ message: value }] };
      }
      break;
      
    // Handle more complex nested structures as needed
    default:
      console.warn(`Unhandled field: ${field} = ${value}`);
  }
}

/**
 * Parse a value string into appropriate type
 */
function parseValue(value: string): any {
  // Remove surrounding braces if present
  value = value.replace(/^\{|\}$/g, '').trim();
  
  // Handle different value types
  if (value.startsWith('int64_value:')) {
    return parseInt(value.replace('int64_value:', '').trim());
  }
  
  if (value.startsWith('uint64_value:')) {
    return parseInt(value.replace('uint64_value:', '').trim());
  }
  
  if (value.startsWith('double_value:')) {
    return parseFloat(value.replace('double_value:', '').trim());
  }
  
  if (value.startsWith('string_value:')) {
    const stringValue = value.replace('string_value:', '').trim();
    return stringValue.replace(/^["']|["']$/g, '');
  }
  
  if (value.startsWith('bool_value:')) {
    return value.replace('bool_value:', '').trim() === 'true';
  }
  
  if (value.startsWith('bytes_value:')) {
    const bytesValue = value.replace('bytes_value:', '').trim();
    return bytesValue.replace(/^["']|["']$/g, '');
  }
  
  // Handle list values
  if (value.startsWith('list_value:')) {
    // Simplified list parsing - would need more sophisticated parsing for complex lists
    return [];
  }
  
  // Handle map values  
  if (value.startsWith('map_value:')) {
    // Simplified map parsing - would need more sophisticated parsing for complex maps
    return {};
  }
  
  // Default: return as string
  return value;
}

/**
 * Validate parsed textproto structure
 */
export function validateTextproto(parsed: RawTextprotoFile): void {
  if (!parsed.name) {
    throw new Error('Textproto file missing required "name" field');
  }
  
  if (!parsed.section || parsed.section.length === 0) {
    throw new Error('Textproto file missing sections');
  }
  
  for (const section of parsed.section) {
    if (!section.name) {
      throw new Error('Section missing required "name" field');
    }
    
    if (!section.test || section.test.length === 0) {
      console.warn(`Section "${section.name}" has no tests`);
      continue;
    }
    
    for (const test of section.test) {
      if (!test.name) {
        throw new Error(`Test in section "${section.name}" missing required "name" field`);
      }
      
      if (!test.expr) {
        throw new Error(`Test "${test.name}" missing required "expr" field`);
      }
    }
  }
}
