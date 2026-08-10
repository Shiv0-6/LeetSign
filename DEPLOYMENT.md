# Deployment & Publishing Guide

Guide for deploying CodeVault to Chrome Web Store, Firefox Add-ons, or your own distribution channel.

## Pre-Deployment Checklist

- [ ] All features tested and working
- [ ] No console errors or warnings
- [ ] Code reviewed and documented
- [ ] Version number updated in manifest.json
- [ ] Icons created and optimized
- [ ] README and docs updated
- [ ] All dependencies resolved
- [ ] Privacy policy reviewed
- [ ] Terms of service reviewed

## Version Management

Update version in `manifest.json`:

```json
{
  "version": "1.0.0"
}
```

Semantic Versioning: `MAJOR.MINOR.PATCH`
- **MAJOR**: Breaking changes
- **MINOR**: New features
- **PATCH**: Bug fixes

## Chrome Web Store Deployment

### Prerequisites

- Google Play Developer account ($5 one-time fee)
- GitHub repo or ZIP file of source code
- 128x128 icon (PNG or JPG)
- Screenshots (1280x800 minimum)
- Description and category

### Steps

1. **Create Developer Account**
   - Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   - Sign in with Google account
   - Pay $5 developer registration fee

2. **Prepare Assets**
   ```
   Required:
   - Extension ZIP file
   - 128x128 icon (icon128.svg converted to PNG)
   - Description (short and long)
   - Category: Productivity
   - Languages: English
   
   Optional:
   - 1280x800 screenshots
   - 440x280 promotional tiles
   - Video demo
   ```

3. **Create Listing**
   - Click "New Item"
   - Upload extension ZIP
   - Fill in details:
     - Name: "CodeVault"
     - Short description: "Automatically push LeetCode solutions to GitHub"
     - Detailed description: (from README.md)
     - Category: Productivity
     - Language: English
   - Add screenshots

4. **Set Permissions**
   - Review requested permissions
   - Provide justification for each:
     - **storage**: Store user's GitHub configuration
     - **scripting**: Execute detection on LeetCode pages
     - **tabs**: Access LeetCode page info
     - **activeTab**: Monitor current tab
     - **webRequest**: Detect solution submission

5. **Privacy Policy**
   - Add link to privacy policy
   - Example policy text:
   ```
   CodeVault does not collect, use, or share any personal data. 
   GitHub tokens are stored locally in your browser only. 
   No analytics, no tracking, no external servers.
   ```

6. **Submit for Review**
   - Review all details
   - Click "Submit for Review"
   - Wait for Google's approval (24-72 hours typically)

7. **Publish**
   - Once approved, click "Publish"
   - Extension will be live on Chrome Web Store in minutes

### Update Process

To release updates:
1. Update version in manifest.json
2. Create updated ZIP file
3. Go to Developer Dashboard
4. Click extension
5. Upload new ZIP
6. Update version history notes
7. Click "Submit for Review"
8. Publish when approved

## Firefox Add-ons Deployment

### Prerequisites

- Mozilla Developer Account (free, email verification)
- Source code (GitHub repo recommended)
- Icons and screenshots
- Privacy policy

### Steps

