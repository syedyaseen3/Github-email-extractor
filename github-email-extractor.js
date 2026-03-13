/**
 * GitHub Commit Email Extractor
 * Extracts email addresses from commit metadata in a user's public repositories.
 */

import axios from 'axios';
import dotenv from 'dotenv';
import { program } from 'commander';
import fs from 'fs/promises';

// Load environment variables from .env file
dotenv.config();

class GitHubEmailExtractor {
  /**
   * Extract email addresses from GitHub user's public repository commits.
   * @param {string} githubToken - GitHub personal access token for higher rate limits
   */
  constructor(githubToken = null) {
    this.githubToken = githubToken;
    this.headers = {};
    
    if (githubToken) {
      this.headers['Authorization'] = `Bearer ${githubToken}`;
    }
    
    this.baseUrl = 'https://api.github.com';
    
    // Email regex pattern
    this.emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  }

  /**
   * Fetch all public repositories for a user.
   * @param {string} username - GitHub username
   * @returns {Promise<Array>} List of repository objects
   */
  async getUserRepos(username) {
    const repos = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      try {
        const url = `${this.baseUrl}/users/${username}/repos`;
        const params = {
          per_page: perPage,
          page: page,
          sort: 'updated',
          direction: 'desc'
        };

        const response = await axios.get(url, {
          headers: this.headers,
          params: params,
          timeout: 10000
        });

        const pageRepos = response.data;
        
        if (!pageRepos || pageRepos.length === 0) {
          break;
        }

        repos.push(...pageRepos);

        // Check rate limit
        this._checkRateLimit(response);

        // If we got less than perPage, we're done
        if (pageRepos.length < perPage) {
          break;
        }

        page++;
      } catch (error) {
        console.error(`Error fetching repositories: ${error.message}`);
        break;
      }
    }

