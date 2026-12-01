import { describe, it, expect } from 'vitest';
import {
  buildSearchIndexes,
  nameMatchRank,
  orderNameMatches,
  searchNamesAndTags,
  searchWorkExamples,
  splitHighlight,
} from '../util/practitionerSearch.js';

const practitioners = [
  {
    airtableRecId: 'rec1',
    org: 'Coastal Resilience Group',
    activities: ['Adaptation planning'],
    hazards: ['Flooding'],
    sectors: ['Water'],
    location: 'North Carolina',
    org_city: 'Wilmington',
    state: ['North Carolina'],
    info: 'We help towns plan for storms.',
    example1_title: 'Living shoreline',
    example1_description: 'Built a living shoreline with oyster reefs to protect the marsh.',
  },
  {
    airtableRecId: 'rec2',
    org: 'Desert Heat Partners',
    activities: ['Vulnerability assessment'],
    hazards: ['Extreme heat'],
    sectors: ['Public health'],
    location: 'Arizona',
    org_city: 'Phoenix',
    state: ['Arizona'],
    info: 'Heat planning for cities.',
    example1_title: 'Shade at bus stops',
    example1_description: 'Planted shade trees along transit routes and mapped green infrastructure gaps.',
  },
  {
    airtableRecId: 'rec3',
    org: 'Riverbend Resilience',
    activities: ['Project implementation'],
    hazards: ['Extreme precipitation'],
    sectors: ['Transportation'],
    location: 'Iowa',
    org_city: 'Davenport',
    state: ['Iowa'],
    info: 'River towns.',
    example1_title: 'Riverfront parks',
    example1_description: 'Designed parks that slow floodwater during spring storms.',
  },
];

const indexes = buildSearchIndexes(practitioners);
const ids = matches => matches.map(match => match.practitioner.airtableRecId);

describe('searchNamesAndTags', () => {
  it('finds a practitioner by name despite typos', () => {
    const { byName } = searchNamesAndTags(indexes, 'coastl resilence');
    expect(ids(byName)[0]).toBe('rec1');
  });

  it('suggests the closest name for a misspelling', () => {
    const { didYouMean } = searchNamesAndTags(indexes, 'Desrt Heat Partner');
    expect(didYouMean).toBe('Desert Heat Partners');
  });

  it('does not suggest a name that was typed exactly', () => {
    const { didYouMean } = searchNamesAndTags(indexes, 'Desert Heat Partners');
    expect(didYouMean).toBe('');
  });

  it('finds practitioners through their services, hazards and states', () => {
    const { byTag } = searchNamesAndTags(indexes, 'flooding');
    expect(ids(byTag)).toEqual(['rec1']);
    expect(byTag[0].matchedValue).toBe('Flooding');
  });

  it('fixes typos in tag words and suggests the fixed word', () => {
    const { byTag, didYouMean } = searchNamesAndTags(indexes, 'floding');
    expect(ids(byTag)).toEqual(['rec1']);
    expect(didYouMean).toBe('flooding');
  });

  it('does not match a tag on a loosely similar word', () => {
    const { byTag } = searchNamesAndTags(indexes, 'Boston');
    expect(byTag).toEqual([]);
  });

  it('needs every word to appear in the same tag', () => {
    expect(ids(searchNamesAndTags(indexes, 'extreme heat').byTag)).toEqual(['rec2']);
  });

  it('ignores filler words in a phrase', () => {
    const { byTag } = searchNamesAndTags(indexes, 'practitioners with flooding experience');
    expect(ids(byTag)).toEqual(['rec1']);
  });

  it('matches phrase words spread across different tags', () => {
    const { byTag } = searchNamesAndTags(indexes, 'experts in extreme heat in Arizona');
    expect(ids(byTag)).toEqual(['rec2']);
  });

  it('only matches short searches that appear in the name', () => {
    expect(searchNamesAndTags(indexes, 'gis').byName).toEqual([]);
  });

  it('does not suggest a name for a correct partial name', () => {
    expect(searchNamesAndTags(indexes, 'Riverbend').didYouMean).toBe('');
  });

  it('returns nothing for one character', () => {
    expect(searchNamesAndTags(indexes, 'a')).toEqual({ byName: [], byTag: [], didYouMean: '' });
  });
});

describe('searchWorkExamples', () => {
  it('finds words inside work example text', () => {
    expect(ids(searchWorkExamples(indexes, 'green infrastructure'))).toEqual(['rec2']);
  });

  it('skips practitioners already found by name or tag', () => {
    expect(searchWorkExamples(indexes, 'green infrastructure', new Set(['rec2']))).toEqual([]);
  });

  it('matches whole words, not near spellings', () => {
    expect(searchWorkExamples(indexes, 'oyster')).toEqual(
      expect.arrayContaining([expect.objectContaining({ matchType: 'example' })])
    );
    expect(searchWorkExamples(indexes, 'oysters')).toEqual([]);
  });

  it('waits for at least three characters', () => {
    expect(searchWorkExamples(indexes, 'gr')).toEqual([]);
  });
});

describe('splitHighlight', () => {
  it('splits text into highlighted and plain parts', () => {
    expect(splitHighlight('Coastal Group', [[0, 6]])).toEqual([
      { text: 'Coastal', highlighted: true },
      { text: ' Group', highlighted: false },
    ]);
  });

  it('ignores single-character ranges', () => {
    expect(splitHighlight('abc', [[1, 1]])).toEqual([{ text: 'abc', highlighted: false }]);
  });
});

describe('orderNameMatches', () => {
  const reverse = items => [...items].reverse();
  const asMatch = org => ({ practitioner: { org } });
  const loose = ['Ecology Partners', 'Adapt Works Inc', 'EcoAdapt', 'EcoAdapt Northwest', 'The Eco-Adapt Lab'].map(asMatch);

  it('puts the exact name first, then names starting with it, then names containing it', () => {
    const ordered = orderNameMatches(loose, 'ecoadapt', reverse).map(match => match.practitioner.org);
    expect(ordered.slice(0, 3)).toEqual(['EcoAdapt', 'EcoAdapt Northwest', 'The Eco-Adapt Lab']);
  });

  it('ignores case, spaces and punctuation', () => {
    expect(nameMatchRank('EcoAdapt', 'eco adapt')).toBe(0);
    expect(nameMatchRank('Eco-Adapt', 'ECOADAPT')).toBe(0);
    expect(nameMatchRank('Coastal Resilience Group', 'coastal')).toBe(1);
    expect(nameMatchRank('Coastal Resilience Group', 'resilience')).toBe(2);
    expect(nameMatchRank('Coastal Resilience Group', 'costal')).toBe(3);
  });

  it('keeps every match', () => {
    expect(orderNameMatches(loose, 'eco', reverse)).toHaveLength(loose.length);
  });
});
