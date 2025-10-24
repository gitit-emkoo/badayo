const { setWorldConstructor, Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const jp = require('jsonpath');

class World {
  constructor() {
    this.base = process.env.API_BASE_URL || 'http://localhost:4010';
    this.res = null;
    this.body = null;
  }
}

setWorldConstructor(World);

Given('API base URL is {string}', function (base) {
  this.base = base.replace('$API_BASE_URL', process.env.API_BASE_URL || 'http://localhost:4010');
});

When('I GET {string}', async function (path) {
  const url = `${this.base}${path}`;
  this.res = await fetch(url, {
    headers: { Authorization: 'Bearer mock' }
  });
  try {
    this.body = await this.res.json();
  } catch {
    this.body = null;
  }
});

When('I POST {string} with JSON:', async function (path, doc) {
  const url = `${this.base}${path}`;
  this.res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer mock'
    },
    body: doc
  });
  try {
    this.body = await this.res.json();
  } catch {
    this.body = null;
  }
});

Then('the response status should be {int}', function (code) {
  assert.strictEqual(this.res.status, code);
});

Then('the response JSON path {string} should equal {int}', function (expr, expected) {
  const val = jp.value(this.body, expr);
  assert.strictEqual(val, expected);
});

Then('the response JSON path {string} should equal {string}', function (expr, expected) {
  const val = jp.value(this.body, expr);
  assert.strictEqual(String(val), expected);
});

Then('the response JSON path {string} should exist', function (expr) {
  const val = jp.value(this.body, expr);
  assert.ok(val !== undefined && val !== null);
});
