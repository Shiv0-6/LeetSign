// Content Script - Detects when a solution is submitted on LeetCode
console.log('[CodeVault] Content script loaded');

let isPushing = false;
let lastPushTime = 0;
let lastKnownCode = '';
let lastSubmittedAt = 0;
let hasPushedForCurrentSubmission = false;

// Extract problem information from the page
function getProblemData() {
  try {
    // 1. Try to get problem slug from URL
    const urlMatch = window.location.pathname.match(/\/problems\/([^\/]+)/);
    const slug = urlMatch ? urlMatch[1] : null;

    // 2. Get problem title with multiple fallback selectors
    let title = null;
    const titleSelectors = [
      '[data-cy="question-title"]',
      '[data-testid="question-title"]',
      'div[class*="text-title-large"]',
      'div[class*="text-lg"][class*="font-medium"]',
      'h4[data-cy="question-title"]',
      '.question-title'
    ];

    for (const selector of titleSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent.trim()) {
        title = el.textContent.trim();
        break;
      }
    }

    if (!title && document.title) {
      const cleanTitle = document.title.replace(/- LeetCode.*$/i, '').trim();
      if (cleanTitle && !cleanTitle.toLowerCase().includes('problem')) {
        title = cleanTitle;
      }
    }

    if (!title && slug) {
      title = slug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }

    // 3. Get difficulty
    let difficulty = 'Medium';
    const diffSelectors = [
      '[class*="difficulty"]',
      '[data-difficulty]',
      'div[class*="text-olive"]',
      'div[class*="text-yellow"]',
      'div[class*="text-pink"]',
      'span[class*="text-easy"]',
      'span[class*="text-medium"]',
      'span[class*="text-hard"]'
    ];

    for (const selector of diffSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent) {
        const text = el.textContent.trim();
        if (/easy/i.test(text)) { difficulty = 'Easy'; break; }
        if (/medium/i.test(text)) { difficulty = 'Medium'; break; }
        if (/hard/i.test(text)) { difficulty = 'Hard'; break; }
      }
    }

    // 4. Get problem description
    let description = '';
    const descSelectors = [
      '[data-track-load="description_content"]',
      '.elfjS[data-track-load="description_content"]',
      '[class*="elfjS"]',
      '[class*="_1l1MA"]',
      '.question-content',
      '[class*="question-content"]',
      '[data-cy="question-content"]'
    ];

    for (const selector of descSelectors) {
      const elem = document.querySelector(selector);
      if (elem && elem.innerText && elem.innerText.length > 30) {
        description = elem.innerText.trim();
        break;
      }
    }

    // 5. Get code editor content
    let code = getEditorContent();
    if ((!code || code.length < 10) && lastKnownCode && lastKnownCode.length >= 10) {
      code = lastKnownCode;
    }

    // 6. Detect selected programming language
    const language = getSelectedLanguage();

    const data = {
      title: title || slug || 'LeetCode Problem',
      slug: slug || 'unknown-problem',
      difficulty,
      language,
      description: description || 'No description available.',
      code: code || '',
      url: window.location.href,
      timestamp: new Date().toISOString()
    };

    console.log('[CodeVault] Extracted problem data:', {
      title: data.title,
      slug: data.slug,
      difficulty: data.difficulty,
      language: data.language,
      codeLength: data.code.length
    });

    return data;
  } catch (error) {
    console.error('[CodeVault] Error extracting problem data:', error);
    return null;
  }
}

// Detect language from LeetCode UI
function getSelectedLanguage() {
  try {
    const validLangs = [
      'C++', 'Java', 'Python', 'Python3', 'C', 'C#', 'JavaScript', 'TypeScript',
      'Go', 'Rust', 'Kotlin', 'Swift', 'Ruby', 'PHP', 'Dart', 'Scala', 'Elixir', 'Erlang', 'Racket'
    ];

    // Check language button selectors
    const langBtnSelectors = [
      'button[id*="headlessui-listbox-button"]',
      'button[data-cy="lang-select"]',
      'div[class*="editor"] button[class*="rounded"]',
      'button[class*="text-xs"][class*="rounded"]',
      '.ant-select-selection-selected-value'
    ];

    for (const selector of langBtnSelectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent) {
        const text = el.textContent.trim();
        for (const lang of validLangs) {
          if (text.toLowerCase() === lang.toLowerCase() || text === lang) {
            return lang;
          }
        }
      }
    }

    // Check buttons in the editor header
    const allButtons = document.querySelectorAll('button');
    for (const btn of allButtons) {
      const text = (btn.textContent || '').trim();
      for (const lang of validLangs) {
        if (text === lang) {
          return lang;
        }
      }
    }

    // Check Monaco editor data attributes
    const monaco = document.querySelector('.monaco-editor');
    if (monaco) {
      const modeId = monaco.getAttribute('data-mode-id') || monaco.getAttribute('data-lang');
      if (modeId) return modeId;
    }
  } catch (e) {
    console.warn('[CodeVault] Language detection warning:', e);
  }
  return null;
}