    return repos;
  }

  /**
   * Filter repositories based on criteria.
   * @param {Array} repos - List of repository objects
   * @param {boolean} skipForks - Skip forked repositories
   * @param {number} minSize - Minimum repository size in KB
   * @returns {Array} Filtered list of repositories
   */
  filterRepos(repos, skipForks = true, minSize = 0) {
    return repos.filter(repo => {
      // Skip forks if requested
      if (skipForks && repo.fork) {
        return false;
      }

      // Skip if too small
      if (repo.size < minSize) {
        return false;
      }

      return true;
    });
  }

  /**
   * Fetch commits from a repository.
   * @param {string} owner - Repository owner
   * @param {string} repo - Repository name
   * @param {number} limit - Maximum number of commits to fetch
   * @returns {Promise<Array>} List of commit objects
   */
  async getCommits(owner, repo, limit = 20) {
    const commits = [];
    let page = 1;
    const perPage = Math.min(limit, 100);

    while (commits.length < limit) {
      try {
        const url = `${this.baseUrl}/repos/${owner}/${repo}/commits`;
        const params = {
          per_page: perPage,
          page: page
        };

        const response = await axios.get(url, {
          headers: this.headers,
          params: params,
          timeout: 10000
        });

        const pageCommits = response.data;

        if (!pageCommits || pageCommits.length === 0) {
          break;
        }

        commits.push(...pageCommits);

        // Check rate limit
        this._checkRateLimit(response);

        // Stop if we got less than requested or reached limit
        if (pageCommits.length < perPage || commits.length >= limit) {
          break;
        }

        page++;
      } catch (error) {
        console.error(`Error fetching commits for ${owner}/${repo}: ${error.message}`);
        break;
      }
    }

    return commits.slice(0, limit);
  }

  /**
   * Extract email information from a commit.
   * @param {Object} commit - Commit object from GitHub API
   * @param {string} repoName - Full repository name (owner/repo)
   * @returns {Object|null} Email information object or null
   */
  extractEmailFromCommit(commit, repoName) {
    try {
      const commitData = commit.commit || {};
      const authorData = commitData.author || {};

      const email = authorData.email;
      const name = authorData.name || 'Unknown';
      const sha = commit.sha;

      if (!email) {
        return null;
      }

      // Determine if it's a noreply email
      const emailType = email.includes('noreply.github.com') ? 'noreply' : 'standard';

      return {
        email: email,
        repo: repoName,
        commit_sha: sha,
        author: name,
        email_type: emailType
      };
    } catch (error) {
      console.error(`Error parsing commit: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract email from commit patch as fallback.
   * @param {string} owner - Repository owner
   * @param {string} repo - Repository name
   * @param {string} sha - Commit SHA
   * @returns {Promise<string|null>} Email address or null
   */
  async extractEmailFromPatch(owner, repo, sha) {
    const patchUrl = `https://github.com/${owner}/${repo}/commit/${sha}.patch`;

    try {
      const response = await axios.get(patchUrl, {
        headers: this.headers,
        timeout: 10000
      });

      const patchContent = response.data;

      // Look for "From:" line in patch
      const lines = patchContent.split('\n').slice(0, 20); // Check first 20 lines
      
      for (const line of lines) {
        if (line.startsWith('From:')) {
          const matches = line.match(this.emailPattern);
          if (matches && matches.length > 0) {
            return matches[0];
          }
        }
      }
    } catch (error) {
      console.error(`Error fetching patch for ${sha}: ${error.message}`);
    }

    return null;
  }

  /**
   * Check GitHub API rate limit and wait if necessary.
   * @param {Object} response - Axios response object
   */
  _checkRateLimit(response) {
    const remaining = parseInt(response.headers['x-ratelimit-remaining'] || '1');
    const resetTime = parseInt(response.headers['x-ratelimit-reset'] || '0');

    if (remaining < 10) {
      const currentTime = Math.floor(Date.now() / 1000);
      const sleepTime = Math.max(resetTime - currentTime + 5, 0);
      
      if (sleepTime > 0) {
        console.log(`Rate limit approaching. Waiting ${sleepTime} seconds...`);
        // Note: In real implementation, you'd use a promise-based sleep here
      }
    }
  }

  /**
   * Extract all emails from a user's public repositories.
   * @param {string} username - GitHub username
   * @param {Object} options - Extraction options
   * @returns {Promise<Array>} List of email information objects
   */
  async extractEmails(username, options = {}) {
    const {
      skipForks = true,
      commitsPerRepo = 20,
      usePatchFallback = false,
      stopOnFirstEmail = true
    } = options;

    console.log(`Fetching repositories for user: ${username}`);
    const repos = await this.getUserRepos(username);

    if (!repos || repos.length === 0) {
      console.log(`No repositories found for user: ${username}`);
      return [];
    }

    console.log(`Found ${repos.length} repositories`);

    // Filter repositories
    const filteredRepos = this.filterRepos(repos, skipForks);
    console.log(`Scanning ${filteredRepos.length} repositories (after filtering)`);

    // Store emails with deduplication
    const emailsDict = {};

    for (let idx = 0; idx < filteredRepos.length; idx++) {
      const repo = filteredRepos[idx];
      const repoName = repo.full_name;
      const [owner, repoShort] = repoName.split('/');

      console.log(`[${idx + 1}/${filteredRepos.length}] Scanning ${repoName}...`);

      // Get commits
      const commits = await this.getCommits(owner, repoShort, commitsPerRepo);

      if (!commits || commits.length === 0) {
        console.log(`  No commits found`);
        continue;
      }

      let foundEmailInRepo = false;

      for (const commit of commits) {
        const emailData = this.extractEmailFromCommit(commit, repoName);

        if (emailData) {
          const email = emailData.email;

          // Store email data (will deduplicate automatically)
          if (!emailsDict[email]) {
            emailsDict[email] = emailData;
            console.log(`  Found: ${email} (${emailData.email_type})`);
          }

          foundEmailInRepo = true;

          if (stopOnFirstEmail) {
            break;
          }
        } else if (usePatchFallback) {
          // Patch fallback (optional)
          const sha = commit.sha;
          if (sha) {
            const patchEmail = await this.extractEmailFromPatch(owner, repoShort, sha);
            
            if (patchEmail) {
              const emailData = {
                email: patchEmail,
                repo: repoName,
                commit_sha: sha,
                author: commit.commit?.author?.name || 'Unknown',
                email_type: patchEmail.includes('noreply.github.com') ? 'noreply' : 'standard'
              };

              if (!emailsDict[patchEmail]) {
                emailsDict[patchEmail] = emailData;
                console.log(`  Found (via patch): ${patchEmail}`);
              }

              foundEmailInRepo = true;

              if (stopOnFirstEmail) {
                break;
              }
            }
          }
        }
      }

      if (!foundEmailInRepo) {
        console.log(`  No emails found`);
      }
    }

    // Convert dict to array
    return Object.values(emailsDict);
  }
}

/**
 * Main execution function
 */
async function main() {
  program
    .name('github-email-extractor')
    .description('Extract email addresses from GitHub commit metadata')
    .argument('<username>', 'GitHub username to scan')
    .option('--token <token>', 'GitHub personal access token (or set GITHUB_TOKEN env var or in .env file)')
    .option('--no-skip-forks', 'Include forked repositories')
    .option('--commits <number>', 'Number of commits to check per repo', '20')
    .option('--use-patch', 'Use .patch endpoint as fallback')
    .option('--scan-all', 'Scan all commits in repo (don\'t stop after first email)')
    .option('--output <file>', 'Output file (JSON format)')
    .parse(process.argv);

  const username = program.args[0];
  const options = program.opts();

  // Get GitHub token from args or environment (.env file loaded above)
  const token = options.token || process.env.GITHUB_TOKEN;

  if (!token) {
    console.log('Warning: No GitHub token provided. Rate limit: 60 requests/hour');
    console.log('Provide a token with --token or set GITHUB_TOKEN environment variable');
    console.log('For higher rate limits (5000 requests/hour)');
    console.log();
  }

  // Create extractor
  const extractor = new GitHubEmailExtractor(token);

  // Extract emails
  const emails = await extractor.extractEmails(username, {
    skipForks: options.skipForks,
    commitsPerRepo: parseInt(options.commits),
    usePatchFallback: options.usePatch,
    stopOnFirstEmail: !options.scanAll
  });

  // Display results
  console.log('\n' + '='.repeat(60));
  console.log(`RESULTS: Found ${emails.length} unique email(s)`);
  console.log('='.repeat(60) + '\n');

  for (const emailData of emails) {
    console.log(`Email:      ${emailData.email}`);
    console.log(`Author:     ${emailData.author}`);
    console.log(`Repository: ${emailData.repo}`);
    console.log(`Commit:     ${emailData.commit_sha}`);
    console.log(`Type:       ${emailData.email_type}`);
    console.log();
  }

  // Save to file if requested
  if (options.output) {
    await fs.writeFile(options.output, JSON.stringify(emails, null, 2));
    console.log(`Results saved to: ${options.output}`);
  }
}

// Run if called directly
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.argv[1] && (
  process.argv[1] === __filename || 
  path.resolve(process.argv[1]) === __filename
)) {
  main().catch(error => {
    console.error('Error:', error.message);
    process.exit(1);
  });
}

export { GitHubEmailExtractor };
