// Background Service Worker - Handles GitHub API interactions
console.log('[CodeVault] Background service worker started');

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'pushToGitHub') {
    handlePushToGitHub(request.problemData)
      .then(result => {
        sendResponse({ success: true, message: result });
      })
      .catch(error => {
        console.error('[CodeVault] Error:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    // Return true to indicate we'll send response asynchronously
    return true;
  } else if (request.action === 'getStats') {
    getSolveStats()
      .then(stats => sendResponse({ success: true, stats }))
      .catch(error => {
        console.error('[CodeVault] Error getting stats:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
});

async function handlePushToGitHub(problemData) {
  try {
    // Get configuration
    const config = await getStoredConfig();
    
    if (!config.githubToken || !config.githubRepo) {
      throw new Error('GitHub configuration not found. Please configure the extension.');
    }

    // Prepare file paths and content for both README and code file
    const { folderPath, readmePath, codePath, readmeContent, codeContent, problemTitle } = 
      prepareCommitData(problemData, config);

    // Check if repository exists, create if not
    await ensureRepositoryExists(config);

    // Create or update README file
    const readmeData = await getFileData(config, readmePath);
    if (readmeData.sha) {
      await updateFile(config, readmePath, readmeContent, readmeData.sha);
    } else {
      await createFile(config, readmePath, readmeContent);
    }

    // Create or update code file
    const codeData = await getFileData(config, codePath);
    if (codeData.sha) {
      await updateFile(config, codePath, codeContent, codeData.sha);
    } else {
      await createFile(config, codePath, codeContent);
    }

    // Record solve stats by difficulty
    await recordSolveStats(problemData);

    return `Successfully pushed ${problemTitle} to GitHub in folder ${folderPath}!`;
  } catch (error) {
    console.error('[CodeVault] Error in handlePushToGitHub:', error);
    throw error;
  }
}

function normalizeDifficulty(difficulty) {
  const diff = (difficulty || 'Medium').toLowerCase();
  if (diff.includes('easy')) return 'easy';
  if (diff.includes('hard')) return 'hard';
  return 'medium';
}

function defaultStats() {
  return {
    easy: [],
    medium: [],
    hard: [],
    allSlugs: [],
    total: 0,
    lastUpdated: null
  };
}

function getSolveStats() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['CodeVaultStats'], (result) => {
      const stats = result.CodeVaultStats || defaultStats();
      // Ensure required keys exist in case of old shape
      stats.easy = stats.easy || [];
      stats.medium = stats.medium || [];
      stats.hard = stats.hard || [];
      stats.allSlugs = stats.allSlugs || [];
      stats.total = stats.total || stats.allSlugs.length;
      resolve(stats);
    });
  });
}

function recordSolveStats(problemData) {
  const { slug, difficulty } = problemData || {};
  if (!slug) return Promise.resolve(defaultStats());

  const diffKey = normalizeDifficulty(difficulty);

  return new Promise((resolve) => {
    chrome.storage.local.get(['CodeVaultStats'], (result) => {
      const stats = result.CodeVaultStats || defaultStats();

      // Initialize missing keys for backward compatibility
      stats.easy = stats.easy || [];
      stats.medium = stats.medium || [];
      stats.hard = stats.hard || [];
      stats.allSlugs = stats.allSlugs || [];

      let changed = false;

      if (!stats[diffKey].includes(slug)) {
        stats[diffKey].push(slug);
        changed = true;
      }

      if (!stats.allSlugs.includes(slug)) {
        stats.allSlugs.push(slug);
        changed = true;
      }

      if (changed) {
        stats.total = stats.allSlugs.length;
        stats.lastUpdated = new Date().toISOString();
        chrome.storage.local.set({ CodeVaultStats: stats }, () => resolve(stats));
      } else {
        resolve(stats);
      }
    });
  });
}

async function getStoredConfig() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['CodeVaultConfig', 'leetSignConfig'], (result) => {
      const config = result.CodeVaultConfig || result.leetSignConfig;
      if (config) {
        resolve(config);
      } else {
        reject(new Error('No configuration found. Please open the CodeVault extension popup and configure your GitHub Token and Repository.'));
      }
    });
  });
}

