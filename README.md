# leetSign - LeetCode to GitHub Sync

A powerful browser extension that automatically pushes your LeetCode solutions to GitHub, similar to LeetSync and LeetHub.

## Features

✨ **Automatic Solution Detection**: Automatically detects when you solve a LeetCode problem  
📤 **GitHub Integration**: Seamlessly pushes solutions to your GitHub repository  
🎯 **Smart Organization**: Organize solutions by difficulty or category  
⚙️ **Configurable**: Easy-to-use configuration popup for setup  
🔒 **Secure**: Uses GitHub Personal Access Tokens for authentication  
📝 **Rich Metadata**: Includes problem description, difficulty, and links  
🚀 **Zero Configuration After Setup**: Works automatically after initial setup  

## Installation

### For Chrome/Brave

1. **Clone or Download the Extension**
   ```bash
   git clone https://github.com/yourusername/leetSign.git
   cd leetSign
   ```

2. **Open Chrome Extensions Page**
   - Go to `chrome://extensions/` in your Chrome browser
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to the `LeetSign` folder and select it
   - The extension will appear in your extensions list

4. **Configure the Extension**
   - Click the leetSign icon in your extension toolbar
   - Enter your GitHub Personal Access Token
   - Enter your repository name
   - Click "Save Configuration"

### For Firefox

1. Go to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select `manifest.json` from the LeetSign folder
4. Configure as described above

## Setup Instructions

### Step 1: Create a GitHub Personal Access Token

