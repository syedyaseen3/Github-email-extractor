# GitHub Commit Email Extractor

Extract email addresses from commit metadata in a GitHub user's public repositories.

> 📦 **Built with Node.js** - Fast, modern, and easy to use.

## Features

- ✅ Fetch all public repositories for a given GitHub username
- ✅ Extract email addresses from commit metadata via GitHub API
- ✅ Optional `.patch` endpoint fallback for additional email discovery
- ✅ Identify and flag GitHub noreply emails
- ✅ Automatic deduplication of email addresses
- ✅ Configurable repository filtering (skip forks, etc.)
- ✅ Rate limit handling (supports both authenticated and unauthenticated requests)
- ✅ Export results to JSON

## Installation

### Prerequisites

- Node.js 16.0 or higher
- npm (comes with Node.js)

### Setup

1. Clone or download this repository:
```bash
cd Github-email-fetcher
```

2. Install dependencies:
```bash
npm install
```

3. (Optional but recommended) Set up a GitHub Personal Access Token:
   - Go to [GitHub Settings > Tokens](https://github.com/settings/tokens)
   - Generate a new token (classic)
   - No special scopes are required for public repositories
   - Copy the token

4. (Optional) Create a `.env` file:
```bash
cp .env.example .env
# Edit .env and add your token
```

## Usage

### Basic Usage

Extract emails from a GitHub user:

```bash
node github-email-extractor.js <username>
```

Example:
```bash
node github-email-extractor.js johndoe
```

### With GitHub Token

For higher rate limits (5000 requests/hour instead of 60):

```bash
# Option 1: Command line argument
node github-email-extractor.js johndoe --token YOUR_GITHUB_TOKEN

# Option 2: Environment variable
set GITHUB_TOKEN=YOUR_GITHUB_TOKEN  # Windows
export GITHUB_TOKEN=YOUR_GITHUB_TOKEN  # Linux/Mac
node github-email-extractor.js johndoe

# Option 3: Use .env file (recommended)
# Create .env file with: GITHUB_TOKEN=your_token_here
node github-email-extractor.js johndoe
```

### Advanced Options

```bash
# Include forked repositories
node github-email-extractor.js johndoe --no-skip-forks

# Check more commits per repository (default: 20)
node github-email-extractor.js johndoe --commits 50

# Use .patch endpoint as fallback
node github-email-extractor.js johndoe --use-patch

# Scan all commits in each repo (don't stop after first email)
node github-email-extractor.js johndoe --scan-all

# Save results to JSON file
node github-email-extractor.js johndoe --output results.json

# Combine options
node github-email-extractor.js johndoe --token YOUR_TOKEN --commits 50 --output results.json
```

## Command-Line Arguments

| Argument | Description | Default |
|----------|-------------|---------|
| `username` | GitHub username to scan (required) | - |
| `--token` | GitHub personal access token | None |
| `--no-skip-forks` | Include forked repositories | False |
| `--commits` | Number of commits to check per repo | 20 |
| `--use-patch` | Use .patch endpoint as fallback | False |
| `--scan-all` | Don't stop after finding first email in repo | False |
| `--output` | Save results to JSON file | None |

## Output Format

The program outputs discovered emails in the following format:

```json
[
  {
    "email": "john@company.com",
    "repo": "johndoe/project-x",
    "commit_sha": "a1b2c3d4e5f6",
    "author": "John Doe",
    "email_type": "standard"
  },
  {
    "email": "123456+johndoe@users.noreply.github.com",
    "repo": "johndoe/another-repo",
    "commit_sha": "f6e5d4c3b2a1",
    "author": "John Doe",
    "email_type": "noreply"
  }
]
```

### Fields

- `email`: The extracted email address
- `repo`: Repository in format `owner/repo`
- `commit_sha`: The commit SHA where the email was found
- `author`: Commit author name
- `email_type`: Either `"standard"` or `"noreply"` (for GitHub masked emails)

## How It Works

### Workflow

1. **Fetch Repositories**: Retrieves all public repositories for the specified username
2. **Filter Repositories**: Optionally skips forks and sorts by last update
3. **Fetch Commits**: Gets recent commits from each repository (default: 20 per repo)
4. **Extract Emails**: Parses commit metadata to find author email addresses
5. **Patch Fallback** (optional): If no email found, tries the `.patch` endpoint
6. **Deduplicate**: Removes duplicate emails from results
7. **Output**: Displays results and optionally saves to JSON

### Rate Limits

GitHub API has the following rate limits:

- **Unauthenticated**: 60 requests/hour
- **Authenticated**: 5,000 requests/hour

The program automatically monitors rate limits and will pause if necessary.

### Performance Optimization

By default, the program:
- Skips forked repositories
- Checks only the first 20 commits per repository
- Stops scanning a repository after finding the first email
- Sorts repositories by last update (most recent first)

These optimizations can be disabled with command-line flags.

## Examples

### Example 1: Quick Scan

```bash
node github-email-extractor.js torvalds
```

Output:
```
Fetching repositories for user: torvalds
Found 12 repositories
Scanning 8 repositories (after filtering)
[1/8] Scanning torvalds/linux...
  Found: torvalds@linux-foundation.org (standard)
...

============================================================
RESULTS: Found 2 unique email(s)
============================================================

Email:      torvalds@linux-foundation.org
Author:     Linus Torvalds
Repository: torvalds/linux
Commit:     a1b2c3d4
Type:       standard
```

### Example 2: Comprehensive Scan with Output

```bash
node github-email-extractor.js johndoe --token YOUR_TOKEN --commits 100 --scan-all --output johndoe_emails.json
```

This will:
- Use authenticated requests (higher rate limit)
- Check 100 commits per repository
- Scan all commits (not just until first email found)
- Save results to `johndoe_emails.json`

## Limitations

- Only scans **public repositories**
- Email addresses may be masked by GitHub (e.g., `user@users.noreply.github.com`)
- Some users configure Git to use masked emails, limiting discoverable addresses
- Rate limits may slow down scans for users with many repositories

## Use Cases

- Security research and OSINT
- Contacting repository maintainers
- Identifying contributor email patterns
- Academic research on open source contributions

## Privacy & Ethics

This tool only accesses **public information** available through GitHub's API. However:

- Always respect privacy and use responsibly
- Follow GitHub's Terms of Service
- Don't use for spam or harassment
- Consider that not all developers want their emails public

## License

MIT License - Feel free to use and modify as needed.

## Troubleshooting

### "No repositories found"
- Check that the username is correct
- Verify the user has public repositories

### "Rate limit exceeded"
- Wait for the rate limit to reset (shown in error message)
- Use a GitHub token for higher limits

### "Error fetching repositories"
- Check your internet connection
- Verify GitHub API is accessible
- Check if your token is valid (if using one)

## Contributing

Contributions welcome! Feel free to submit issues or pull requests.

## Author

Created as a GitHub commit email extraction tool.
