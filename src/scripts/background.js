// Background Service Worker - Handles GitHub API interactions
console.log('[leetSign] Background service worker started');

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'pushToGitHub') {
    handlePushToGitHub(request.problemData)
      .then(result => {
        sendResponse({ success: true, message: result });
      })
      .catch(error => {
        console.error('[leetSign] Error:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    // Return true to indicate we'll send response asynchronously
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

    // Prepare file path and content
    const { filePath, fileName, content } = prepareCommitData(problemData, config);

    // Check if repository exists, create if not
    await ensureRepositoryExists(config);

    // Create or update file in repository
    const fileData = await getFileData(config, filePath);

    if (fileData.sha) {
      // File exists, update it
      await updateFile(config, filePath, content, fileData.sha);
    } else {
      // File doesn't exist, create it
      await createFile(config, filePath, content);
    }

    return `Successfully pushed ${fileName} to GitHub!`;
  } catch (error) {
    console.error('[leetSign] Error in handlePushToGitHub:', error);
    throw error;
  }
}

async function getStoredConfig() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['leetSignConfig'], (result) => {
      if (result.leetSignConfig) {
        resolve(result.leetSignConfig);
      } else {
        reject(new Error('No configuration found'));
      }
    });
  });
}

function prepareCommitData(problemData, config) {
  const { title, slug, difficulty, code, description } = problemData;
  
  // Prepare file content with metadata
  let fileContent = `# ${title}\n\n`;
  fileContent += `**Difficulty:** ${difficulty}\n\n`;
  fileContent += `**LeetCode:** [Link](https://leetcode.com/problems/${slug}/)\n\n`;
  
  if (config.includeNotes !== false) {
    fileContent += `## Description\n${description}\n\n`;
  }
  
  fileContent += `## Solution\n\`\`\`\n${code}\n\`\`\`\n`;
  fileContent += `\n---\n*Last updated: ${new Date().toISOString()}*\n`;

  // Determine folder structure
  let folderPath = '';
  switch (config.folderStructure) {
    case 'difficulty':
      folderPath = `${difficulty}/`;
      break;
    case 'category':
      // Try to extract category from description (simplified)
      folderPath = 'Solutions/';
      break;
    case 'flat':
    default:
      folderPath = '';
  }

  const fileName = slug.replace(/-/g, '_') + '.md';
  const filePath = folderPath ? `${folderPath}${fileName}` : fileName;

  return {
    filePath,
    fileName,
    content: fileContent
  };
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
      console.log('[leetSign] Repository exists');
      return;
    }

    if (response.status === 404) {
      console.log('[leetSign] Repository not found, creating...');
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
          description: 'LeetCode solutions pushed by leetSign',
          private: false,
          auto_init: true
        })
      });

      if (!createResponse.ok) {
        const error = await createResponse.json();
        throw new Error(`Failed to create repository: ${error.message}`);
      }

      console.log('[leetSign] Repository created successfully');
    } else {
      throw new Error(`Failed to check repository: ${response.statusText}`);
    }
  } catch (error) {
    console.error('[leetSign] Error ensuring repository:', error);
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
    console.error('[leetSign] Error getting file data:', error);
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

    console.log('[leetSign] File created successfully');
  } catch (error) {
    console.error('[leetSign] Error creating file:', error);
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

    console.log('[leetSign] File updated successfully');
  } catch (error) {
    console.error('[leetSign] Error updating file:', error);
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
