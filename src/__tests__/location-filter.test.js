import { describe, it, expect, vi } from 'vitest';

vi.mock('airtable', () => ({
  default: { configure: () => {}, base: () => () => ({}) },
}));

vi.stubGlobal('__AIRTABLE_TOKEN__', 'test-token');
vi.stubGlobal('__AIRTABLE_BASE__', 'test-base');

const { buildLocationOptions, buildAirtableFilterFormula, combineFormulasWithAnd } =
  await import('../util/api.js');
const { practitionerFieldMap } = await import('../config/config.js');

describe('buildLocationOptions', () => {
  it('merges states that differ only by case or spacing, keeping the most common spelling', () => {
    const options = buildLocationOptions([
      'California',
      'california',
      'California ',
      'north carolina',
      'North Carolina',
      'North Carolina',
    ]);
    expect(options).toEqual(['California', 'North Carolina']);
  });

  it('prefers the capitalized spelling when counts tie', () => {
    expect(buildLocationOptions(['new york', 'New York'])).toEqual(['New York']);
  });

  it('drops empty, missing, and unanswered values', () => {
    const options = buildLocationOptions([
      'Not Answered',
      'not answered',
      '',
      '   ',
      undefined,
      null,
      'Maine',
    ]);
    expect(options).toEqual(['Maine']);
  });

  it('sorts options alphabetically', () => {
    expect(buildLocationOptions(['Texas', 'Alaska', 'Ohio'])).toEqual([
      'Alaska',
      'Ohio',
      'Texas',
    ]);
  });
});

describe('combineFormulasWithAnd', () => {
  it('narrows a match formula by location', () => {
    expect(combineFormulasWithAnd('OR(a, b)', 'OR(c)')).toBe('AND(OR(a, b), OR(c))');
  });

  it('returns the single formula when the other is empty', () => {
    expect(combineFormulasWithAnd('', 'OR(c)')).toBe('OR(c)');
    expect(combineFormulasWithAnd('OR(a)', '')).toBe('OR(a)');
  });

  it('returns an empty string when there is nothing to filter', () => {
    expect(combineFormulasWithAnd('', '')).toBe('');
  });
});

describe('buildAirtableFilterFormula with location', () => {
  it('matches location case-insensitively against the org address state', () => {
    const formula = buildAirtableFilterFormula(
      { location: ['North Carolina'] },
      practitionerFieldMap,
      'AND'
    );
    expect(formula).toBe(
      'AND(AND(LOWER(TRIM({org_state} & "")) = LOWER("North Carolina")))'
    );
  });

  it('combines location with other filters using the same operator', () => {
    const formula = buildAirtableFilterFormula(
      { hazards: ['Drought'], location: ['Maine', 'Ohio'] },
      practitionerFieldMap,
      'OR'
    );
    expect(formula).toBe(
      'OR(OR(FIND("Drought", "," & {org_climate_hazards} & ",")), OR(LOWER(TRIM({org_state} & "")) = LOWER("Maine"), LOWER(TRIM({org_state} & "")) = LOWER("Ohio")))'
    );
  });

  it('any of several locations can match', () => {
    const formula = buildAirtableFilterFormula(
      { location: ['Maine', 'Ohio'] },
      practitionerFieldMap,
      'OR'
    );
    expect(formula).toBe(
      'OR(OR(LOWER(TRIM({org_state} & "")) = LOWER("Maine"), LOWER(TRIM({org_state} & "")) = LOWER("Ohio")))'
    );
  });

  it('leaves the other filters unchanged', () => {
    const formula = buildAirtableFilterFormula(
      { state: ['Maine'] },
      practitionerFieldMap,
      'AND'
    );
    expect(formula).toBe(
      'AND(AND(FIND("Maine", "," & {org_states_territories} & ",")))'
    );
  });
});
