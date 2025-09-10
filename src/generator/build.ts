/**
 * Main build script to generate conformance test data
 */

import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { fetchAllTestFiles } from './fetch-cel-spec.js';
import { parseTextproto, validateTextproto } from './parse-textproto.js';
import { transformToConformanceTestSuite, generateTestStats } from './transform.js';
import type { ConformanceMetadata, ConformanceTestSuite } from '../types/index.js';

const DIST_DIR = 'dist';
const TESTS_DIR = join(DIST_DIR, 'tests');

/**
 * Main build function
 */
export async function build(): Promise<void> {
  console.log('🚀 Starting CEL conformance test generation...');
  
  try {
    // Ensure output directories exist
    await mkdir(DIST_DIR, { recursive: true });
    await mkdir(TESTS_DIR, { recursive: true });
    
    // Fetch CEL spec test files
    const { info, files } = await fetchAllTestFiles();
    
    // Parse and transform test files
    console.log('🔄 Processing test files...');
    const suites: ConformanceTestSuite[] = [];
    const packageVersion = process.env.npm_package_version || '0.1.0';
    
    for (const file of files) {
      console.log(`  • Processing ${file.name}...`);
      
      try {
        // Parse textproto
        const raw = parseTextproto(file.content);
        validateTextproto(raw);
        
        // Transform to clean format
        const suite = transformToConformanceTestSuite(raw, info, packageVersion);
        suites.push(suite);
        
        // Write individual test suite file
        const suitePath = join(TESTS_DIR, `${suite.name}.json`);
        await writeFile(suitePath, JSON.stringify(suite, null, 2));
        
        console.log(`    ✅ Generated ${suite.totalTests} tests`);
      } catch (error) {
        console.error(`    ❌ Failed to process ${file.name}:`, error);
        throw error;
      }
    }
    
    // Generate metadata
    const stats = generateTestStats(suites);
    const metadata: ConformanceMetadata = {
      celSpecVersion: info.version,
      celSpecCommit: info.commit,
      generatedAt: info.fetchedAt,
      totalTests: stats.totalTests,
      suites: suites.map(s => s.name),
      packageVersion,
    };
    
    // Write metadata file
    const metadataPath = join(DIST_DIR, 'metadata.json');
    await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
    
    // Write combined tests file (for convenience)
    const allTestsPath = join(DIST_DIR, 'all-tests.json');
    await writeFile(allTestsPath, JSON.stringify(suites, null, 2));
    
    // Generate summary
    console.log('\\n📊 Generation Summary:');
    console.log(`   • CEL Spec Version: ${info.version}`);
    console.log(`   • Total Suites: ${stats.totalSuites}`);
    console.log(`   • Total Tests: ${stats.totalTests}`);
    console.log(`   • Success Tests: ${stats.successTests}`);
    console.log(`   • Error Tests: ${stats.errorTests}`);
    console.log('\\n📂 Test Suites:');
    
    for (const [category, count] of Object.entries(stats.testsByCategory)) {
      console.log(`   • ${category}: ${count} tests`);
    }
    
    console.log('\\n✅ CEL conformance test generation completed successfully!');
    
  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

// Run build if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  build().catch(error => {
    console.error('Build failed:', error);
    process.exit(1);
  });
}
