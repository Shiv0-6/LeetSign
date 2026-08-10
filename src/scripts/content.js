// Content Script - Detects when a solution is submitted on LeetCode
console.log('[CodeVault] Content script loaded');

// Observe for submission success
let problemData = null;
let submissionCount = 0;
let lastKnownCode = '';

// Extract problem information from the page
function getProblemData() {
  try {
    // Get problem title and slug
    const titleElement = document.querySelector('[data-testid="question-title"]');
    const title = titleElement ? titleElement.textContent.trim() : null;
    
    // Try to get problem slug from URL
    const urlMatch = window.location.pathname.match(/\/problems\/([^\/]+)/);
    const slug = urlMatch ? urlMatch[1] : null;

    // Get difficulty
    const difficultyElement = document.querySelector('[class*="difficulty"]');
    let difficulty = 'Medium';
    if (difficultyElement) {
      const text = difficultyElement.textContent;
      if (text.includes('Easy')) difficulty = 'Easy';
      else if (text.includes('Hard')) difficulty = 'Hard';
      else if (text.includes('Medium')) difficulty = 'Medium';
    }

    // Try to get difficulty from HTML class or data attributes
    const problemPanel = document.querySelector('[class*="problem-container"]') || 
                         document.querySelector('[data-testid*="problem"]');
    if (problemPanel) {
      const classList = Array.from(problemPanel.classList);
      const diffMatch = classList.find(c => c.includes('difficulty'));
      if (diffMatch) {
        if (diffMatch.includes('easy')) difficulty = 'Easy';
        else if (diffMatch.includes('hard')) difficulty = 'Hard';
        else if (diffMatch.includes('medium')) difficulty = 'Medium';
      }
    }

    // Get problem description - try multiple selectors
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
      if (elem && elem.innerText && elem.innerText.length > 50) {
        description = elem.innerText.trim();
        break;
      }
    }

    // Get code editor content
    let code = getEditorContent();
    if ((!code || code.length < 10) && lastKnownCode && lastKnownCode.length >= 10) {
      code = lastKnownCode;
    }

    const data = {
      title,
      slug,
      difficulty,
      description,
      code,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };

    // Log what we extracted for debugging
    console.log('[CodeVault] Extracted problem data:', {
      title: title ? 'Found' : 'Missing',
      slug: slug ? 'Found' : 'Missing',
      difficulty,
      descriptionLength: description ? description.length : 0,
      codeLength: code ? code.length : 0
    });

    return data;
  } catch (error) {
    console.error('[CodeVault] Error extracting problem data:', error);
    return null;
  }
}

// Get the code from the editor
function getEditorContent() {
  try {
    // Method 1: Try to access Monaco editor via global object
    if (window.monaco && window.monaco.editor) {
      const editors = window.monaco.editor.getEditors();
      if (editors && editors.length > 0) {
        const code = editors[0].getValue();
        if (code && code.length > 10) {
          return code;
        }
      }
      // Method 1b: Fallback to models if editors list is empty or not bound
      const models = window.monaco.editor.getModels ? window.monaco.editor.getModels() : [];
      if (models && models.length > 0) {
        // Prefer the largest model (usually the active editor's model)
        let best = models[0];
        for (const m of models) {
          if ((m.getValueLength ? m.getValueLength() : m.getValue().length) > (best.getValueLength ? best.getValueLength() : best.getValue().length)) {
            best = m;
          }
        }
        const codeFromModel = best.getValue();
        if (codeFromModel && codeFromModel.length > 10) {
          return codeFromModel;
        }
      }
    }

    // Method 2: Try to find Monaco editor in DOM
    const monacoEditors = document.querySelectorAll('.monaco-editor');
    for (const editorElement of monacoEditors) {
      // Check if it's visible
      if (editorElement.offsetHeight > 100) {
        // Try to get the model from the view lines
        const viewLines = editorElement.querySelectorAll('.view-line');
        if (viewLines.length > 0) {
          let code = Array.from(viewLines)
            .map(line => {
              // Get the text content, preserving spaces
              const spans = line.querySelectorAll('span');
              return Array.from(spans).map(span => span.textContent).join('');
            })
            .join('\n');
          
          if (code && code.length > 10) {
            return code;
          }
        }
      }
    }

    // Method 3: Try textarea fallback (for older UI or mobile)
    const textarea = document.querySelector('textarea[autocomplete="off"]');
    if (textarea && textarea.value) {
      return textarea.value;
    }

    // Method 4: Look for code mirror elements
    const codeMirror = document.querySelector('.CodeMirror');
    if (codeMirror && codeMirror.CodeMirror) {
      return codeMirror.CodeMirror.getValue();
    }

    console.warn('[CodeVault] Could not extract code from editor');
    return '';
  } catch (error) {
    console.error('[CodeVault] Error getting editor content:', error);
    return '';
  }
}

