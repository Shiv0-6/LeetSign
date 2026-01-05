// Content Script - Detects when a solution is submitted on LeetCode
console.log('[leetSign] Content script loaded');

// Observe for submission success
let problemData = null;
let submissionCount = 0;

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

    // Get problem description
    const descriptionElement = document.querySelector('[class*="description"]') ||
                               document.querySelector('[data-testid="description"]');
    const description = descriptionElement ? descriptionElement.innerText : '';

    // Get code editor content
    const code = getEditorContent();

    return {
      title,
      slug,
      difficulty,
      description,
      code,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('[leetSign] Error extracting problem data:', error);
    return null;
  }
}

// Get the code from the editor
function getEditorContent() {
  try {
    // Try multiple selectors for the code editor
    const selectors = [
      '[data-testid="code-editor"]',
      '[class*="monaco-editor"]',
      '[class*="editor"]',
      'textarea',
      '[contenteditable="true"]'
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        if (element.tagName === 'TEXTAREA') {
          return element.value;
        }
        if (element.textContent && element.textContent.length > 50) {
          return element.textContent;
        }
      }
    }

    // Try to get from Monaco Editor (most common on LeetCode)
    const monacoElement = document.querySelector('.monaco-editor');
    if (monacoElement && monacoElement.monaco) {
      const editor = monacoElement.monaco;
      if (editor.getValue) return editor.getValue();
    }

    // Fallback: look for visible code text
    const codeBlocks = document.querySelectorAll('code, [class*="code"]');
    for (const block of codeBlocks) {
      if (block.offsetHeight > 0 && block.offsetWidth > 0) {
        return block.textContent.trim();
      }
    }

    return '';
  } catch (error) {
    console.error('[leetSign] Error getting editor content:', error);
    return '';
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
              console.log('[leetSign] Solution accepted detected');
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

  console.log('[leetSign] Submission listener setup');
}

// Handle when a solution is accepted
async function handleSolutionAccepted() {
  try {
    problemData = getProblemData();
    
    if (!problemData || !problemData.code || problemData.code.length < 10) {
      console.log('[leetSign] Insufficient problem data');
      return;
    }

    console.log('[leetSign] Sending solution to background script:', problemData);

    // Send message to background script
    chrome.runtime.sendMessage(
      {
        action: 'pushToGitHub',
        problemData: problemData
      },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('[leetSign] Error:', chrome.runtime.lastError);
        } else if (response) {
          console.log('[leetSign] Response:', response);
          if (response.success) {
            showNotification('Solution pushed to GitHub!');
          } else {
            showNotification('Failed to push solution: ' + (response.error || 'Unknown error'), 'error');
          }
        }
      }
    );
  } catch (error) {
    console.error('[leetSign] Error handling solution:', error);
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
            console.log('[leetSign] Submission success detected via fetch');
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
  document.addEventListener('DOMContentLoaded', setupSubmissionListener);
} else {
  setupSubmissionListener();
}

console.log('[leetSign] Content script initialized');
