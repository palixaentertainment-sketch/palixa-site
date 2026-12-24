import test from 'node:test';
import assert from 'node:assert/strict';
import { checkGrammarText } from '../../lib/grammarAssistant.js';

test('finds common spelling mistakes without changing the source', () => {
  const text = 'I definately recieved teh letter.';
  const issues = checkGrammarText(text);
  assert.deepEqual(issues.filter((item) => item.category === 'Spelling').map((item) => item.suggestion), [
    'definitely', 'received', 'the'
  ]);
  assert.equal(text, 'I definately recieved teh letter.');
});

test('finds repeated words and lowercase first-person pronoun', () => {
  const issues = checkGrammarText('i saw the the lights');
  assert.ok(issues.some((item) => item.rule === 'capital-i' && item.suggestion === 'I'));
  assert.ok(issues.some((item) => item.rule === 'repeated-word' && item.suggestion === 'the'));
});

test('finds a small set of common agreement errors', () => {
  const issues = checkGrammarText('She are ready. They is here. I is tired.');
  assert.ok(issues.some((item) => item.original === 'are' && item.suggestion === 'is'));
  assert.ok(issues.some((item) => item.original === 'is' && item.suggestion === 'are'));
  assert.ok(issues.some((item) => item.original === 'is' && item.suggestion === 'am'));
});

test('finds punctuation and spacing issues', () => {
  const issues = checkGrammarText('Hello ,world.This  is fine');
  assert.ok(issues.some((item) => item.rule === 'space-before-punctuation'));
  assert.ok(issues.some((item) => item.rule === 'missing-space-after-punctuation'));
  assert.ok(issues.some((item) => item.rule === 'extra-spaces'));
});

test('returns no suggestions for ordinary text', () => {
  assert.deepEqual(checkGrammarText('The rain fell softly over the quiet town.'), []);
});
