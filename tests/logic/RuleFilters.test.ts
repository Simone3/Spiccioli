import { makeRule } from '../testUtils';
import { filterRules, isRuleListFiltered, NO_RULE_FILTERS, RULE_APPLIES_TO_NONE, type RuleFilterContext } from 'src/logic/categories/RuleFilters';
import type { Rule } from 'src/types/LedgerTypes';

const draft: Rule[] = [
	makeRule({ id: 'rule-1', order: 1, substring: 'ESSELUNGA', categoryId: 'groceries' }),
	makeRule({ id: 'rule-2', order: 2, substring: 'ENEL', categoryId: 'electricity' }),
	makeRule({ id: 'rule-3', order: 3, substring: 'Caffè Nero', categoryId: 'restaurants' }),
	makeRule({ id: 'rule-4', order: 4, substring: 'COOP', categoryId: 'groceries' })
];

const context: RuleFilterContext = {
	categoryNames: new Map([
		[ 'groceries', 'Groceries' ],
		[ 'electricity', 'Electricity' ],
		[ 'restaurants', 'Restaurants & bars' ]
	]),
	applications: new Map([ [ 'rule-1', 12 ], [ 'rule-2', 4 ] ]),

	// rule-4 is in the draft only
	appliedIds: new Set([ 'rule-1', 'rule-2', 'rule-3' ])
};

const kept = (search: string, appliesTo?: typeof RULE_APPLIES_TO_NONE): string[] => {
	return filterRules(draft, { search, appliesTo }, context).map(({ rule }) => {
		return rule.id;
	});
};

describe('the filters the rule list is narrowed by', () => {
	test('keep every rule, each at its own position, when nothing is set', () => {
		expect(filterRules(draft, NO_RULE_FILTERS, context).map(({ position }) => {
			return position;
		})).toEqual([ 1, 2, 3, 4 ]);
		expect(isRuleListFiltered(NO_RULE_FILTERS)).toBe(false);
	});

	test('search the substring ignoring case and accents', () => {
		expect(kept('caffe')).toEqual([ 'rule-3' ]);
		expect(kept('enel')).toEqual([ 'rule-2' ]);
	});

	test('search the category name as well', () => {
		expect(kept('grocer')).toEqual([ 'rule-1', 'rule-4' ]);
		expect(kept('BARS')).toEqual([ 'rule-3' ]);
	});

	test('treat a search of only spaces as no search', () => {
		expect(kept('   ')).toHaveLength(4);
		expect(isRuleListFiltered({ search: '   ', appliesTo: undefined })).toBe(false);
	});

	test('keep a filtered row at its position in the whole list', () => {
		expect(filterRules(draft, { search: 'coop', appliesTo: undefined }, context)).toEqual([ { rule: draft[3], position: 4 } ]);
	});

	test('keep, on None, the applied rules that account for nothing and never a rule not applied yet', () => {
		expect(kept('', RULE_APPLIES_TO_NONE)).toEqual([ 'rule-3' ]);
		expect(isRuleListFiltered({ search: '', appliesTo: RULE_APPLIES_TO_NONE })).toBe(true);
	});

	test('combine the two with AND', () => {
		expect(kept('groceries', RULE_APPLIES_TO_NONE)).toEqual([]);
		expect(kept('nero', RULE_APPLIES_TO_NONE)).toEqual([ 'rule-3' ]);
	});
});
