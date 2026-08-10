# Quick Start Guide

Get CodeVault up and running in 5 minutes!

## TL;DR

1. **Install**: Load extension in Chrome
2. **Token**: Get GitHub Personal Access Token (repo scope)
3. **Config**: Enter token + repo name
4. **Done**: Solve a LeetCode problem and watch it sync!

## Step-by-Step (Quick Version)

### 1. Install Extension (2 min)

```
1. Open: chrome://extensions/
2. Enable: Developer mode (top-right)
3. Click: Load unpacked
4. Select: CodeVault folder
5. Pin: Click the icon to pin to toolbar
```

### 2. Create GitHub Token (2 min)

```
1. Go: https://github.com/settings/tokens
2. Click: Generate new token (classic)
3. Name: "CodeVault"
4. Select: ✅ repo  ✅ user
5. Copy: The token (you won't see it again!)
```

### 3. Configure Extension (1 min)

```
1. Click: CodeVault icon
2. Paste: GitHub token
3. Type: Repository name (e.g., "leetcode-solutions")
4. Click: Save Configuration
5. Click: Test Connection ✓
```

### 4. Test It! (Instant)

```
1. Go: https://leetcode.com/problems/two-sum/
2. Solve: The problem
3. Submit: Your solution
4. Watch: It auto-syncs to GitHub! 🎉
```

## What Gets Created?

Your GitHub repository will have files like:

```
leetcode-solutions/
├── Easy/
│   ├── two_sum.md
│   └── valid_parentheses.md
├── Medium/
│   ├── longest_substring.md
│   └── group_anagrams.md
└── Hard/
    └── median_sorted_arrays.md
```

Each file contains:
- Problem title and difficulty
- Problem description
- Your solution code
- Link to LeetCode

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| Extension not working | Refresh page + check console (F12) |
| Token invalid | Regenerate at github.com/settings/tokens |
| No file in GitHub | Check repo exists + test connection works |
| Not detecting solve | Make sure you're on LeetCode problem page |

## Next Steps

- ✅ [Full Installation Guide](INSTALLATION.md)
- ✅ [Configuration Options](README.md#configuration-options)
- ✅ [Troubleshooting](README.md#troubleshooting)
- ✅ [Contributing](CONTRIBUTING.md)

---

**Questions?** Check [README.md](README.md) or open an issue!

**Enjoying CodeVault?** Star ⭐ the repo!
