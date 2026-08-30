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
  const { title, slug, difficulty, code, description } = problemData;
  
  // Detect language from code to determine file extension
  const language = detectLanguageFromCode(code);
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
  
  // Code file path (e.g., solution.js, solution.py, solution.cpp)
  const codePath = `${folderPath}/solution.${fileExtension}`;
  
  // Prepare README content with problem statement
  let readmeContent = `# ${title}\n\n`;
  readmeContent += `**Difficulty:** ${difficulty}\n\n`;
  readmeContent += `**LeetCode Link:** [${slug}](https://leetcode.com/problems/${slug}/)\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `## Problem Description\n\n`;
  readmeContent += `${description}\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `## Solution\n\n`;
  readmeContent += `See [solution.${fileExtension}](./solution.${fileExtension}) for the implementation.\n\n`;
  readmeContent += `**Language:** ${language}\n\n`;
  readmeContent += `---\n\n`;
  readmeContent += `*Last updated: ${new Date().toISOString()}*\n`;
  
  // Prepare code file content
  let codeContent = `/**\n`;
  codeContent += ` * Problem: ${title}\n`;
  codeContent += ` * Difficulty: ${difficulty}\n`;
  codeContent += ` * LeetCode: https://leetcode.com/problems/${slug}/\n`;
  codeContent += ` * \n`;
  codeContent += ` * Solution\n`;
  codeContent += ` */\n\n`;
  codeContent += `${code}\n`;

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
  if (!code) return 'txt';
  
  // Check for language-specific patterns
  if (code.includes('def ') || code.includes('import ') || code.includes('class ') && code.includes(':')) {
    return 'Python';
  }
  if (code.includes('function ') || code.includes('const ') || code.includes('let ') || code.includes('var ')) {
    return 'JavaScript';
  }
  if (code.includes('public class ') || code.includes('public static void main')) {
    return 'Java';
  }
  if (code.includes('#include') || code.includes('using namespace std')) {
    return 'C++';
  }
  if (code.includes('using System') || code.includes('namespace ')) {
    return 'C#';
  }
  if (code.includes('package main') || code.includes('func ')) {
    return 'Go';
  }
  if (code.includes('fn ') && code.includes('->')) {
    return 'Rust';
  }
  if (code.includes('interface ') || code.includes(': string') || code.includes(': number')) {
    return 'TypeScript';
  }
  
  return 'txt';
}

// Helper function to get file extension for language
function getFileExtensionForLanguage(language) {
  const extensions = {
    'Python': 'py',
    'JavaScript': 'js',
    'Java': 'java',
    'C++': 'cpp',
    'C#': 'cs',
    'Go': 'go',
    'Rust': 'rs',
    'TypeScript': 'ts',
    'C': 'c',
    'Ruby': 'rb',
    'Swift': 'swift',
    'Kotlin': 'kt',
    'PHP': 'php',
    'Scala': 'scala'
  };
  
  return extensions[language] || 'txt';
}

async function ensureRepositoryExists(config) {
  try {
    // Check if repo exists
    const response = await fetch(
      `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}`,
      {
        headers: {
          'Authorization': `token ${config.githubToken}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      }
    );

    if (response.ok) {
      console.log('[CodeVault] Repository exists');
      return;
    }

    if (response.status === 404) {
      console.log('[CodeVault] Repository not found, creating...');
      // Create repository
      const createResponse = await fetch('https://api.github.com/user/repos', {
        method: 'POST',
        headers: {
          'Authorization': `token ${config.githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: config.githubRepo,
          description: 'LeetCode solutions pushed by CodeVault',
          private: false,
          auto_init: true
        })
      });

      if (!createResponse.ok) {
        const error = await createResponse.json();
        throw new Error(`Failed to create repository: ${error.message}`);
      }

      console.log('[CodeVault] Repository created successfully');
    } else {
      throw new Error(`Failed to check repository: ${response.statusText}`);
    }
  } catch (error) {
    console.error('[CodeVault] Error ensuring repository:', error);
    throw error;
  }
}

async function getFileData(config, filePath) {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}/contents/${filePath}`,
      {
        headers: {
          'Authorization': `token ${config.githubToken}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      }
    );

    if (response.ok) {
      const data = await response.json();
      return { sha: data.sha, content: data.content };
    }

    if (response.status === 404) {
      return { sha: null };
    }

    throw new Error(`Failed to get file data: ${response.statusText}`);
  } catch (error) {
    console.error('[CodeVault] Error getting file data:', error);
    // Return empty object if file doesn't exist
    return { sha: null };
  }
}

async function createFile(config, filePath, content) {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `token ${config.githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: `Add ${filePath}`,
          content: btoa(content), // Base64 encode
          branch: 'main'
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      // Try with master branch if main doesn't exist
      if (error.message && error.message.includes('main')) {
        return createFileWithBranch(config, filePath, content, 'master');
      }
      throw new Error(`Failed to create file: ${error.message}`);
    }

    console.log('[CodeVault] File created successfully');
  } catch (error) {
    console.error('[CodeVault] Error creating file:', error);
    throw error;
  }
}

async function createFileWithBranch(config, filePath, content, branch) {
  const response = await fetch(
    `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}/contents/${filePath}`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `token ${config.githubToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `Add ${filePath}`,
        content: btoa(content),
        branch: branch
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to create file: ${error.message}`);
  }
}

async function updateFile(config, filePath, content, sha) {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `token ${config.githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: `Update ${filePath}`,
          content: btoa(content), // Base64 encode
          sha: sha,
          branch: 'main'
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      // Try with master branch
      if (error.message && error.message.includes('main')) {
        return updateFileWithBranch(config, filePath, content, sha, 'master');
      }
      throw new Error(`Failed to update file: ${error.message}`);
    }

    console.log('[CodeVault] File updated successfully');
  } catch (error) {
    console.error('[CodeVault] Error updating file:', error);
    throw error;
  }
}

async function updateFileWithBranch(config, filePath, content, sha, branch) {
  const response = await fetch(
    `https://api.github.com/repos/${config.githubUsername}/${config.githubRepo}/contents/${filePath}`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `token ${config.githubToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `Update ${filePath}`,
        content: btoa(content),
        sha: sha,
        branch: branch
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to update file: ${error.message}`);
  }
}
