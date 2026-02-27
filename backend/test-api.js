const http = require('http');

async function test() {
  const loginRes = await fetch('http://localhost:4000/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@acmecorp.com', password: 'password123' })
  });
  const { access_token } = await loginRes.json();
  const headers = { 'Authorization': `Bearer ${access_token}` };

  const issues = await fetch('http://localhost:4000/issues', { headers }).then(r => r.json());
  console.log(JSON.stringify(issues[0].workflowState, null, 2));
}

test().catch(console.error);
