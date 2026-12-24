const COMMON_MISSPELLINGS = {
  teh: 'the',
  adn: 'and',
  recieve: 'receive',
  recieved: 'received',
  beleive: 'believe',
  seperate: 'separate',
  definately: 'definitely',
  occassion: 'occasion',
  occured: 'occurred',
  untill: 'until',
  tommorow: 'tomorrow',
  begining: 'beginning',
  wierd: 'weird',
  freind: 'friend',
  goverment: 'government',
  enviroment: 'environment',
  acheive: 'achieve',
  adress: 'address',
  becuase: 'because',
  thier: 'their',
  alot: 'a lot',
  doesnt: "doesn't",
  dont: "don't",
  cant: "can't",
  wont: "won't",
  didnt: "didn't",
  isnt: "isn't",
  wasnt: "wasn't",
  couldnt: "couldn't",
  wouldnt: "wouldn't",
  shouldnt: "shouldn't"
};

// These common expressions are examples, not a complete list of Nigerian
// languages. Protect them from English-only grammar rules. Unknown local
// words are not treated as misspellings: this checker has no dictionary rule.
const NIGERIAN_EXPRESSION_PATTERNS = [
  /\b(?:how far|no wahala|wetin|wetin dey|na so|na wa|abeg|abi|sha|sef|wahala|oya|sabi|jare|ehen|las las|kpatakpata|dey|don|una|dem|wey|comot|chop|japa|gist|sapa)\b/giu,
  /\b(?:i|you|he|she|e|we|they|dem|una)\s+(?:dey|don|fit|go| sabi)\b/giu,
  /\b(?:make\s+(?:i|we|una)|no\s+be|e\s+don|dem\s+don|una\s+don)\b/giu,
  /\b(?:bawo|ẹ\s*káàbọ̀|ẹ\s*se|kedu|daalu|nnoo|ndewo|anyị|ụtụtụ|sannu|yaya|nagode|lafiya|ina\s*kwana|barka\s*da\s*zuwa)\b/giu
];

function protectedNigerianRanges(text) {
  const ranges = [];
  for (const pattern of NIGERIAN_EXPRESSION_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(text))) {
      ranges.push([match.index, match.index + match[0].length]);
      if (!match[0].length) pattern.lastIndex += 1;
    }
  }
  return ranges;
}

function overlapsProtectedRange(start, end, ranges) {
  return ranges.some(([protectedStart, protectedEnd]) =>
    start < protectedEnd && end > protectedStart
  );
}

function preserveCase(original, replacement) {
  if (original === original.toUpperCase()) return replacement.toUpperCase();
  if (original[0] === original[0]?.toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

export function checkGrammarText(text) {
  if (typeof text !== 'string' || !text) return [];
  const issues = [];
  const protectedRanges = protectedNigerianRanges(text);
  const add = (rule, category, original, start, end, suggestion, explanation) => {
    if (!original || start < 0 || end <= start) return;
    // Preserve local expressions from language-specific suggestions. Spacing
    // and punctuation checks remain available because they are mechanical.
    if (category !== 'Punctuation' && category !== 'Spacing' &&
        overlapsProtectedRange(start, end, protectedRanges)) return;
    issues.push({ rule, category, original, start, end, suggestion, explanation });
  };

  for (const [misspelling, correction] of Object.entries(COMMON_MISSPELLINGS)) {
    const expression = new RegExp('\\b' + misspelling + '\\b', 'gi');
    let match;
    while ((match = expression.exec(text))) {
      add('spelling-' + misspelling, 'Spelling', match[0], match.index,
        match.index + match[0].length, preserveCase(match[0], correction),
        'This is a commonly misspelled word.');
    }
  }

  const repeated = /\b([\p{L}']+)\s+\1\b/giu;
  let match;
  while ((match = repeated.exec(text))) {
    add('repeated-word', 'Repetition', match[0], match.index,
      match.index + match[0].length, match[1],
      'The same word appears twice in a row.');
  }

  const lowerI = /\bi\b/g;
  while ((match = lowerI.exec(text))) {
    add('capital-i', 'Capitalisation', match[0], match.index,
      match.index + 1, 'I', 'The pronoun “I” is capitalised in standard English.');
  }

  const subjectVerb = [
    { pattern: /\b(I)\s+is\b/gi, replacement: 'am', explain: '“I” takes “am” in standard English.' },
    { pattern: /\b(he|she|it)\s+are\b/gi, replacement: 'is', explain: 'This subject normally takes “is”.' },
    { pattern: /\b(they|we|you)\s+is\b/gi, replacement: 'are', explain: 'This subject normally takes “are”.' },
    { pattern: /\b(you|we|they)\s+was\b/gi, replacement: 'were', explain: 'This subject normally takes “were”.' },
    { pattern: /\b(he|she|it)\s+have\b/gi, replacement: 'has', explain: 'This subject normally takes “has”.' },
    { pattern: /\b(he|she|it)\s+do\b/gi, replacement: 'does', explain: 'This subject normally takes “does”.' }
  ];
  for (const rule of subjectVerb) {
    while ((match = rule.pattern.exec(text))) {
      const subject = match[1];
      const verb = match[0].slice(subject.length).trim();
      const start = match.index + match[0].lastIndexOf(verb);
      add('agreement-' + rule.replacement, 'Grammar', verb, start,
        start + verb.length, rule.replacement, rule.explain);
    }
  }

  const ofConstructions = /\b(could|would|should|might|must)\s+of\b/gi;
  while ((match = ofConstructions.exec(text))) {
    const original = match[0].slice(match[1].length + 1);
    const start = match.index + match[1].length + 1;
    add('of-have', 'Grammar', original, start, start + original.length,
      'have', 'In this expression, “have” is the correct form.');
  }

  const spaceBeforePunctuation = /[ \t]+([,.;:!?])/g;
  while ((match = spaceBeforePunctuation.exec(text))) {
    add('space-before-punctuation', 'Punctuation', match[0], match.index,
      match.index + match[0].length, match[1],
      'Remove the space before this punctuation mark.');
  }

  const missingSpace = /([.!?])([A-Za-z])/g;
  while ((match = missingSpace.exec(text))) {
    add('missing-space-after-punctuation', 'Punctuation', match[0], match.index,
      match.index + match[0].length, match[1] + ' ' + match[2],
      'Add a space after the punctuation mark.');
  }

  const doubleSpaces = / {2,}/g;
  while ((match = doubleSpaces.exec(text))) {
    add('extra-spaces', 'Spacing', match[0], match.index,
      match.index + match[0].length, ' ',
      'There is more than one space here.');
  }

  return issues.sort((a, b) => a.start - b.start || a.end - b.end);
}
