import type { SpiccioliTranslator } from 'src/i18n/Translations';
import { formatAccountName, indexInstitutions } from 'src/logic/accounts/Accounts';
import type { Formatter } from 'src/logic/format/Formatter';
import {
	isAccountStep,
	type BrokerageAccountStep,
	type CashAccountStep,
	type FollowingStep,
	type UpdateStep
} from 'src/logic/update/UpdateSteps';

/**
 * How a step of an update is named, and the one line that says where it stands.
 *
 * **The list and the bar say the same thing**, which is why neither of them words it: the bar is a recap of the list, and the
 * two would otherwise come to disagree about what a balance is off by.
 */

/**
 * Names a step: an account the way the whole application writes one, and the other five by what they are about.
 * @param step The step.
 * @param translator The wording.
 * @returns The name.
 */
export const nameUpdateStep = (step: UpdateStep, translator: SpiccioliTranslator): string => {
	if(isAccountStep(step)) {
		return formatAccountName(step.account, indexInstitutions(step.institution ? [ step.institution ] : []), translator);
	}

	return translator.t(`update.steps.${step.kind}`);
};

const describeCashStep = (step: CashAccountStep, { t }: SpiccioliTranslator, formatter: Formatter): string => {
	if(step.isBalanceSaved) {
		if(step.difference !== 0) {
			return t('update.lines.balanceOff', { difference: formatter.amount(step.difference, true) });
		}

		return step.addedCount === 0 ? t('update.lines.balanceMatches') : t('update.lines.balanceMatchesAdded', { count: step.addedCount });
	}

	if(step.addedCount > 0) {
		return t('update.lines.balanceToCheck', { count: step.addedCount });
	}

	return step.latestDate === undefined ?
		t('update.lines.noTransactions') :
		t('update.lines.latestTransaction', { date: formatter.storedDate(step.latestDate) });
};

const describeBrokerageStep = (step: BrokerageAccountStep, { t }: SpiccioliTranslator, formatter: Formatter): string => {
	if(step.outstanding > 0) {
		return t('update.lines.paymentsWaiting', { count: step.outstanding });
	}

	if(step.addedCount > 0) {
		return t('update.lines.recordsAdded', { count: step.addedCount });
	}

	return step.latestDate === undefined ?
		t('update.lines.noTrades') :
		t('update.lines.latestTrade', { date: formatter.storedDate(step.latestDate) });
};

const describeFollowingStep = (step: FollowingStep, { t }: SpiccioliTranslator): string => {
	if(step.outstanding > 0) {
		return t(`update.lines.${step.kind}`, { count: step.outstanding });
	}

	// Nothing uncategorised and nothing missing is what an update that has imported nothing would say too
	if(step.isWaitingForAccounts && (step.kind === 'categories' || step.kind === 'receipts')) {
		return t('update.lines.afterAccounts');
	}

	return t(`update.lines.${step.kind}None`);
};

/**
 * The line that says where a step stands. **A skipped one goes on saying it**, a skip fixing nothing.
 * @param step The step.
 * @param translator The wording.
 * @param formatter How an amount and a day are written.
 * @returns The line.
 */
export const describeUpdateStep = (step: UpdateStep, translator: SpiccioliTranslator, formatter: Formatter): string => {
	const describe = (): string => {
		switch(step.kind) {
			case 'cash':
				return describeCashStep(step, translator, formatter);
			case 'brokerage':
				return describeBrokerageStep(step, translator, formatter);
			default:
				return describeFollowingStep(step, translator);
		}
	};

	return step.state === 'skipped' ? translator.t('update.lines.skipped', { line: describe() }) : describe();
};
