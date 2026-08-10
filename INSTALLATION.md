# Installation Guide for CodeVault

This guide will walk you through installing the CodeVault extension step-by-step.

## Prerequisites

- Google Chrome, Brave, Edge, or Firefox browser
- A GitHub account
- A GitHub Personal Access Token

## Step 1: Prepare the Extension Files

### Option A: Download from GitHub
```bash
# Clone the repository
git clone https://github.com/yourusername/CodeVault.git
cd CodeVault
```

### Option B: Manual Download
1. Go to the [CodeVault GitHub repository](https://github.com/yourusername/CodeVault)
2. Click "Code" → "Download ZIP"
3. Extract the ZIP file
4. Rename the folder to `CodeVault`

## Step 2: Install on Chrome/Brave

### For Chrome:

1. **Open Extensions Page**
   - Go to `chrome://extensions/`
   - Or: Menu (⋮) → More Tools → Extensions

2. **Enable Developer Mode**
   - Look for "Developer mode" toggle in the top-right corner
   - Turn it ON

3. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to your `CodeVault` folder
   - Click "Select Folder"

4. **Verify Installation**
   - The extension should appear in your extensions list
   - You should see the "LS" icon in your toolbar

### For Brave:

Same steps as Chrome (Brave uses Chromium)

### For Microsoft Edge:

1. Go to `edge://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `CodeVault` folder

## Step 3: Get a GitHub Personal Access Token

### Create Token:

1. Go to [GitHub Settings → Developer Settings → Personal Access Tokens (Classic)](https://github.com/settings/tokens)
   - Or: GitHub Profile Icon → Settings → Developer settings → Personal access tokens → Tokens (classic)

2. Click **"Generate new token (classic)"**

3. **Name your token** (e.g., "CodeVault")

4. **Set expiration** (e.g., 90 days or No expiration)

5. **Select scopes:**
   - ✅ `repo` - Full control of private repositories
   - ✅ `user` - Read user profile info
   - (Other scopes are optional)

6. Click **"Generate token"**

7. **IMPORTANT: Copy the token immediately!**
   - You won't be able to see it again
   - Store it securely

## Step 4: Configure CodeVault

1. **Open the Extension**
   - Click the CodeVault icon in your toolbar (or go to extensions if not pinned)
   - A popup will appear

2. **Enter GitHub Token**
   - Paste your copied token in the "GitHub Personal Access Token" field

3. **Enter Repository Name**
   - Choose a repository name (e.g., `leetcode-solutions`, `leet-sync`)
   - This repository will be created automatically if it doesn't exist

4. **Choose Folder Structure** (Optional)
   - By Difficulty (Easy/Medium/Hard)
   - By Category
   - Flat (no folders)

5. **Configure Settings** (Optional)
   - Auto-commit: automatically commit when solved
   - Include Notes: include problem difficulty and tags

6. **Save Configuration**
   - Click the **"Save Configuration"** button

7. **Test Connection**
   - Click **"Test Connection"** to verify your GitHub token
   - You should see a success message

## Step 5: Verification

### Verify the Extension Works:

1. Go to [LeetCode.com](https://leetcode.com)
2. Solve any practice problem
3. When you get "Accepted":
   - You should see a notification from CodeVault
   - The solution file should appear in your GitHub repository

### Verify Your Repository:

1. Go to [github.com/yourprofile](https://github.com)
2. Look for your new repository
3. You should see solution files like:
   - `Easy/two_sum.md`
   - `Medium/longest_substring.md`
   - etc.

## Installation for Firefox

1. **Download the Extension**
   - Clone or download CodeVault as described above

2. **Install Extension**
   - Go to `about:debugging` in Firefox
   - Click "This Firefox" on the left
   - Click "Load Temporary Add-on"
   - Select the `manifest.json` file from CodeVault folder

   **Note:** Firefox temporary installations expire when you restart the browser. For permanent installation:
   - Build and sign it (requires Mozilla Developer Account)
   - Or use "Load Temporary Add-on" each time

3. **Configure**
   - Same steps as Chrome (Steps 4-5 above)

## Troubleshooting Installation

### Extension Not Showing Up

**For Chrome:**
- Refresh the extensions page (F5)
- Check that "Developer mode" is enabled
- Try reloading the extension (⟲ icon)

**For Firefox:**
- Ensure you're using the latest version
- Check `about:debugging` to see if it's loaded

### Token Invalid Error

- Verify token was copied completely
- Check token hasn't expired
- Regenerate a new token if needed
- Ensure token has `repo` scope

### Cannot Load Unpacked

- Check the folder contains `manifest.json`
- Ensure you selected the root `CodeVault` folder, not a subfolder
- Try creating a copy of the folder in a different location

### Extension Crashes on Load

- Open Developer Console: Right-click → Inspect
- Check Console tab for error messages
- Clear browser cache and reload extension
- Ensure all files are present (especially `manifest.json`)

## What Happens Next?

Once installed and configured:

1. **Automatic Detection**: The extension monitors LeetCode problem pages
2. **Solution Capture**: When you get "Accepted", it captures:
   - Problem title and difficulty
   - Your solution code
   - Problem description and tags
3. **GitHub Push**: The solution is automatically:
   - Formatted as a markdown file
   - Pushed to your configured GitHub repository
   - Organized by difficulty or category
4. **Notifications**: You'll see a notification confirming the push

## Updating the Extension

To get the latest version:

1. Download the updated files from GitHub
2. Go to `chrome://extensions/`
3. Find CodeVault and click the trash icon to remove it
4. Reload it following steps 1-3 above

## Uninstalling

### Chrome/Brave/Edge:
1. Go to `chrome://extensions/` (or `edge://extensions/`)
2. Find CodeVault
3. Click the trash/remove icon

### Firefox:
1. Go to `about:addons`
2. Find CodeVault
3. Click the menu (...) → Remove

## Getting Help

If you encounter issues:

1. Check the [Troubleshooting Guide](README.md#troubleshooting)
2. Check existing GitHub issues
3. Open a new issue with:
   - Browser version
   - Error messages from console
   - Steps to reproduce

## Security Notes

- ⚠️ **Never share your GitHub token**
- ⚠️ **Store token securely**
- ✅ Token is stored locally in your browser only
- ✅ No data is sent to external servers
- ✅ Your LeetCode data never leaves your browser

---

**Congratulations!** You're now ready to sync your LeetCode solutions to GitHub automatically! 🎉

Need help? Check the main [README](README.md) for more information.
