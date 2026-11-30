import Fuse from 'fuse.js';

const NAME_KEY = 'org';

const tagKeys = [
  'activities',
  'hazards',
  'sectors',
  'location',
  'org_city',
  'state',
  'example1_title',
  'example2_title',
  'example3_title',
];

const exampleKeys = [
  'info',
  'example1_description',
  'example2_description',
  'example3_description',
];

export const MIN_SEARCH_LENGTH = 2;
export const MIN_EXAMPLE_SEARCH_LENGTH = 3;
const SHORT_TERM_LENGTH = 4;
const MIN_CORRECTABLE_WORD_LENGTH = 4;
const NAME_THRESHOLD = 0.3;
const DID_YOU_MEAN_MIN_SCORE = 0.08;
const WORD_CORRECTION_THRESHOLD = 0.3;

const toValues = value => (Array.isArray(value) ? value : [value]).filter(
  item => typeof item === 'string' && item.trim()
);

const splitWords = text => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

const fillerWords = new Set([
  'a', 'an', 'and', 'any', 'are', 'around', 'by', 'can', 'company', 'companies',
  'consultant', 'consultants', 'do', 'does', 'experience', 'experienced', 'expert',
  'experts', 'expertise', 'find', 'firm', 'firms', 'for', 'from', 'group', 'groups',
  'has', 'have', 'help', 'helps', 'i', 'in', 'is', 'looking', 'me', 'my', 'near',
  'need', 'of', 'on', 'or', 'org', 'orgs', 'organization', 'organizations', 'people',
  'practitioner', 'practitioners', 'show', 'someone', 'that', 'the', 'to', 'want',
  'who', 'with', 'work', 'worked', 'working', 'works',
]);

const searchWords = text => {
  const words = splitWords(text);
  const meaningfulWords = words.filter(word => !fillerWords.has(word));
  return meaningfulWords.length > 0 ? meaningfulWords : words;
};

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const wordStartPattern = word => new RegExp(`(^|[^a-z0-9])${escapeRegExp(word)}`, 'i');

export const buildSearchIndexes = practitioners => {
  const tagWords = new Set(
    practitioners.flatMap(practitioner =>
      tagKeys.flatMap(key => toValues(practitioner[key]).flatMap(splitWords))
    )
  );
  const vocabulary = [...tagWords].filter(word => word.length >= MIN_CORRECTABLE_WORD_LENGTH);

  return {
    practitioners,
    tagWords,
    nameIndex: new Fuse(practitioners, {
      keys: [NAME_KEY],
      threshold: NAME_THRESHOLD,
      ignoreLocation: true,
      includeScore: true,
      includeMatches: true,
      minMatchCharLength: 2,
    }),
    wordIndex: new Fuse(vocabulary, {
      threshold: WORD_CORRECTION_THRESHOLD,
      includeScore: true,
    }),
  };
};

const correctWord = (indexes, word) => {
  if (word.length < MIN_CORRECTABLE_WORD_LENGTH || indexes.tagWords.has(word)) return word;
  return indexes.wordIndex.search(word)[0]?.item ?? word;
};

const correctWords = (indexes, words) => words.map(word => correctWord(indexes, word));

const findWordMatches = (text, words) => {
  if (!words.every(word => wordStartPattern(word).test(text))) return null;
  return words.map(word => {
    const match = wordStartPattern(word).exec(text);
    const start = match.index + match[1].length;
    return [start, start + word.length - 1];
  });
};

const findFirstValueMatch = (practitioner, keys, words) => {
  for (const key of keys) {
    for (const value of toValues(practitioner[key])) {
      const indices = findWordMatches(value, words);
      if (indices) return { key, value, indices };
    }
  }
  return null;
};

const findWordsAcrossValues = (practitioner, keys, words) => {
  const values = keys.flatMap(key =>
    toValues(practitioner[key]).map(value => ({ key, value }))
  );
  const valueForEachWord = words.map(word =>
    values.find(({ value }) => wordStartPattern(word).test(value))
  );
  if (valueForEachWord.some(found => !found)) return null;
  return valueForEachWord[0];
};

const findTagMatch = (practitioner, words) =>
  findFirstValueMatch(practitioner, tagKeys, words) ??
  findWordsAcrossValues(practitioner, tagKeys, words);

const toMatch = (practitioner, matchType, details) => ({
  practitioner,
  matchType,
  matchedKey: details.matchedKey ?? '',
  matchedValue: details.matchedValue ?? '',
  nameIndices: details.nameIndices ?? [],
});

const nameContainsTerm = (result, term) =>
  (result.item[NAME_KEY] ?? '').toLowerCase().includes(term.toLowerCase());

