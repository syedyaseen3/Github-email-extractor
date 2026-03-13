import { GitHubEmailExtractor } from './github-email-extractor.js';
import dotenv from 'dotenv';
import fs from 'fs/promises';

dotenv.config();


async function exampleBasicUsage() {
  console.log('=== Basic Usage Example ===\n');
  
  // Create extractor (optionally with token)
  const token = process.env.GITHUB_TOKEN;
  const extractor = new GitHubEmailExtractor(token);
  
  // Extract emails for a user
  const username = 'bifinbabu'; // Example GitHub user
  const emails = await extractor.extractEmails(username);
  
  // Display results
  console.log(`Found ${emails.length} unique email(s) for ${username}:\n`);
  for (const emailData of emails) {
    console.log(`  ${emailData.email} - ${emailData.author}`);
    console.log(`    From: ${emailData.repo} (${emailData.commit_sha.slice(0, 7)})`);
    console.log();
  }
}


async function exampleAdvancedUsage() {
  console.log('=== Advanced Usage Example ===\n');
  
  const extractor = new GitHubEmailExtractor(process.env.GITHUB_TOKEN);
  
  // Custom configuration
  const emails = await extractor.extractEmails('bifinbabu', {
    skipForks: true,          // Skip forked repos
    commitsPerRepo: 50,       // Check more commits
    usePatchFallback: true,   // Use .patch if needed
    stopOnFirstEmail: false   // Scan all commits
  });
  
  // Save to JSON
  const outputFile = 'emails_output.json';
  await fs.appendFile(outputFile, JSON.stringify(emails, null, 2));
  
  console.log(`Saved ${emails.length} email(s) to ${outputFile}`);
}


async function exampleFilterResults() {
  console.log('=== Filtering Results Example ===\n');
  
  const extractor = new GitHubEmailExtractor(process.env.GITHUB_TOKEN);
  const emails = await extractor.extractEmails('SayMyName03');
  
  // Separate standard emails from noreply
  const standardEmails = emails.filter(e => e.email_type === 'standard');
  const noreplyEmails = emails.filter(e => e.email_type === 'noreply');
  
  console.log(`Standard emails: ${standardEmails.length}`);
  for (const emailData of standardEmails) {
    console.log(`  - ${emailData.email}`);
  }
  
  console.log(`\nNoreply emails: ${noreplyEmails.length}`);
  for (const emailData of noreplyEmails) {
    console.log(`  - ${emailData.email}`);
  }
}


// Main execution
(async () => {
  
  // await exampleBasicUsage();
   await exampleAdvancedUsage();
  // await exampleFilterResults();

})().catch(error => {
  console.error('Error:', error.message);
  process.exit(1);
});
