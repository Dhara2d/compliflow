const http = require('http');

async function test() {
  const loginRes = await fetch('http://localhost:4000/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@acmecorp.com', password: 'password123' })
  });
  const { access_token } = await loginRes.json();
  const headers = { 'Authorization': `Bearer ${access_token}`, 'Content-Type': 'application/json' };

  console.log("Creating State...");
  const stateRes = await fetch('http://localhost:4000/workflows/states', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: "Draft", isInitial: true, isFinal: false })
  }).then(r => r.json());
  const stateId = stateRes._id;

  console.log("Creating Issue...");
  const issueRes = await fetch('http://localhost:4000/issues', {
    method: 'POST',
    headers,
    body: JSON.stringify({ title: 'System Crashing on Login', description: 'When the user clicks the login button with a valid password, the entire backend server returns a 500 error and crashes, taking down the entire POD. The database connection string might be malformed in production.', workflowState: stateId })
  });
  const newIssue = await issueRes.json();
  const issueId = newIssue._id;
  console.log("Issue Created:", issueId);

  console.log("Asking AI to summarize root cause...");
  const aiRes = await fetch(`http://localhost:4000/ai/issue/${issueId}/summarize`, {
    method: 'POST',
    headers
  });
  const updatedIssue = await aiRes.json();
  console.log("AI Summaries Array:", JSON.stringify(updatedIssue.rootCauseSummaries, null, 2));
}

test().catch(console.error);
