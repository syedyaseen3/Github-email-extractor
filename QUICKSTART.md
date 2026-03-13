# Quick Start Guide

## 1. Install Dependencies

```bash
npm install
```

## 2. Basic Usage

Extract emails from any GitHub user:

```bash
node github-email-extractor.js <username>
```

**Example:**
```bash
node github-email-extractor.js octocat
```

## 3. (Recommended) Use a GitHub Token

Get higher rate limits by using a personal access token:

**Step 1:** Create a token at https://github.com/settings/tokens

**Step 2:** Use it in one of three ways:

```bash
# Option A: Command line
node github-email-extractor.js octocat --token YOUR_TOKEN_HERE

# Option B: Environment variable (Windows)
set GITHUB_TOKEN=YOUR_TOKEN_HERE
node github-email-extractor.js octocat

# Option B: Environment variable (Linux/Mac)
export GITHUB_TOKEN=YOUR_TOKEN_HERE
node github-email-extractor.js octocat

# Option C: .env file (recommended)
# Create .env file with: GITHUB_TOKEN=your_token_here
node github-email-extractor.js octocat
```

## 4. Save Results to File

```bash
node github-email-extractor.js octocat --output results.json
```

## 5. Common Options

```bash
# Check more commits per repository
node github-email-extractor.js octocat --commits 50

# Include forked repositories
node github-email-extractor.js octocat --no-skip-forks

# Scan all commits (slower but more thorough)
node github-email-extractor.js octocat --scan-all

# Use .patch fallback for additional emails
node github-email-extractor.js octocat --use-patch
```

## Example Output

```
============================================================
RESULTS: Found 2 unique email(s)
============================================================

Email:      octocat@nowhere.com
Author:     The Octocat
Repository: octocat/Hello-World
Commit:     7fd1a60b01f91b314f59955a4e4d4e80d8edf11d
Type:       standard

Email:      user@users.noreply.github.com
Author:     Some User
Repository: octocat/test-repo
Commit:     abc123def456
Type:       noreply
```

## Programmatic Usage

You can also use the extractor in your own Node.js scripts:

```javascript
import { GitHubEmailExtractor } from './github-email-extractor.js';

// Create extractor
const extractor = new GitHubEmailExtractor('YOUR_TOKEN');

// Extract emails
const emails = await extractor.extractEmails('octocat');

// Process results
for (const emailData of emails) {
    console.log(emailData.email);
}
```

See [example.js](example.js) for more examples.

## Need Help?

- Run `node github-email-extractor.js --help` for all options
- Check [README.md](README.md) for detailed documentation
- See [example.js](example.js) for code examples