// Get the code from the editor
function getEditorContent() {
  try {
    // Method 1: Check Monaco editor in DOM
    const monacoEditors = document.querySelectorAll('.monaco-editor');
    for (const editorElement of monacoEditors) {
      const viewLines = editorElement.querySelectorAll('.view-line');
      if (viewLines.length > 0) {
        const code = Array.from(viewLines)
          .map(line => {
            const spans = line.querySelectorAll('span');
            return Array.from(spans).map(span => span.textContent).join('');
          })
          .join('\n');
        
        if (code && code.trim().length > 5) {
          return code;
        }
      }
    }

    // Method 2: Check for code block inside submission result panel if open
    const codeBlocks = document.querySelectorAll('code, pre');
    for (const block of codeBlocks) {
      if (block.textContent && block.textContent.length > 20 && !block.closest('[data-track-load="description_content"]')) {
        return block.textContent;
      }
    }

    // Method 3: Check textarea fallback
    const textarea = document.querySelector('textarea[autocomplete="off"], textarea.inputarea');
    if (textarea && textarea.value && textarea.value.length > 5) {
      return textarea.value;
    }

    return '';
  } catch (error) {
    console.error('[CodeVault] Error getting editor content:', error);
    return '';
  }
}

// Periodically cache the latest code from the editor
function startCodePolling() {
  try {
    const poll = () => {
      try {
        const code = getEditorContent();
        if (code && code.length >= 10) {
          lastKnownCode = code;
        }
      } catch (_) {}
    };
    poll();
    setInterval(poll, 2000);
  } catch (e) {
    console.warn('[CodeVault] Code polling setup failed');
  }
}

// Method A: Listen for clicks on the Submit button
function setupSubmitButtonListener() {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!target) return;

    const submitBtn = target.closest(
      'button[data-e2e-locator="console-submit-button"], button[class*="submit"], button'
    );

    if (submitBtn) {
      const text = (submitBtn.textContent || '').trim().toLowerCase();
      if (text.includes('submit') || submitBtn.getAttribute('data-e2e-locator') === 'console-submit-button') {
        console.log('[CodeVault] Submit button clicked - resetting submission state');
        lastSubmittedAt = Date.now();
        hasPushedForCurrentSubmission = false; // Reset so new submission can push
        const code = getEditorContent();
        if (code && code.length >= 10) {
          lastKnownCode = code;
        }
        pollForSubmissionResult();
      }
    }
  }, true);
}

// Poll for "Accepted" result after submission
function pollForSubmissionResult() {
  let attempts = 0;
  const maxAttempts = 30; // 30 * 800ms = 24s
  const interval = setInterval(() => {
    attempts++;
    if (hasPushedForCurrentSubmission) {
      clearInterval(interval);
      return;
    }

    if (isAcceptedStatePresent()) {
      clearInterval(interval);
      console.log('[CodeVault] Accepted detected via polling after submit');
      triggerPush(false);
    } else if (attempts >= maxAttempts) {
      clearInterval(interval);
    }
  }, 800);
}

// Method B: MutationObserver to observe DOM changes
function setupMutationListener() {
  const observer = new MutationObserver(() => {
    // Only auto-trigger if we have not pushed for this submission yet AND a recent submit was made
    if (!hasPushedForCurrentSubmission && (Date.now() - lastSubmittedAt < 45000)) {
      if (isAcceptedStatePresent()) {
        triggerPush(false);
      }
    }
  });

  const container = document.body || document.documentElement;
  observer.observe(container, {
    childList: true,
    subtree: true,
    attributes: true
  });
}

// Helper to verify if "Accepted" submission is currently showing
function isAcceptedStatePresent() {
  const acceptedElements = document.querySelectorAll(
    '[data-e2e-locator="submission-result"], [class*="text-green"], [class*="text-olive"], [class*="text-success"], [data-status="Accepted"], span[class*="text-sd-easy"]'
  );

  for (const el of acceptedElements) {
    const text = el.textContent ? el.textContent.trim() : '';
    if (
      text === 'Accepted' ||
      text.startsWith('Accepted\n') ||
      text.includes('Submission Result: Accepted')
    ) {
      if (!el.closest('[data-track-load="description_content"]') && !el.closest('.question-content')) {
        return true;
      }
    }
  }
  return false;
}

