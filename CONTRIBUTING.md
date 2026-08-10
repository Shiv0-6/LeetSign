# Contributing to CodeVault

Thank you for your interest in contributing to CodeVault! This document provides guidelines and instructions for contributing.

## How to Contribute

### Reporting Bugs

Before reporting a bug:
1. Check if the bug already exists in [Issues](https://github.com/yourusername/CodeVault/issues)
2. Ensure you're using the latest version

**When reporting, please include:**
- Browser and version (e.g., Chrome 120.0)
- OS and version
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots if applicable
- Console errors (F12 → Console)

### Requesting Features

Feature requests are welcome! Please:
1. Check if the feature already exists or was discussed
2. Describe the use case and why it's needed
3. Provide examples if possible

### Submitting Pull Requests

1. **Fork the repository**
   ```bash
   git clone https://github.com/yourusername/CodeVault.git
   cd CodeVault
   ```

2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make your changes**
   - Follow the code style guide (see below)
   - Add comments for complex logic
   - Test thoroughly

4. **Test your changes**
   - Load the extension in Chrome
   - Test on various LeetCode problems
   - Check browser console for errors

5. **Commit your changes**
   ```bash
   git add .
   git commit -m "Add feature: your feature description"
   ```

6. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

7. **Open a Pull Request**
   - Compare to `main` branch
   - Describe your changes
   - Link to related issues

## Code Style Guide

### JavaScript

```javascript
// Use descriptive variable names
const problemTitle = document.querySelector('[data-testid="question-title"]');

// Use arrow functions
const extractDifficulty = () => {
  // ...
};

// Use const by default, let if needed, avoid var
const MAX_ATTEMPTS = 3;
let attemptCount = 0;

// Add JSDoc comments for functions
/**
 * Extract problem data from LeetCode page
 * @returns {Object} Problem data object
 */
function getProblemData() {
  // ...
}

// Use meaningful comments
// Extract difficulty from element classes and text
const difficulty = extractDifficulty(element);
```

### HTML

```html
<!-- Use semantic HTML -->
<section class="configuration">
  <h2>Settings</h2>
  <form>
    <!-- Use meaningful IDs and classes -->
    <input id="githubToken" type="password" class="input" />
  </form>
</section>
```

### CSS

```css
/* Use meaningful class names */
.btn-primary {
  /* Group related properties */
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 11px 16px;
  border-radius: 6px;
  
  /* Use proper spacing and organization */
  font-size: 13px;
  font-weight: 600;
}

/* Use mobile-first or organized media queries */
@media (max-width: 480px) {
  .container {
    width: 100%;
  }
}
```

## Project Structure

```
CodeVault/
├── src/
│   ├── popup/           # Configuration UI
│   ├── scripts/         # Core functionality
│   │   ├── content.js   # Page detection
│   │   ├── background.js # GitHub API
│   │   └── utils.js     # Utilities
│   ├── styles/          # CSS styling
│   └── icons/           # Extension icons
├── manifest.json        # Extension config
├── README.md            # Main documentation
├── INSTALLATION.md      # Setup guide
└── CONTRIBUTING.md      # This file
```

## Areas for Contribution

### High Priority
- [ ] Support for more programming languages
- [ ] Better solution detection (especially for newer UI)
- [ ] Custom commit message templates
- [ ] Solution statistics and dashboard
- [ ] Error handling improvements

### Medium Priority
- [ ] Support for other platforms (HackerRank, CodeSignal)
- [ ] Language-specific folder organization
- [ ] Automatic README generation
- [ ] Solution comparison features
- [ ] Batch sync functionality

### Low Priority
- [ ] UI theme customization
- [ ] Solution tagging system
- [ ] Analytics
- [ ] Community features

## Development Setup

### Local Testing

1. **Load extension in Chrome**
   ```bash
   # Go to chrome://extensions/
   # Enable Developer Mode
   # Click Load Unpacked → Select CodeVault folder
   ```

2. **Inspect extension**
   - Right-click extension icon → Inspect
   - Open DevTools (F12)
   - Check Console for errors

3. **Test on LeetCode**
   - Go to any LeetCode problem
   - Open DevTools (F12)
   - Check Console for [CodeVault] logs
   - Solve a problem and verify detection

### Debugging Tips

```javascript
// Use console logs with distinctive prefix
console.log('[CodeVault] Message here');
console.error('[CodeVault] Error here');

// Check if DOM elements exist
if (element) {
  console.log('[CodeVault] Element found:', element.textContent);
} else {
  console.log('[CodeVault] Element not found');
}

// Log function parameters
function saveSolution(data) {
  console.log('[CodeVault] Saving solution:', data);
  // ...
}
```

## Testing Checklist

Before submitting PR:

- [ ] All code follows style guide
- [ ] No console errors or warnings
- [ ] Extension loads without errors
- [ ] Feature works on LeetCode problem pages
- [ ] GitHub integration works
- [ ] Configuration saves properly
- [ ] Tested on Chrome/Brave
- [ ] Tested on Firefox (if applicable)
- [ ] No hardcoded values
- [ ] Comments added for complex logic

## Commit Message Guidelines

```
# Good
git commit -m "Fix: solution detection for problems with special characters"
git commit -m "Feature: add custom folder structure options"
git commit -m "Docs: update installation guide"
git commit -m "Refactor: simplify GitHub API calls"

# Avoid
git commit -m "fixed stuff"
git commit -m "WIP"
git commit -m "asdf"
```

## Branch Naming

```
feature/feature-name          # New features
fix/bug-description           # Bug fixes
docs/documentation-topic      # Documentation
refactor/change-description   # Code refactoring
chore/maintenance-task        # Maintenance
```

## Code Review Process

1. Maintainer reviews PR
2. Changes may be requested
3. Update your PR with requested changes
4. Maintainer approves and merges

**Be respectful and constructive in reviews!**

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Code of Conduct

- Be respectful and inclusive
- Assume good intentions
- Give credit where due
- Focus on code, not person
- Help others when you can

## Questions?

- Check existing issues/discussions
- Open a discussion on GitHub
- Email the maintainers

---

**Thank you for contributing to CodeVault!** 🙌

Your help makes this extension better for everyone.
