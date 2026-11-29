import assert from 'node:assert/strict';

const host = process.env.FIRESTORE_EMULATOR_HOST;
const project = process.env.GCLOUD_PROJECT ?? 'demo-deepwork';
assert.match(host ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
assert.match(project, /^demo-/);

function token(uid, provider) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: 'https://securetoken.google.com/' + project, aud: project,
    sub: uid, user_id: uid, iat: now, exp: now + 3600, auth_time: now,
    firebase: { identities: {}, sign_in_provider: provider },
  };
  return [JSON.stringify({ alg: 'none', typ: 'JWT' }), JSON.stringify(payload), '']
    .map((part) => Buffer.from(part).toString('base64url')).join('.');
}

const owner = token('workspace-owner', 'anonymous');
const other = token('other-user', 'google.com');
const documents = 'http://' + host + '/v1/projects/' + project + '/databases/(default)/documents/';
const path = 'workspaces/workspace-owner/records/task_example';
async function request(method, key, auth, fields) {
  const response = await fetch(documents + key, {
    method,
    headers: {
      ...(auth && { Authorization: 'Bearer ' + auth }),
      ...(fields && { 'Content-Type': 'application/json' }),
    },
    ...(fields && { body: JSON.stringify({ fields }) }),
  });
  return response.status;
}

const record = { value: { stringValue: '{"id":"example","title":"Sample task"}' } };
assert.equal(await request('PATCH', path, owner, record), 200, 'anonymous owner can write');
assert.equal(await request('GET', path, owner), 200, 'owner can read');
assert.equal(await request('GET', path), 403, 'unauthenticated request denied');
assert.equal(await request('GET', path, other), 403, 'cross-account read denied');
assert.equal(await request('PATCH', path, other, record), 403, 'cross-account write denied');
assert.equal(await request('PATCH', path, owner, { ...record, extra: { stringValue: 'no' } }), 403);
assert.equal(await request('PATCH', 'workspaces/workspace-owner/records/unknown', owner, record), 403);
assert.equal(await request('PATCH', path, owner, { value: { stringValue: 'null' } }), 200);
assert.equal(await request('PATCH', path, owner, record), 403, 'tombstones cannot be revived');
console.log('Firestore ownership, record shape, and deletion checks passed.');
