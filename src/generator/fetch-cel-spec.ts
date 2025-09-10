/**
 * Fetches CEL spec test files from GitHub
 */

export interface CelSpecInfo {
  version: string;
  commit: string;
  fetchedAt: string;
}

export interface TestFile {
  name: string;
  content: string;
  path: string;
}

const CEL_SPEC_REPO = 'https://api.github.com/repos/google/cel-spec';
const CEL_SPEC_RAW = 'https://raw.githubusercontent.com/google/cel-spec';
const TEST_DATA_PATH = 'tests/simple/testdata';

/**
 * Get the latest commit info from CEL spec repository
 */
export async function getLatestCelSpecInfo(): Promise<CelSpecInfo> {
  try {
    const response = await fetch(`${CEL_SPEC_REPO}/commits/master`);
    if (!response.ok) {
      throw new Error(`Failed to fetch CEL spec info: ${response.status}`);
    }
    
    const commit = await response.json();
    
    return {
      version: commit.sha.substring(0, 8), // Short SHA as version
      commit: commit.sha,
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    throw new Error(`Failed to get CEL spec info: ${error}`);
  }
}

/**
 * Get list of test files from the CEL spec repository
 */
export async function getTestFileList(commit = 'master'): Promise<string[]> {
  try {
    const response = await fetch(
      `${CEL_SPEC_REPO}/contents/${TEST_DATA_PATH}?ref=${commit}`
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch test file list: ${response.status}`);
    }
    
    const files = await response.json();
    
    return files
      .filter((file: any) => 
        file.type === 'file' && 
        file.name.endsWith('.textproto') &&
        file.name !== 'plumbing.textproto' // Skip plumbing tests
      )
      .map((file: any) => file.name);
  } catch (error) {
    throw new Error(`Failed to get test file list: ${error}`);
  }
}

/**
 * Fetch a single test file content
 */
export async function fetchTestFile(filename: string, commit = 'master'): Promise<TestFile> {
  try {
    const response = await fetch(
      `${CEL_SPEC_RAW}/${commit}/${TEST_DATA_PATH}/${filename}`
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch ${filename}: ${response.status}`);
    }
    
    const content = await response.text();
    
    return {
      name: filename.replace('.textproto', ''),
      content,
      path: `${TEST_DATA_PATH}/${filename}`,
    };
  } catch (error) {
    throw new Error(`Failed to fetch test file ${filename}: ${error}`);
  }
}

/**
 * Fetch all test files from CEL spec repository
 */
export async function fetchAllTestFiles(commit = 'master'): Promise<{
  info: CelSpecInfo;
  files: TestFile[];
}> {
  console.log('🔍 Fetching CEL spec info...');
  const info = await getLatestCelSpecInfo();
  
  console.log('📋 Getting test file list...');
  const fileList = await getTestFileList(commit);
  
  console.log(`📥 Fetching ${fileList.length} test files...`);
  const files: TestFile[] = [];
  
  for (const filename of fileList) {
    console.log(`  • ${filename}`);
    const file = await fetchTestFile(filename, commit);
    files.push(file);
  }
  
  console.log(`✅ Fetched ${files.length} test files`);
  
  return { info, files };
}
