// Utility functions for CodeVault

/**
 * Extract problem difficulty from various sources
 */
export function extractDifficulty(element) {
  const difficultyClass = Array.from(element.classList).find(c => 
    c.includes('difficulty') || c.includes('Easy') || c.includes('Hard') || c.includes('Medium')
  );
  
  if (difficultyClass) {
    if (difficultyClass.toLowerCase().includes('easy')) return 'Easy';
    if (difficultyClass.toLowerCase().includes('hard')) return 'Hard';
    if (difficultyClass.toLowerCase().includes('medium')) return 'Medium';
  }
  
  const text = element.textContent.toLowerCase();
  if (text.includes('easy')) return 'Easy';
  if (text.includes('hard')) return 'Hard';
  if (text.includes('medium')) return 'Medium';
  
  return 'Medium'; // Default
}

/**
 * Extract language from code
 */
export function detectLanguage(code) {
  const languages = {
    python: ['def ', 'import ', 'class ', 'if __name__'],
    javascript: ['function ', 'const ', 'let ', 'var ', 'class '],
    java: ['public class ', 'public static ', 'class ', 'import '],
    cpp: ['#include ', 'using namespace', 'vector<', 'int main'],
    csharp: ['using ', 'public class ', 'public void ', 'namespace '],
    go: ['package ', 'func ', 'import (', 'type '],
    rust: ['fn ', 'let ', 'impl ', 'use '],
  };

  let maxMatches = 0;
  let detectedLanguage = 'unknown';

  for (const [lang, keywords] of Object.entries(languages)) {
    let matches = 0;
    for (const keyword of keywords) {
      if (code.includes(keyword)) matches++;
    }
    if (matches > maxMatches) {
      maxMatches = matches;
      detectedLanguage = lang;
    }
  }

  return detectedLanguage;
}

/**
 * Format code with language-specific code block
 */
export function formatCodeBlock(code, language) {
  return `\`\`\`${language}\n${code}\n\`\`\``;
}

/**
 * Sanitize filename
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .toLowerCase();
}

/**
 * Get file extension based on language
 */
export function getFileExtension(language) {
  const extensions = {
    python: 'py',
    javascript: 'js',
    java: 'java',
    cpp: 'cpp',
    csharp: 'cs',
    go: 'go',
    rust: 'rs',
    typescript: 'ts',
    sql: 'sql',
    html: 'html',
    css: 'css',
    php: 'php',
    ruby: 'rb',
    swift: 'swift',
    kotlin: 'kt',
    scala: 'scala',
    r: 'r',
  };
  
  return extensions[language.toLowerCase()] || 'txt';
}

/**
 * Parse problem metadata from description
 */
export function parseProblemMetadata(description) {
  const metadata = {
    tags: [],
    difficulty: null,
    acceptance: null,
  };

  // Extract tags
  const tagMatches = description.match(/Tags?:?\s*([^\n]+)/i);
  if (tagMatches) {
    metadata.tags = tagMatches[1]
      .split(/[,\s]/)
      .filter(t => t.trim())
      .map(t => t.trim());
  }

  // Extract acceptance rate
  const acceptanceMatch = description.match(/(\d+(?:\.\d+)?)\s*%\s*acceptance/i);
  if (acceptanceMatch) {
    metadata.acceptance = acceptanceMatch[1];
  }

  return metadata;
}

/**
 * Validate GitHub token
 */
export function isValidGitHubToken(token) {
  return token && (token.startsWith('ghp_') || token.startsWith('github_pat_'));
}

/**
 * Create markdown content for solution file
 */
export function createMarkdownContent(problemData, metadata = {}) {
  let content = `# ${problemData.title}\n\n`;
  
  // Add metadata
  content += `- **Difficulty**: ${problemData.difficulty}\n`;
  content += `- **URL**: [LeetCode](https://leetcode.com/problems/${problemData.slug}/)\n`;
  
  if (metadata.tags && metadata.tags.length > 0) {
    content += `- **Tags**: ${metadata.tags.join(', ')}\n`;
  }
  
  if (metadata.acceptance) {
    content += `- **Acceptance**: ${metadata.acceptance}%\n`;
  }
  
  content += `- **Solved**: ${new Date().toISOString()}\n\n`;
  
  // Add description if available
  if (problemData.description) {
    content += `## Description\n${problemData.description}\n\n`;
  }
  
  // Add solution
  content += `## Solution\n\`\`\`\n${problemData.code}\n\`\`\`\n`;
  
  return content;
}