// Periodically cache the latest code from the editor so we have a fallback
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
    // Initial attempt and then periodic
    poll();
    setInterval(poll, 1500);
  } catch (e) {
    console.warn('[CodeVault] Code polling setup failed');
  }
}

// Listen for success messages in the DOM
function setupSubmissionListener() {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      // Check for success notification
      if (mutation.type === 'childList') {
        const addedNodes = Array.from(mutation.addedNodes);
        for (const node of addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const text = node.textContent || '';
            
            // Check for accepted/passed messages
            if (
              text.includes('Accepted') || 
              text.includes('accepted') ||
              text.includes('passed') ||
              text.includes('Passed')
            ) {
              console.log('[CodeVault] Solution accepted detected');
              handleSolutionAccepted();
              return;
            }
          }
        }
      }
    }
  });

  const container = document.body || document.documentElement;
  observer.observe(container, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style']
  });

  console.log('[CodeVault] Submission listener setup');
}

// Handle when a solution is accepted
async function handleSolutionAccepted() {
  try {
    // Wait a bit for the page to settle after submission
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    problemData = getProblemData();
    
    if (!problemData) {
      console.error('[CodeVault] Failed to extract problem data');
      showNotification('Failed to extract problem data', 'error');
      return;
    }
    
    if (!problemData.code || problemData.code.length < 10) {
      console.error('[CodeVault] Insufficient code data. Code length:', problemData.code ? problemData.code.length : 0);
      showNotification('Failed to extract your code. Please try again.', 'error');
      return;
    }

    console.log('[CodeVault] Sending solution to background script:', {
      ...problemData,
      code: `${problemData.code.substring(0, 50)}... (${problemData.code.length} chars)`,
      description: `${problemData.description.substring(0, 50)}... (${problemData.description.length} chars)`
    });

    // Send message to background script
    chrome.runtime.sendMessage(
      {
        action: 'pushToGitHub',
        problemData: problemData
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[CodeVault] Error:', chrome.runtime.lastError);
        } else if (response) {
          console.log('[CodeVault] Response:', response);
          if (response.success) {
            showNotification('Solution pushed to GitHub!');
          } else {
            showNotification('Failed to push solution: ' + (response.error || 'Unknown error'), 'error');
          }
        }
      }
    );
  } catch (error) {
    console.error('[CodeVault] Error handling solution:', error);
  }
}

// Show notification
function showNotification(message, type = 'success') {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    background: ${type === 'success' ? '#28a745' : '#dc3545'};
    color: white;
    border-radius: 6px;
    font-weight: 500;
    z-index: 10000;
    animation: slideIn 0.3s ease;
    font-size: 14px;
    max-width: 300px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

// Alternative: Listen for API calls using intercepted fetch/XHR
const originalFetch = window.fetch;
window.fetch = function(...args) {
  const promise = originalFetch.apply(this, args);
  
  // Check if it's a submission API call
  const urlStr = args[0] ? args[0].toString() : '';
  if (urlStr.includes('/submissions') || urlStr.includes('/submit')) {
    promise.then(response => {
      if (response.ok) {
        response.clone().json().then(data => {
          // Check if submission was accepted
          if (data.status_code === 10 || data.state === 'SUCCESS' || data.message === 'Accepted') {
            console.log('[CodeVault] Submission success detected via fetch');
            handleSolutionAccepted();
          }
        }).catch(() => {});
      }
    }).catch(() => {});
  }
  
  return promise;
};

// Setup listeners when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setupSubmissionListener();
    startCodePolling();
  });
} else {
  setupSubmissionListener();
  startCodePolling();
}

console.log('[CodeVault] Content script initialized');
