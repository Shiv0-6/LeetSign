// Save configuration
document.getElementById('saveBtn').addEventListener('click', saveConfiguration);
document.getElementById('testBtn').addEventListener('click', testConnection);
document.getElementById('clearBtn').addEventListener('click', clearConfiguration);

// Load saved configuration and stats on popup open
document.addEventListener('DOMContentLoaded', () => {
  loadConfiguration();
  loadStats();
  setupCollapsibles();
});

function sanitizeRepoName(repo) {
  if (!repo) return '';
  let cleaned = repo.trim().replace(/\.git$/i, '');
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/').filter(Boolean);
    cleaned = parts[parts.length - 1];
  }
  return cleaned;
}

async function saveConfiguration() {
  const token = document.getElementById('githubToken').value.trim();
  const repoRaw = document.getElementById('githubRepo').value.trim();
  const repo = sanitizeRepoName(repoRaw);
  const autoCommit = document.getElementById('autoCommit').checked;
  const includeNotes = document.getElementById('includeNotes').checked;
  const folderStructure = document.getElementById('folderStructure').value;

  if (!token || !repo) {
    showMessage('Please fill in all required fields', 'error');
    return;
  }

  // Verify token format
  if (!token.startsWith('ghp_') && !token.startsWith('github_pat_')) {
    showMessage('Invalid GitHub token format (must start with ghp_ or github_pat_)', 'error');
    return;
  }

  try {
    // Get username from token
    const username = await getGitHubUsername(token);
    if (!username) {
      showMessage('Invalid GitHub token or cannot access GitHub API', 'error');
      return;
    }

    const config = {
      githubToken: token,
      githubRepo: repo,
      githubUsername: username,
      autoCommit,
      includeNotes,
      folderStructure,
      lastSaved: new Date().toISOString()
    };

    chrome.storage.local.set({ CodeVaultConfig: config }, () => {
      document.getElementById('githubRepo').value = repo;
      document.getElementById('githubUsername').value = username;
      showMessage('Configuration saved successfully!', 'success');
    });
  } catch (error) {
    showMessage('Error saving configuration: ' + error.message, 'error');
  }
}

async function testConnection() {
  const token = document.getElementById('githubToken').value.trim();
  const repoRaw = document.getElementById('githubRepo').value.trim();
  const repo = sanitizeRepoName(repoRaw);

  if (!token) {
    showMessage('Please fill in your GitHub token', 'error');
    return;
  }

  try {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    if (response.ok) {
      const userData = await response.json();
      document.getElementById('githubUsername').value = userData.login;

      if (repo) {
        // Test repo access
        const repoResponse = await fetch(`https://api.github.com/repos/${userData.login}/${repo}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/vnd.github.v3+json'
          }
        });

        if (repoResponse.ok) {
          showMessage(`✓ Connected as ${userData.login} (Repo '${repo}' found)`, 'success');
        } else if (repoResponse.status === 404) {
          showMessage(`✓ Connected as ${userData.login} ('${repo}' will be created automatically on first push)`, 'success');
        } else {
          showMessage(`✓ Connected as ${userData.login}, but repo status: ${repoResponse.statusText}`, 'error');
        }
      } else {
        showMessage(`✓ Connected as ${userData.login}`, 'success');
      }
    } else if (response.status === 401) {
      showMessage('Invalid or expired GitHub token', 'error');
    } else {
      showMessage('Failed to connect to GitHub API', 'error');
    }
  } catch (error) {
    showMessage('Error: ' + error.message, 'error');
  }
}

async function getGitHubUsername(token) {
  try {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    if (response.ok) {
      const userData = await response.json();
      return userData.login;
    }
    return null;
  } catch (error) {
    console.error('Error getting GitHub username:', error);
    return null;
  }
}

function loadConfiguration() {
  chrome.storage.local.get(['CodeVaultConfig', 'leetSignConfig'], (result) => {
    const config = result.CodeVaultConfig || result.leetSignConfig;
    if (config) {
      document.getElementById('githubToken').value = config.githubToken || '';
      document.getElementById('githubRepo').value = config.githubRepo || '';
      document.getElementById('githubUsername').value = config.githubUsername || '';
      document.getElementById('autoCommit').checked = config.autoCommit !== false;
      document.getElementById('includeNotes').checked = config.includeNotes !== false;
      document.getElementById('folderStructure').value = config.folderStructure || 'questions';
    }
  });
}

function clearConfiguration() {
  if (confirm('Are you sure you want to clear all configuration? This cannot be undone.')) {
    chrome.storage.local.remove(['CodeVaultConfig', 'leetSignConfig'], () => {
      document.getElementById('githubToken').value = '';
      document.getElementById('githubRepo').value = '';
      document.getElementById('githubUsername').value = '';
      document.getElementById('autoCommit').checked = true;
      document.getElementById('includeNotes').checked = true;
      document.getElementById('folderStructure').value = 'questions';
      showMessage('Configuration cleared', 'success');
    });
  }
}

function loadStats() {
  chrome.runtime.sendMessage({ action: 'getStats' }, (response) => {
    if (response && response.success && response.stats) {
      renderStats(response.stats);
    } else {
      renderStats();
    }
  });
}

function renderStats(stats = {}) {
  const easy = Array.isArray(stats.easy) ? stats.easy.length : 0;
  const medium = Array.isArray(stats.medium) ? stats.medium.length : 0;
  const hard = Array.isArray(stats.hard) ? stats.hard.length : 0;
  const total = Number.isFinite(stats.total) ? stats.total : (easy + medium + hard);
  const updated = stats.lastUpdated ? new Date(stats.lastUpdated).toLocaleString() : '—';

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('statEasy', easy);
  setText('statMedium', medium);
  setText('statHard', hard);
  setText('statTotal', total);
  setText('statUpdated', updated);
}

function setupCollapsibles() {
  const sections = document.querySelectorAll('.collapsible');
  sections.forEach(section => {
    const header = section.querySelector('[data-toggle]');
    const chevron = section.querySelector('.chevron');
    const body = section.querySelector('.section-body');
    if (!header || !body) return;

    const setCollapsed = (collapsed) => {
      section.classList.toggle('collapsed', collapsed);
      section.dataset.pinned = collapsed ? 'false' : (section.dataset.pinned || 'false');
      if (chevron) chevron.textContent = collapsed ? '▸' : '▾';
    };

    // Start collapsed
    setCollapsed(true);

    header.addEventListener('click', () => {
      const pinned = section.dataset.pinned === 'true';
      const collapsed = section.classList.contains('collapsed');
      if (collapsed) {
        section.dataset.pinned = 'true';
        setCollapsed(false);
      } else if (pinned) {
        section.dataset.pinned = 'false';
        setCollapsed(true);
      }
    });

    section.addEventListener('mouseenter', () => {
      if (section.classList.contains('collapsed')) {
        setCollapsed(false);
      }
    });

    section.addEventListener('mouseleave', () => {
      const pinned = section.dataset.pinned === 'true';
      if (!pinned) setCollapsed(true);
    });
  });
}

function showMessage(message, type) {
  const messageEl = document.getElementById('statusMessage');
  messageEl.textContent = message;
  messageEl.className = `status-message ${type}`;
  messageEl.classList.remove('hidden');

  setTimeout(() => {
    messageEl.classList.add('hidden');
  }, 4000);
}