// Trigger push with debounce protection
function triggerPush(manual = false) {
  const now = Date.now();
  
  if (hasPushedForCurrentSubmission && !manual) {
    return;
  }

  if (isPushing || (!manual && (now - lastPushTime < 10000))) {
    return;
  }

  isPushing = true;
  lastPushTime = now;
  hasPushedForCurrentSubmission = true; // Mark as pushed immediately to stop loops

  showNotification('CodeVault: Pushing solution to GitHub...', 'info');

  setTimeout(async () => {
    try {
      await handleSolutionAccepted();
    } finally {
      isPushing = false;
    }
  }, manual ? 100 : 800);
}

// Handle sending problem data to background service worker
async function handleSolutionAccepted() {
  try {
    const problemData = getProblemData();

    if (!problemData || !problemData.slug) {
      console.error('[CodeVault] Failed to extract problem data');
      showNotification('CodeVault: Failed to extract problem data', 'error');
      return;
    }

    if (!problemData.code || problemData.code.length < 5) {
      console.error('[CodeVault] Insufficient code data');
      showNotification('CodeVault: Could not capture code. Please keep editor in view and try again.', 'error');
      return;
    }

    console.log('[CodeVault] Pushing problem to GitHub:', {
      title: problemData.title,
      slug: problemData.slug,
      difficulty: problemData.difficulty,
      language: problemData.language,
      codePreview: problemData.code.substring(0, 40)
    });

    if (!chrome.runtime?.id) {
      showNotification('Extension updated: Please refresh this page (F5) to re-connect.', 'info');
      return;
    }

    chrome.runtime.sendMessage(
      {
        action: 'pushToGitHub',
        problemData: problemData
      },
      (response) => {
        if (chrome.runtime.lastError) {
          const errMsg = chrome.runtime.lastError.message || '';
          console.error('[CodeVault] Runtime Error:', errMsg);
          if (errMsg.includes('context invalidated')) {
            showNotification('Extension updated: Please refresh this page (F5) to re-connect.', 'info');
          } else {
            showNotification('CodeVault Error: ' + errMsg, 'error');
          }
        } else if (response) {
          console.log('[CodeVault] Response:', response);
          if (response.success) {
            showNotification(`✓ ${problemData.title} synced to GitHub!`, 'success');
          } else {
            showNotification('Failed to push solution: ' + (response.error || 'Unknown error'), 'error');
          }
        }
      }
    );
  } catch (error) {
    console.error('[CodeVault] Error handling solution:', error);
    const msg = error.message || '';
    if (msg.includes('context invalidated')) {
      showNotification('Extension updated: Please refresh this page (F5) to re-connect.', 'info');
    } else {
      showNotification('CodeVault Error: ' + msg, 'error');
    }
  }
}

// Inject Floating Quick-Sync Button on LeetCode page
function injectSyncButton() {
  if (document.getElementById('codevault-sync-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'codevault-sync-btn';
  btn.innerHTML = '⚡ Sync to GitHub';
  btn.title = 'CodeVault: Click to sync current solution to GitHub';
  btn.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    padding: 10px 16px;
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    z-index: 99999;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
    display: flex;
    align-items: center;
    gap: 6px;
    transition: all 0.2s ease;
  `;

  btn.onmouseover = () => {
    btn.style.background = '#1d4ed8';
    btn.style.transform = 'scale(1.05)';
  };
  btn.onmouseout = () => {
    btn.style.background = '#2563eb';
    btn.style.transform = 'scale(1)';
  };

  btn.onclick = (e) => {
    e.preventDefault();
    triggerPush(true);
  };

  (document.body || document.documentElement).appendChild(btn);
}

// Show notification toast
function showNotification(message, type = 'success') {
  const existing = document.getElementById('codevault-toast');
  if (existing) existing.remove();

  const bgColors = {
    success: '#10b981',
    error: '#ef4444',
    info: '#3b82f6'
  };

  const notification = document.createElement('div');
  notification.id = 'codevault-toast';
  notification.style.cssText = `
    position: fixed;
    top: 24px;
    right: 24px;
    padding: 14px 18px;
    background: ${bgColors[type] || bgColors.success};
    color: #ffffff;
    border-radius: 8px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 14px;
    font-weight: 600;
    z-index: 999999;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    gap: 8px;
    transition: opacity 0.3s ease, transform 0.3s ease;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(-10px)';
    setTimeout(() => notification.remove(), 300);
  }, 4500);
}

// Initialize listeners
function init() {
  setupSubmitButtonListener();
  setupMutationListener();
  startCodePolling();
  setTimeout(injectSyncButton, 1500);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

console.log('[CodeVault] Content script initialized');