1. Go to [GitHub Settings → Tokens](https://github.com/settings/tokens)
2. Click "Generate new token" (classic or fine-grained)
3. Required permissions:
   - ✅ `repo` - Full control of private repositories
   - ✅ `user` - Read user profile data (to get username)

4. Copy the token (you won't be able to see it again!)

### Step 2: Configure leetSign

1. Click the leetSign extension icon in your toolbar
2. Paste your GitHub token in the "GitHub Personal Access Token" field
3. Enter a repository name (e.g., `leetcode-solutions`)
4. The username will be auto-filled when you save
5. Choose your preferred folder structure:
   - **By Difficulty**: `Easy/`, `Medium/`, `Hard/` folders
   - **By Category**: Organized by problem category
   - **Flat**: All solutions in the root directory
6. Click "Save Configuration"
7. Click "Test Connection" to verify your setup

### Step 3: Start Solving!

1. Go to [LeetCode.com](https://leetcode.com)
2. Solve a problem as usual
3. When you get "Accepted", the extension automatically:
   - Captures your solution code
   - Extracts problem metadata
   - Creates a GitHub repository if it doesn't exist
   - Creates a folder for the problem (e.g., `two-sum/`)
   - Inside the folder, creates:
     - `README.md` - Contains the problem statement, description, and difficulty
     - `solution.{ext}` - Contains your code solution (extension based on language)

**Example folder structure created in your GitHub repo:**
```
leetcode-solutions/
├── two-sum/
│   ├── README.md          # Problem statement
│   └── solution.js        # Your solution code
├── add-two-numbers/
│   ├── README.md
│   └── solution.py
└── longest-substring/
    ├── README.md
    └── solution.cpp
```

That's it! Your solutions are now synced to GitHub automatically.

## File Structure

```
LeetSign/
├── manifest.json                 # Extension configuration
├── src/
│   ├── popup/
│   │   ├── popup.html           # Configuration UI
│   │   └── popup.js             # Configuration logic
│   ├── scripts/
│   │   ├── content.js           # LeetCode page detection
│   │   ├── background.js        # GitHub API interactions
│   │   └── utils.js             # Utility functions
│   ├── styles/
│   │   └── popup.css            # Styling for popup
│   └── icons/
│       ├── icon16.png           # 16x16 icon
│       ├── icon48.png           # 48x48 icon
│       └── icon128.png          # 128x128 icon
└── README.md                     # This file
```

## How It Works

When you solve a LeetCode problem, leetSign will:

1. **Detect** when you successfully submit a solution
2. **Extract** the problem details (title, description, difficulty, code)
3. **Create** a folder named after the problem slug (e.g., `two-sum`)
4. **Generate** two files in that folder:
   - `README.md` - Problem statement, description, and metadata
   - `solution.{ext}` - Your code solution with proper file extension
5. **Push** both files to your GitHub repository

### Example Output

After solving "Two Sum" in JavaScript, your repo will have:

**`two-sum/README.md`:**
```markdown
# Two Sum

**Difficulty:** Easy

**LeetCode Link:** [two-sum](https://leetcode.com/problems/two-sum/)

---

## Problem Description

Given an array of integers nums and an integer target, return indices...

---

## Solution

See [solution.js](./solution.js) for the implementation.
```

**`two-sum/solution.js`:**
```javascript
/**
 * Problem: Two Sum
 * Difficulty: Easy
 * LeetCode: https://leetcode.com/problems/two-sum/
 */

var twoSum = function(nums, target) {
    // Your solution code here
};
```

---

### Technical Details

### Content Script (`content.js`)
- Monitors the LeetCode problem page
- Detects when a solution is "Accepted"
- Extracts problem title, difficulty, description, and code
- Sends data to the background service worker

### Background Service Worker (`background.js`)
- Receives problem data from content script
- Retrieves stored GitHub configuration
- Checks if repository exists (creates if needed)
- Creates a folder for each problem with README.md and solution file
- Pushes both files to GitHub
- Handles file creation and updates

### Popup UI (`popup.html` & `popup.js`)
- Provides clean configuration interface
- Stores GitHub token securely in Chrome storage
- Validates token and tests GitHub connection
- Allows customization of folder structure and settings

## Configuration Options

| Option | Description | Default |
|--------|-------------|---------|
| **GitHub Token** | Your GitHub Personal Access Token | - |
| **Repository Name** | Name of your solutions repository | - |
| **Auto-commit** | Automatically commit on solve | Enabled |
| **Include Notes** | Include problem difficulty and tags | Enabled |
| **Folder Structure** | How to organize solutions | By Difficulty |

## Example Output

When a solution is pushed, it creates a file like:

**File**: `Medium/two_sum.md`

**Content**:
```markdown
# Two Sum

**Difficulty:** Medium

**LeetCode:** [Link](https://leetcode.com/problems/two-sum/)

## Description
Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target.

## Solution
```
def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
```

---
*Last updated: 2026-01-05T10:30:00.000Z*
```

## Troubleshooting

### Extension Not Detecting Solutions

1. **Check Console Logs**
   - Right-click the extension icon → "Inspect popup"
   - Go to the Console tab
   - Check for any error messages

2. **Verify on Correct Page**
   - Extension only works on `https://leetcode.com/problems/*`
   - Make sure you're logged into LeetCode
   - Ensure the problem page fully loads

3. **Clear Cache**
   - Go to `chrome://extensions/`
   - Find leetSign and click the refresh icon

### GitHub Push Failures

1. **Invalid Token**
   - Click "Test Connection" in the popup
   - If it fails, generate a new token and update

2. **Repository Issues**
   - Check token has `repo` scope permissions
   - Ensure your GitHub account has write access
   - Try using a different repository name

3. **Check Network**
   - Ensure you have internet connection
   - GitHub API might be temporarily unavailable

### Solutions Not Appearing in GitHub

1. Check the repository was created at `github.com/yourusername/repositoryname`
2. Verify the branch is `main` or `master`
3. Check file permissions in your GitHub account

## Security & Privacy

- **Token Storage**: GitHub tokens are stored locally in Chrome's secure storage
- **No Server Communication**: All data stays between your browser and GitHub/LeetCode
- **No Data Collection**: We don't track or analyze your solutions
- **Open Source**: Code is transparent and auditable

## Permissions Explained

- **storage**: Store your GitHub configuration locally
- **scripting**: Execute scripts on LeetCode pages
- **tabs**: Access current tab information
- **activeTab**: Interact with the active tab
- **webRequest**: Monitor network requests for solution detection

## Contributing

Contributions are welcome! Please feel free to:
- Report bugs and issues
- Suggest new features
- Submit pull requests
- Improve documentation

## Limitations

- Only works with Python, JavaScript, Java, C++, C#, Go, Rust, and TypeScript problems
- Solution detection relies on "Accepted" message (may vary with UI updates)
- GitHub API rate limit: 5,000 requests per hour per token
- Repository must be public (unless using private token with private repo scope)

## Roadmap

- [ ] Support for more problem platforms (HackerRank, CodeSignal)
- [ ] Automatic commit message customization
- [ ] Statistics dashboard
- [ ] Language-specific file organization
- [ ] Solution comparison and versioning
- [ ] Sync with multiple repositories
- [ ] Problem difficulty charts
- [ ] Tag-based organization

## License

MIT License - Feel free to use, modify, and distribute

## Disclaimer

This extension is not affiliated with LeetCode or GitHub. Use at your own risk. The developers are not responsible for any data loss or GitHub API rate limiting issues.

## Support

For issues, questions, or feature requests:
- 🐛 Open an issue on GitHub
- 💬 Check existing issues first
- 📧 Include your browser version and any error messages

---

**Made with ❤️ for LeetCode enthusiasts**

Happy coding! 🚀
