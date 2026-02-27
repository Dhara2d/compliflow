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
    body: JSON.stringify({ title: 'Test Issue for Audit', description: 'Testing logs', workflowState: stateId })
  });
  const newIssue = await issueRes.json();
  const issueId = newIssue._id;
  console.log("Issue Created:", issueId);

  console.log("Updating Issue...");
  const updateRes = await fetch(`http://localhost:4000/issues/${issueId}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ title: 'Updated Test Issue' })
  });
  console.log("Issue Updated");

  console.log("Fetching Audit Logs...");
  const logsRes = await fetch(`http://localhost:4000/audit/issue/${issueId}`, { headers });
  const logs = await logsRes.json();
  console.log("Logs:", JSON.stringify(logs, null, 2));
}

test().catch(console.error);
