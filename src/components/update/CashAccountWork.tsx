import { useState, type ReactElement } from 'react';
import { AppButton } from 'src/components/common/AppButton';
import { AmountField } from 'src/components/common/NumericFields';
import { useUpdateDepartures } from 'src/components/shell/ScreenHandoff';
import { UpdateWorkRow } from 'src/components/update/UpdateWorkRow';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useUpdateRun } from 'src/contexts/UpdateRunContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import type { CashAccountStep } from 'src/logic/update/UpdateSteps';
import type { Cents } from 'src/types/LedgerTypes';

/**
 * The work of a cash account: getting its transactions in, and checking what they come to against what the institution shows.
 *
 * **Both are on screen for as long as the step is open and neither waits for the other.** A balance that does not match is put
 * right from here, by importing more or by looking at the rows, and the step completes itself when it does.
 *
 * **The balance field starts empty**, and neither the last balance saved nor the one the transactions give is proposed in it: a
 * figure that was offered is one that gets accepted.
 */

export interface CashAccountWorkProps {
	step: CashAccountStep;

	// Opens the transaction form on this account. The form belongs to the screen, since a row typed on it can complete the step.
	onAddTransaction: () => void;
}

/**
 * The two parts of a cash account's step.
 * @param props The work's props.
 * @param props.step The step.
 * @param props.onAddTransaction What adding a row by hand does.
 * @returns The two parts.
 */
export const CashAccountWork = ({ step, onAddTransaction }: CashAccountWorkProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();
	const { saveBalance } = useUpdateRun();
	const { toBulkImport, toTransactions } = useUpdateDepartures();
	const [ balance, setBalance ] = useState<Cents | undefined>(undefined);

	const { account, addedCount, isBalanceSaved, difference, derivedBalance } = step;
	const institution = step.institution?.name ?? account.name;
	const isWallet = account.type === 'cash';
	const since = formatter.storedDate(step.latestDate ?? account.openingDate);
	const isOff = isBalanceSaved && difference !== 0;

	const describeTransactions = (): string => {
		if(addedCount > 0) {
			return t('update.transactions.added', { count: addedCount });
		}

		return isWallet ? t('update.transactions.addSince', { date: since }) : t('update.transactions.importFrom', { institution, date: since });
	};

	// The one row that is most likely next wears the primary button, which moves on once there is something to compare
	const transactionsVariant = step.isUntouched ? 'primary' : 'secondary';

	const importButton = !isWallet && (
		<AppButton
			variant={transactionsVariant}
			onClick={() => {
				toBulkImport(account.id);
			}}>
			{addedCount > 0 ? t('update.transactions.importMore') : t('update.transactions.openImport')}
		</AppButton>
	);

	// A wallet is only ever typed, and a pension fund's revaluation commonly is
	const addButton = (isWallet || account.type === 'pension-fund') && (
		<AppButton variant={isWallet ? transactionsVariant : 'secondary'} onClick={onAddTransaction}>
			{addedCount > 0 ? t('update.transactions.addAnother') : t('update.transactions.add')}
		</AppButton>
	);

	const describeBalance = (): ReactElement => {
		if(!isBalanceSaved) {
			return <p>{isWallet ? t('update.balance.promptCash') : t('update.balance.prompt', { institution })}</p>;
		}

		if(!isOff) {
			return <p>{t('update.balance.matches', { balance: formatter.amount(account.actualBalance) })}</p>;
		}

		return (
			<p>
				<span className='update-screen-mismatch'>
					{t('update.balance.off', { difference: formatter.amount(difference, true), derived: formatter.amount(derivedBalance) })}
				</span>
				{' '}
				{addedCount === 0 && !isWallet ? t('update.balance.offImportFirst') : t('update.balance.offCheckRows')}
				{' '}
				<button
					type='button'
					className='update-screen-link'
					onClick={() => {
						toTransactions({ accountId: account.id });
					}}>
					{t('update.balance.showTransactions')}
				</button>
			</p>
		);
	};

	const balanceMark = (): number | 'done' | 'mismatch' => {
		if(!isBalanceSaved) {
			return 2;
		}

		return isOff ? 'mismatch' : 'done';
	};

	const submitBalance = (): void => {
		if(balance !== undefined) {
			saveBalance(account.id, balance);
		}
	};

	return (
		<>
			<UpdateWorkRow
				mark={addedCount > 0 ? 'done' : 1}
				title={isWallet ? t('update.transactions.addTitle') : t('update.transactions.importTitle')}
				actions={
					<>
						{importButton}
						{addButton}
					</>
				}>
				<p>{describeTransactions()}</p>
			</UpdateWorkRow>

			<UpdateWorkRow
				mark={balanceMark()}
				title={t('update.balance.title')}
				actions={
					<form
						className='update-screen-balance'
						onSubmit={(event) => {
							event.preventDefault();
							submitBalance();
						}}>
						<AmountField value={balance} label={t('update.balance.field')} allowNegative onChange={setBalance}/>
						<AppButton
							variant={step.isUntouched ? 'secondary' : 'primary'}
							disabled={balance === undefined}
							onClick={submitBalance}>
							{t('update.balance.save')}
						</AppButton>
					</form>
				}>
				<div role='status'>{describeBalance()}</div>
			</UpdateWorkRow>
		</>
	);
};