1. **Create Account**
   - Go to [Firefox Developer Hub](https://addons.mozilla.org/developers/)
   - Sign in with Mozilla account or create one

2. **Prepare for Signing**
   ```bash
   # Create ZIP file of extension
   cd /path/to/CodeVault
   zip -r CodeVault.zip . -x "*.git*" "node_modules/*" ".DS_Store"
   ```

3. **Submit for Review**
   - Go to "Submit a New Add-on"
   - Choose "On-site hosting"
   - Upload ZIP file
   - Fill in details:
     - Name: "CodeVault"
     - Category: Developer Tools
     - Description: (from README.md)

4. **Add Metadata**
   - Icons: 64x64, 128x128, 256x256 PNG
   - Screenshots: 1280x800 (max 5)
   - Privacy policy
   - Support email

5. **Sign Add-on**
   - Firefox reviews and signs your extension
   - Usually within 24 hours
   - Signed version is downloadable

6. **Distribute**
   - Share download link directly
   - Or list on Firefox Add-ons store

## Self-Hosted Distribution

### GitHub Releases

1. **Create Release**
   ```bash
   git tag -a v1.0.0 -m "Release version 1.0.0"
   git push origin v1.0.0
   ```

2. **Package Extension**
   ```bash
   # Create distribution ZIP
   zip -r CodeVault-v1.0.0.zip . \
     -x "*.git*" "node_modules/*" ".DS_Store" \
     "*.md" ".gitignore" "package.json"
   ```

3. **Upload to Release**
   - Go to GitHub Releases
   - Create release notes
   - Upload ZIP file
   - Users can download and load unpacked

### Personal Website

1. **Create download page**
2. **Host ZIP file**
3. **Provide installation instructions**
4. **Track downloads with analytics**

## Build & Packaging

### Create Distribution ZIP

```bash
#!/bin/bash
# script: package.sh

VERSION="1.0.0"
NAME="CodeVault"

# Create temp directory
mkdir -p dist/$NAME

# Copy files
cp -r src/ dist/$NAME/
cp manifest.json dist/$NAME/
cp README.md dist/$NAME/

# Remove unnecessary files
rm -rf dist/$NAME/.git
rm -rf dist/$NAME/node_modules
rm dist/$NAME/.gitignore
rm dist/$NAME/package-lock.json

# Create ZIP
cd dist
zip -r $NAME-$VERSION.zip $NAME/
cd ..

echo "✓ Created: dist/$NAME-$VERSION.zip"
```

Run: `bash package.sh`

## Marketing Tips

### Effective Description

```
CodeVault - Automatically push LeetCode solutions to GitHub

✨ Features:
• Automatic detection of solved problems
• One-click GitHub sync
• Beautiful organization by difficulty
• Zero configuration after setup
• 100% secure and private

🚀 Get started in 5 minutes!
```

### Screenshots

1. Configuration popup showing setup
2. LeetCode problem page with solution
3. GitHub repository showing synced solutions
4. Notification showing successful sync

### Keywords

- LeetCode
- GitHub
- Automation
- Productivity
- Sync
- Code Solutions
- Interview Prep

## Maintenance Plan

### Regular Updates

- Check LeetCode UI for changes monthly
- Test on latest Chrome/Firefox versions
- Review user feedback
- Fix bugs promptly
- Add features based on requests

### Version Release Schedule

- **Patch releases**: Monthly (bug fixes)
- **Minor releases**: Quarterly (features)
- **Major releases**: Annually (major changes)

### User Support

- Monitor GitHub issues
- Respond within 24-48 hours
- Track feature requests
- Publish release notes

## Analytics & Tracking

### Monitor Extension Usage

**Chrome Web Store:**
- Dashboard shows:
  - Active installs
  - Uninstalls
  - Crash reports
  - Ratings/reviews

**Firefox Add-ons:**
- Dashboard shows:
  - Install stats
  - Daily active users
  - Reviews
  - Version distribution

## Feedback Collection

### Survey Questions

Consider asking users:
1. "How often do you use CodeVault?"
2. "What's your favorite feature?"
3. "What would make this better?"
4. "Would you recommend it?"

### GitHub Discussions

Create discussion topics:
- Feature requests
- Show & tell
- Q&A
- Announcements

## Legal Considerations

### Privacy Policy Template

```
CodeVault Privacy Policy

1. Data Collection
   - We do NOT collect personal data
   - GitHub tokens stored locally only

2. Data Usage
   - Tokens used to authenticate with GitHub API
   - Solutions sent only to your GitHub account

3. Third Parties
   - GitHub: Code hosting and API
   - LeetCode: Problem data (not stored)

4. Changes
   - We may update this policy
   - Users will be notified via changelog
```

### Terms of Service

```
1. Disclaimer
   - User responsible for GitHub account
   - Token management is user's responsibility

2. Limitations
   - GitHub API rate limits apply
   - Extension provided "as-is"

3. Support
   - Community support via GitHub issues
   - No guaranteed SLA

4. License
   - MIT License
   - Open source and free to use
```

## Troubleshooting Deployment

| Issue | Solution |
|-------|----------|
| Store rejected for permissions | Provide detailed justification |
| Low ratings | Fix bugs, improve docs |
| Users complain about UI | Gather feedback and iterate |
| API rate limiting | Add retry logic and throttling |

## Success Metrics

Track:
- ⭐ User ratings (aim for 4.0+)
- 📊 Active installs (growth)
- 🐛 Bug reports (quantity)
- ⚡ Performance (load time)
- 😊 User satisfaction (reviews)

---

## Next Steps

1. Test thoroughly before publishing
2. Choose distribution channel
3. Follow platform guidelines
4. Monitor user feedback
5. Plan update schedule
6. Engage with community

**Ready to launch!** 🚀