function prepareCommitData(problemData, config) {
  const { title, slug, difficulty, code, description, language: detectedLang } = problemData;
  
  // Use page-detected language or fallback to heuristic detection
  const language = detectedLang || detectLanguageFromCode(code);
  const fileExtension = getFileExtensionForLanguage(language);
  
  // Create folder name from problem slug
  const folderName = slug;
  
  // Determine base folder structure
  let basePath = 'questions/';
  switch (config.folderStructure) {
    case 'difficulty':
      basePath = `${difficulty}/`;
      break;
    case 'category':
      basePath = 'Solutions/';
      break;
    case 'flat':
      basePath = '';
      break;
    default:
      basePath = 'questions/';
  }
  
  // Full folder path: basePath + problemFolder
  const folderPath = `${basePath}${folderName}`;
  
  // README.md path
  const readmePath = `${folderPath}/README.md`;
  
  // Code file path (e.g., solution.cpp, solution.py, solution.java)
  const codePath = `${folderPath}/solution.${fileExtension}`;
  
  // Prepare README content with problem statement
  let readmeContent = `# ${title}\n\n`;
  readmeContent += `**Difficulty:** ${difficulty}\n\n`;
  readmeContent += `**Language:** ${language}\n\n`;
  readmeContent += `**LeetCode Link:** [${slug}](https://leetcode.com/problems/${slug}/)\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `## Problem Description\n\n`;
  readmeContent += `${description}\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `## Solution\n\n`;
  readmeContent += `See [solution.${fileExtension}](./solution.${fileExtension}) for the implementation.\n\n`;
  readmeContent += `\`\`\`${fileExtension}\n${code}\n\`\`\`\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `*Synced automatically by [CodeVault](https://github.com)*\n`;
  
  // Prepare code file content
  let codeContent = `${code}\n`;

  return {
    folderPath,
    readmePath,
    codePath,
    readmeContent,
    codeContent,
    problemTitle: title
  };
}

// Helper function to detect language from code
function detectLanguageFromCode(code) {
  if (!code) return 'C++';
  
  // C++ patterns
  if (
    code.includes('vector<') || 
    code.includes('unordered_map') || 
    code.includes('unordered_set') || 
    code.includes('std::') || 
    code.includes('#include') || 
    code.includes('cout') || 
    code.includes('public:') ||
    code.includes('ListNode*') ||
    code.includes('TreeNode*')
  ) {
    return 'C++';
  }

  // Java patterns
  if (
    code.includes('public class') || 
    code.includes('System.out') || 
    code.includes('public int') || 
    code.includes('public void') ||
    code.includes('public boolean') ||
    code.includes('public String')
  ) {
    return 'Java';
  }

  // Python patterns
  if (
    code.includes('def ') || 
    code.includes('self.') || 
    code.includes('self,') || 
    code.includes('elif ') || 
    (code.includes('class ') && code.includes(':') && !code.includes('{'))
  ) {
    return 'Python';
  }

  // TypeScript
  if (
    code.includes('interface ') || 
    code.includes(': number') || 
    code.includes(': string') || 
    code.includes(': boolean')
  ) {
    return 'TypeScript';
  }

  // JavaScript
  if (
    code.includes('function ') || 
    code.includes('const ') || 
    code.includes('let ') || 
    code.includes('var ') || 
    code.includes('console.log')
  ) {
    return 'JavaScript';
  }

  // C#
  if (code.includes('using System') || code.includes('Console.WriteLine') || code.includes('IList<')) {
    return 'C#';
  }

  // Go
  if (code.includes('func ') || code.includes('package ') || code.includes('[]int')) {
    return 'Go';
  }

  // Rust
  if (code.includes('impl Solution') || code.includes('pub fn ') || code.includes('fn ') && code.includes('->')) {
    return 'Rust';
  }

  // C
  if (code.includes('int*') || code.includes('malloc(') || code.includes('sizeof(') || code.includes('#include <stdio.h>')) {
    return 'C';
  }

  return 'C++'; // default to C++ if ambiguous
}

// Helper function to get file extension for language
function getFileExtensionForLanguage(language) {
  if (!language) return 'cpp';
  const langKey = language.trim().toLowerCase();
  const map = {
    'c++': 'cpp',
    'cpp': 'cpp',
    'c': 'c',
    'c#': 'cs',
    'csharp': 'cs',
    'cs': 'cs',
    'python': 'py',
    'python3': 'py',
    'py': 'py',
    'java': 'java',
    'javascript': 'js',
    'js': 'js',
    'typescript': 'ts',
    'ts': 'ts',
    'go': 'go',
    'golang': 'go',
    'rust': 'rs',
    'rs': 'rs',
    'kotlin': 'kt',
    'kt': 'kt',
    'swift': 'swift',
    'ruby': 'rb',
    'rb': 'rb',
    'php': 'php',
    'dart': 'dart',
    'scala': 'scala'
  };
  return map[langKey] || 'cpp';
}

function sanitizeRepoName(repo) {
  if (!repo) return '';
  let cleaned = repo.trim().replace(/\.git$/i, '');
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/').filter(Boolean);
    cleaned = parts[parts.length - 1];
  }
  return cleaned;
}

function getAuthHeaders(token) {
  const cleanToken = (token || '').trim();
  // Classic tokens start with ghp_, fine-grained start with github_pat_
  const prefix = cleanToken.startsWith('ghp_') ? 'token' : 'Bearer';
  return {
    'Authorization': `${prefix} ${cleanToken}`,
    'Accept': 'application/vnd.github.v3+json',
    'Content-Type': 'application/json'
  };
}

