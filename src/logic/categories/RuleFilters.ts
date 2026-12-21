import { normalizeForMatching } from 'src/logic/categories/Categorisation';
import type { LedgerId, Rule } from 'src/types/LedgerTypes';

/**
 * The two filters the Rules tab narrows its list by: a search and *Applies to*.
 *
 * **They narrow the draft**, which is what the tab shows, and **a rule keeps its position** while they do: first match wins, so
 * the number a row carries is its place in the whole list and never its place among the rows that survived the filters.
 *
 * **Every filter takes one value or none**, and they combine with AND, like every filter in the application.
 */

// What *Applies to* can be set to besides nothing: the rules the file holds that account for no transaction
export const RULE_APPLIES_TO_NONE = 'none';

export type RuleAppliesToFilter = typeof RULE_APPLIES_TO_NONE;

export interface RuleFilters {

	// Matched against the substring and the category's name, case- and accent-insensitive. An empty search is not a search.
	search: string;

	appliesTo: RuleAppliesToFilter | undefined;
}

// One row the tab shows: the rule, and where it sits in the whole draft, counting from one
export interface FilteredRule {
	rule: Rule;
	position: number;
}

export interface RuleFilterContext {

	// What each category is called, by id, which the search reads alongside the substring
	categoryNames: ReadonlyMap<LedgerId, string>;

	// What each rule accounts for in the file. A rule that accounts for none is absent, as "countRuleApplications" returns it.
	applications: ReadonlyMap<LedgerId, number>;

	// The ids of the rules the file holds, which is what tells a rule applying to nothing from one not applied yet
	appliedIds: ReadonlySet<LedgerId>;
}

export const NO_RULE_FILTERS: RuleFilters = { search: '', appliesTo: undefined };

/**
 * Says whether any filter is set, which is what turns reordering off and the clearing control on.
 * @param filters The filters.
 * @returns Whether anything narrows the list.
 */
export const isRuleListFiltered = (filters: RuleFilters): boolean => {
	return filters.search.trim() !== '' || filters.appliesTo !== undefined;
};

/**
 * Narrows the draft to the rules both filters keep, each with its position in the whole draft.
 *
 * ***None* reads the applied list, as the *Applies to* column does**: a rule added in the draft has not been applied to anything
 * yet, which is not the same as applying to nothing, so it is never kept by it.
 * @param draft The draft, in its own order.
 * @param filters The filters.
 * @param context What the filters read beyond the rule itself.
 * @returns The rules kept, in draft order.
 */
export const filterRules = (draft: readonly Rule[], filters: RuleFilters, context: RuleFilterContext): FilteredRule[] => {
	const search = normalizeForMatching(filters.search.trim());

	const matchesSearch = (rule: Rule): boolean => {
		if(search === '') {
			return true;
		}

		return normalizeForMatching(rule.substring).includes(search) ||
			normalizeForMatching(context.categoryNames.get(rule.categoryId) ?? '').includes(search);
	};

	const matchesAppliesTo = (rule: Rule): boolean => {
		if(filters.appliesTo === undefined) {
			return true;
		}

		return context.appliedIds.has(rule.id) && (context.applications.get(rule.id) ?? 0) === 0;
	};

	return draft.flatMap((rule, index): FilteredRule[] => {
		return matchesSearch(rule) && matchesAppliesTo(rule) ? [ { rule, position: index + 1 } ] : [];
	});
};
