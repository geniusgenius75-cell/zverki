import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONFIG,
  EXAMPLE_SEED_CODE,
  buildPetUrl,
  createNextRecord,
  formatShortCode,
  generateUniquePetCode,
  generateUuidV4,
  isValidUuidV4,
  validateConfig,
} from './linkGenerator';

test('generateUuidV4 returns valid lowercase RFC 4122 UUID v4 values', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const id = generateUuidV4();
    assert.equal(isValidUuidV4(id), true, `Expected valid UUID v4, got ${id}`);
    assert.equal(id, id.toLowerCase());
    assert.equal(seen.has(id), false, 'UUID collision detected');
    seen.add(id);
  }
});

test('generateUniquePetCode skips duplicates and returns first unseen code', () => {
  const existing = new Set(['11111111-1111-4111-8111-111111111111']);
  const sequence = [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
  ];
  let idx = 0;
  const result = generateUniquePetCode(existing, () => sequence[idx++]);
  assert.equal(result, '22222222-2222-4222-8222-222222222222');
});

test('generateUniquePetCode throws if generator always returns duplicate', () => {
  const existing = new Set(['11111111-1111-4111-8111-111111111111']);
  assert.throws(() =>
    generateUniquePetCode(existing, () => '11111111-1111-4111-8111-111111111111', 5)
  );
});

test('buildPetUrl matches exact Yandex Market pets parameter format', () => {
  const url = buildPetUrl(EXAMPLE_SEED_CODE, DEFAULT_CONFIG);
  assert.equal(
    url,
    'https://market.yandex.ru/pets?pet_code=4cb723d2-fba8-4815-95f4-686297202d11&utm_campaign=sharing_mechanics&utm_content=wheel_pets&utm_medium=sharing'
  );
});

test('createNextRecord increments iteration and avoids example seed code', () => {
  const first = createNextRecord([], DEFAULT_CONFIG, 'opened', new Date('2026-12-22T12:00:00.000Z'));
  const second = createNextRecord([first], DEFAULT_CONFIG, 'generated', new Date('2026-12-22T12:00:08.000Z'));

  assert.equal(first.iteration, 1);
  assert.equal(second.iteration, 2);
  assert.notEqual(first.petCode, EXAMPLE_SEED_CODE);
  assert.notEqual(first.petCode, second.petCode);
  assert.equal(first.status, 'opened');
  assert.equal(second.status, 'generated');
  assert.ok(second.url.startsWith('https://market.yandex.ru/pets?pet_code='));
});

test('validateConfig catches invalid intervals, URLs, and package names', () => {
  assert.equal(validateConfig(DEFAULT_CONFIG).valid, true);

  const bad = validateConfig({
    ...DEFAULT_CONFIG,
    baseUrl: 'javascript:alert(1)',
    intervalSeconds: 1,
    maxIterations: -5,
    targetPackage: 'bad package',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.baseUrl);
  assert.ok(bad.errors.intervalSeconds);
  assert.ok(bad.errors.maxIterations);
  assert.ok(bad.errors.targetPackage);
});

test('formatShortCode shortens long UUID values cleanly', () => {
  assert.equal(formatShortCode(EXAMPLE_SEED_CODE), '4cb723d2…2d11');
  assert.equal(formatShortCode('short-id'), 'short-id');
});