async function getEffectiveUsername(config) {
  if (config.githubUsername && config.githubUsername.trim()) {
    return config.githubUsername.trim();
  }
  try {
    const res = await fetch('https://api.github.com/user', {
      headers: getAuthHeaders(config.githubToken)
    });
    if (res.ok) {
      const data = await res.json();
      config.githubUsername = data.login;
      // Save for future calls
      chrome.storage.local.set({ CodeVaultConfig: config });
      return data.login;
    }
  } catch (e) {
    console.error('[CodeVault] Error fetching user profile:', e);
  }
  return config.githubUsername || '';
}

async function ensureRepositoryExists(config) {
  const owner = await getEffectiveUsername(config);
  const repo = sanitizeRepoName(config.githubRepo);

  if (!owner) {
    throw new Error('Could not determine GitHub username. Please check your GitHub token.');
  }

  try {
    // Check if repo exists
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}`,
      { headers: getAuthHeaders(config.githubToken) }
    );

    if (response.ok) {
      const repoData = await response.json();
      console.log('[CodeVault] Repository exists:', repoData.full_name);
      
      // If repo is empty (size 0 or has no commits), initialize it with root README.md
      if (repoData.size === 0 || !repoData.default_branch) {
        console.log('[CodeVault] Repository is empty. Creating initial root README...');
        await initializeEmptyRepo(config, owner, repo);
      }
      return;
    }

    if (response.status === 404) {
      console.log('[CodeVault] Repository not found, creating automatically...');
      const createResponse = await fetch('https://api.github.com/user/repos', {
        method: 'POST',
        headers: getAuthHeaders(config.githubToken),
        body: JSON.stringify({
          name: repo,
          description: 'LeetCode solutions pushed by CodeVault',
          private: false,
          auto_init: true
        })
      });

      if (!createResponse.ok) {
        const error = await createResponse.json().catch(() => ({}));
        throw new Error(`Failed to create repository "${repo}": ${error.message || createResponse.statusText}. Please verify your GitHub Token has 'repo' permissions.`);
      }

      console.log('[CodeVault] Repository created successfully');
      // Wait for GitHub to initialize the default branch
      await new Promise(resolve => setTimeout(resolve, 2000));
    } else {
      const errData = await response.json().catch(() => ({}));
      throw new Error(`GitHub check error (${response.status}): ${errData.message || response.statusText}`);
    }
  } catch (error) {
    console.error('[CodeVault] Error ensuring repository:', error);
    throw error;
  }
}

async function initializeEmptyRepo(config, owner, repo) {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/README.md`,
      {
        method: 'PUT',
        headers: getAuthHeaders(config.githubToken),
        body: JSON.stringify({
          message: 'Initial commit by CodeVault',
          content: utf8ToBase64('# LeetCode Solutions\n\nAutomated LeetCode sync via [CodeVault](https://github.com).\n')
        })
      }
    );
    if (res.ok) {
      // Wait a moment for git ref to propagate
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
  } catch (e) {
    console.warn('[CodeVault] Init empty repo attempt:', e);
  }
}

async function getFileData(config, filePath) {
  const owner = await getEffectiveUsername(config);
  const repo = sanitizeRepoName(config.githubRepo);

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      { headers: getAuthHeaders(config.githubToken) }
    );

    if (response.ok) {
      const data = await response.json();
      return { sha: data.sha, content: data.content };
    }

    return { sha: null };
  } catch (error) {
    console.error('[CodeVault] Error getting file data:', error);
    return { sha: null };
  }
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function createFile(config, filePath, content, retryCount = 0) {
  const owner = await getEffectiveUsername(config);
  const repo = sanitizeRepoName(config.githubRepo);

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: getAuthHeaders(config.githubToken),
        body: JSON.stringify({
          message: `Add ${filePath}`,
          content: utf8ToBase64(content)
        })
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      
      // If 404, the repo might be brand new and uninitialized (no default branch). Try initializing and retrying once.
      if (response.status === 404 && retryCount === 0) {
        console.log('[CodeVault] Received 404 on createFile. Attempting to initialize empty repo and retry...');
        await initializeEmptyRepo(config, owner, repo);
        return createFile(config, filePath, content, 1);
      }

      if (response.status === 404) {
        throw new Error(`Repository "${owner}/${repo}" was not found or your GitHub Token lacks "Contents: Read and write" permission (HTTP 404).`);
      }

      throw new Error(`Failed to create file (${response.status}): ${error.message || response.statusText}`);
    }

    console.log('[CodeVault] File created successfully:', filePath);
  } catch (error) {
    console.error('[CodeVault] Error creating file:', error);
    throw error;
  }
}

async function updateFile(config, filePath, content, sha) {
  const owner = await getEffectiveUsername(config);
  const repo = sanitizeRepoName(config.githubRepo);

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: getAuthHeaders(config.githubToken),
        body: JSON.stringify({
          message: `Update ${filePath}`,
          content: utf8ToBase64(content),
          sha: sha
        })
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Failed to update file: ${error.message || response.statusText}`);
    }

    console.log('[CodeVault] File updated successfully:', filePath);
  } catch (error) {
    console.error('[CodeVault] Error updating file:', error);
    throw error;
  }
}