const nameHasWordStartingWith = (result, term) =>
  wordStartPattern(term).test(result.item[NAME_KEY] ?? '');

const searchNames = (indexes, term) =>
  indexes.nameIndex
    .search(term)
    .filter(result =>
      term.length > SHORT_TERM_LENGTH ? true : nameHasWordStartingWith(result, term)
    );

const dropLooseNamesWhenTagsMatch = (nameResults, term, tagMatchCount) =>
  tagMatchCount === 0
    ? nameResults
    : nameResults.filter(result => nameContainsTerm(result, term));

export const searchNamesAndTags = (indexes, term) => {
  const trimmedTerm = term.trim();
  if (trimmedTerm.length < MIN_SEARCH_LENGTH) {
    return { byName: [], byTag: [], didYouMean: '' };
  }

  const words = searchWords(trimmedTerm);
  const nameTerm = words.join(' ').length >= MIN_SEARCH_LENGTH ? words.join(' ') : trimmedTerm;
  const correctedWords = correctWords(indexes, words);
  const tagMatches = words.length === 0
    ? []
    : indexes.practitioners
      .map(practitioner => {
        const valueMatch = findTagMatch(practitioner, correctedWords);
        return valueMatch
          ? toMatch(practitioner, 'tag', { matchedKey: valueMatch.key, matchedValue: valueMatch.value })
          : null;
      })
      .filter(Boolean)
      .sort((a, b) => tagKeys.indexOf(a.matchedKey) - tagKeys.indexOf(b.matchedKey));

  const nameResults = dropLooseNamesWhenTagsMatch(
    searchNames(indexes, nameTerm),
    nameTerm,
    tagMatches.length
  );
  const byName = nameResults.map(result =>
    toMatch(result.item, 'name', {
      matchedKey: NAME_KEY,
      matchedValue: result.item[NAME_KEY],
      nameIndices: result.matches?.[0]?.indices ?? [],
    })
  );
  const nameIds = new Set(byName.map(match => match.practitioner.airtableRecId));
  const byTag = tagMatches.filter(match => !nameIds.has(match.practitioner.airtableRecId));

  const correctedPhrase = correctedWords.join(' ');
  const wasCorrected = correctedPhrase !== words.join(' ');
  if (wasCorrected && byTag.length > 0) {
    return { byName, byTag, didYouMean: correctedPhrase };
  }

  const topName = nameResults[0];
  const topNameText = topName?.item?.[NAME_KEY] ?? '';
  const isNearSpelling =
    byTag.length === 0 &&
    topName &&
    topName.score > DID_YOU_MEAN_MIN_SCORE &&
    !topNameText.toLowerCase().includes(nameTerm.toLowerCase());

  return { byName, byTag, didYouMean: isNearSpelling ? topNameText : '' };
};

export const searchWorkExamples = (indexes, term, excludedIds = new Set()) => {
  const trimmedTerm = term.trim();
  if (trimmedTerm.length < MIN_EXAMPLE_SEARCH_LENGTH) return [];

  const words = searchWords(trimmedTerm);
  if (words.length === 0) return [];

  return indexes.practitioners
    .filter(practitioner => !excludedIds.has(practitioner.airtableRecId))
    .map(practitioner => {
      const valueMatch = findFirstValueMatch(practitioner, exampleKeys, words);
      return valueMatch
        ? toMatch(practitioner, 'example', { matchedKey: valueMatch.key, matchedValue: '' })
        : null;
    })
    .filter(Boolean);
};

const squash = text => (text ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const nameMatchRank = (name, term) => {
  const squashedName = squash(name);
  const squashedTerm = squash(term);
  if (!squashedTerm) return 3;
  if (squashedName === squashedTerm) return 0;
  if (squashedName.startsWith(squashedTerm)) return 1;
  if (squashedName.includes(squashedTerm)) return 2;
  return 3;
};

export const orderNameMatches = (matches, term, shuffle) => {
  const groups = [[], [], [], []];
  matches.forEach(match => groups[nameMatchRank(match.practitioner[NAME_KEY], term)].push(match));
  return groups.flatMap(shuffle);
};

export const splitHighlight =(text, indices) => {
  const parts = [];
  let cursor = 0;
  [...(indices ?? [])]
    .filter(([start, end]) => end > start)
    .sort((a, b) => a[0] - b[0])
    .forEach(([start, end]) => {
      if (start < cursor) return;
      if (start > cursor) parts.push({ text: text.slice(cursor, start), highlighted: false });
      parts.push({ text: text.slice(start, end + 1), highlighted: true });
      cursor = end + 1;
    });
  if (cursor < text.length) parts.push({ text: text.slice(cursor), highlighted: false });
  return parts;
};
