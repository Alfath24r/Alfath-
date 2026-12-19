import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isValidHexColor, validateSerializedState } from './src/stage/stageMath';

// Verifies the Eight Pillars static invariants & Dirty Dozen sanitization guarantees
// that mirror firestore.rules (without requiring a Java Firestore emulator inside container).
describe('Firestore security rules & payload invariants', () => {
  const rulesText = readFileSync('firestore.rules', 'utf8');

  it('enforces default-deny global safety net and rules_version 2', () => {
    assert.match(rulesText, /rules_version\s*=\s*'2';/);
    assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  it('blocks list scraping and client self-promotion in /admins', () => {
    assert.match(rulesText, /match \/stages\/\{stageId\}[\s\S]*?allow list: if false;/);
    assert.match(rulesText, /match \/admins\/\{adminId\}[\s\S]*?allow create, update, delete: if false;/);
  });

  it('requires verified email before trusting bootstrapped admin email', () => {
    assert.match(rulesText, /function isVerified\(\)[\s\S]*?request\.auth\.token\.email_verified == true/);
    assert.match(rulesText, /function isAdmin\(\)[\s\S]*?isVerified\(\)/);
    assert.match(rulesText, /rizqyzizadialfat@gmail\.com/);
  });

  it('wraps create/update with validation blueprint, immutable ownerId, and request.time', () => {
    assert.match(rulesText, /isValidStageState\(incoming\(\)\)/);
    assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
    assert.match(rulesText, /data\.updatedAt == request\.time/);
    assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
  });

  it('bounds overrides map, customObjects array, and hex color strings', () => {
    assert.match(rulesText, /data\.overrides\.size\(\) <= 40/);
    assert.match(rulesText, /data\.customObjects\.size\(\) <= 30/);
    assert.equal(isValidHexColor('#8f311b'), true);
    assert.equal(isValidHexColor('javascript:alert(1)'), false);
  });

  it('sanitizes malformed client stage payloads before persisting', () => {
    const clean = validateSerializedState({
      d0Layout: 'invalid_layout',
      paintingId: 'hacked',
      wallColors: { wallTop: 'red', wallBot: '#5c6f5e', wood: '#58331d', canopy: '#9a3412' },
      overrides: {},
      customObjects: [],
    });
    assert.ok(clean);
    assert.equal(clean.d0Layout, 'serong');
    assert.equal(clean.paintingId, 'pesisir');
    assert.equal(clean.wallColors.wallTop, '#dfd2b8');
  });
});
