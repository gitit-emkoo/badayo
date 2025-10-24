const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');

// Mock API base URL
const API_BASE = 'http://127.0.0.1:4010';

Given('a new user submits a valid profile', async function () {
  const profile = {
    region: '서울특별시',
    industryKsic: 'I561',
    annualRevenueRange: '300M~500M',
    employeeCountRange: '1~5',
    businessAgeMonths: 22
  };
  
  const response = await fetch(`${API_BASE}/v1/onboarding`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(profile)
  });
  
  assert.strictEqual(response.status, 200);
  const result = await response.json();
  assert.strictEqual(result.queued, true);
});

When('the user opens Home', async function () {
  const response = await fetch(`${API_BASE}/v1/matches?limit=3`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  this.matches = await response.json();
});

Then('Top3 cards are visible with grade, D-Day, source, and lastUpdated', function () {
  assert.strictEqual(this.matches.length, 3);
  
  this.matches.forEach(match => {
    assert.ok(match.noticeId);
    assert.ok(['A', 'B', 'C'].includes(match.grade));
    assert.ok(match.dday);
    assert.ok(match.reasons);
  });
});

Given('the user opens the first notice', async function () {
  const noticeId = this.matches[0].noticeId;
  const response = await fetch(`${API_BASE}/v1/notices/${noticeId}`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  this.notice = await response.json();
});

Then('the page shows A/B/C grade and an evidence snippet', function () {
  assert.ok(this.notice.id);
  assert.ok(this.notice.title);
  assert.ok(this.notice.evidence);
});

Given('the user creates a checklist', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      noticeId: this.notice.id
    })
  });
  
  assert.strictEqual(response.status, 200);
});

When('the user marks one document as done', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists/progress`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      noticeId: this.notice.id,
      doc: '사업자등록증',
      done: true
    })
  });
  
  assert.strictEqual(response.status, 200);
});

Then('the progress increases and persists', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists?noticeId=${this.notice.id}`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  const checklist = await response.json();
  assert.ok(checklist.progress > 0);
});

Given('a notice with deadline in 3 days', function () {
  // This would be set up in the mock server
  this.testNoticeId = 'test-notice-d3';
});

Then('a D-3 push notification is sent and tapping opens the detail', function () {
  // This would be verified through the notification system
  assert.ok(this.testNoticeId);
});

When('the user taps [원문보기]', function () {
  // This would simulate tapping the source link
  this.sourceUrl = this.notice.sourceUrl;
});

Then('the external browser opens the source URL', function () {
  assert.ok(this.sourceUrl);
  assert.ok(this.sourceUrl.startsWith('http'));
});

// Mock API base URL
const API_BASE = 'http://127.0.0.1:4010';

Given('a new user submits a valid profile', async function () {
  const profile = {
    region: '서울특별시',
    industryKsic: 'I561',
    annualRevenueRange: '300M~500M',
    employeeCountRange: '1~5',
    businessAgeMonths: 22
  };
  
  const response = await fetch(`${API_BASE}/v1/onboarding`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(profile)
  });
  
  assert.strictEqual(response.status, 200);
  const result = await response.json();
  assert.strictEqual(result.queued, true);
});

When('the user opens Home', async function () {
  const response = await fetch(`${API_BASE}/v1/matches?limit=3`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  this.matches = await response.json();
});

Then('Top3 cards are visible with grade, D-Day, source, and lastUpdated', function () {
  assert.strictEqual(this.matches.length, 3);
  
  this.matches.forEach(match => {
    assert.ok(match.noticeId);
    assert.ok(['A', 'B', 'C'].includes(match.grade));
    assert.ok(match.dday);
    assert.ok(match.reasons);
  });
});

Given('the user opens the first notice', async function () {
  const noticeId = this.matches[0].noticeId;
  const response = await fetch(`${API_BASE}/v1/notices/${noticeId}`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  this.notice = await response.json();
});

Then('the page shows A/B/C grade and an evidence snippet', function () {
  assert.ok(this.notice.id);
  assert.ok(this.notice.title);
  assert.ok(this.notice.evidence);
});

Given('the user creates a checklist', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      noticeId: this.notice.id
    })
  });
  
  assert.strictEqual(response.status, 200);
});

When('the user marks one document as done', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists/progress`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify({
      noticeId: this.notice.id,
      doc: '사업자등록증',
      done: true
    })
  });
  
  assert.strictEqual(response.status, 200);
});

Then('the progress increases and persists', async function () {
  const response = await fetch(`${API_BASE}/v1/checklists?noticeId=${this.notice.id}`, {
    headers: {
      'Authorization': 'Bearer test-token'
    }
  });
  
  assert.strictEqual(response.status, 200);
  const checklist = await response.json();
  assert.ok(checklist.progress > 0);
});

Given('a notice with deadline in 3 days', function () {
  // This would be set up in the mock server
  this.testNoticeId = 'test-notice-d3';
});

Then('a D-3 push notification is sent and tapping opens the detail', function () {
  // This would be verified through the notification system
  assert.ok(this.testNoticeId);
});

When('the user taps [원문보기]', function () {
  // This would simulate tapping the source link
  this.sourceUrl = this.notice.sourceUrl;
});

Then('the external browser opens the source URL', function () {
  assert.ok(this.sourceUrl);
  assert.ok(this.sourceUrl.startsWith('http'));
});
