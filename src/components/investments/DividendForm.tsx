import { useState, type ReactElement } from 'react';
import { AccountPicker } from 'src/components/accounts/AccountPicker';
import { DateField } from 'src/components/common/DateField';
import { FormDialog, FormField } from 'src/components/common/FormDialog';
import { AmountField } from 'src/components/common/NumericFields';
import { TextField } from 'src/components/common/TextField';
import { SecurityPicker } from 'src/components/investments/SecurityPicker';
import { useFormatter } from 'src/contexts/PreferencesContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { DateUtils } from 'src/framework/utils/DateUtils';
import { dividendNet } from 'src/logic/investments/Dividends';
import type { Cents, Dividend, IsoDate, LedgerId } from 'src/types/LedgerTypes';

/**
 * The form a dividend is recorded on and corrected in ([§7.8](../../../docs/functional/specs/07-investments.md#78-dividends)).
 *
 * **The security is picked from the ones already recorded** and is never created here: a dividend is paid on a position, so its
 * security is always in the file already, and one that is not is what check 9 reports. **The account lists brokerage accounts
 * only and starts empty**, as a trade's does.
 *
 * **Taxes default to zero and are entered from the broker's statement**, never computed from a rate, and they may not be more
 * than the gross ([§13](../../../docs/functional/specs/13-validation.md)). **The net is computed and shown live** as the two are
 * typed, and never entered.
 */

// The smallest gross the field admits, in cents: a dividend of nothing is not one
const SMALLEST_AMOUNT = 1;

export interface DividendFormValues {
	securityId: LedgerId;
	accountId: LedgerId;
	date: IsoDate;
	amount: Cents;
	taxes: Cents;
	notes: string;
}

export interface DividendFormProps {

	// The dividend being corrected, or undefined while one is being recorded
	dividend: Dividend | undefined;

	onSave: (values: DividendFormValues) => void;
	onCancel: () => void;
}

/**
 * The dividend form.
 * @param props The form's props.
 * @param props.dividend The dividend being corrected, where one is.
 * @param props.onSave What to do with the dividend the form holds.
 * @param props.onCancel What abandoning it does.
 * @returns The form.
 */
export const DividendForm = ({ dividend, onSave, onCancel }: DividendFormProps): ReactElement => {
	const { t } = useTranslator();
	const formatter = useFormatter();

	const [ securityId, setSecurityId ] = useState<LedgerId | undefined>(dividend?.securityId);
	const [ accountId, setAccountId ] = useState<LedgerId | undefined>(dividend?.accountId);
	const [ date, setDate ] = useState<IsoDate | undefined>(() => {
		return dividend?.date ?? DateUtils.toStandardYearMonthDay(DateUtils.startOfToday());
	});
	const [ amount, setAmount ] = useState<Cents | undefined>(dividend?.amount);
	const [ taxes, setTaxes ] = useState<Cents | undefined>(dividend?.taxes ?? 0);
	const [ notes, setNotes ] = useState(dividend?.notes ?? '');

	const isTaxAboveGross = amount !== undefined && taxes !== undefined && taxes > amount;
	const net = amount !== undefined && taxes !== undefined && !isTaxAboveGross ? dividendNet({ amount, taxes }) : undefined;

	const canSave = securityId !== undefined &&
		accountId !== undefined &&
		date !== undefined &&
		amount !== undefined &&
		amount > 0 &&
		taxes !== undefined &&
		!isTaxAboveGross;

	const save = (): void => {
		if(!canSave || securityId === undefined || accountId === undefined || date === undefined || amount === undefined || taxes === undefined) {
			return;
		}

		onSave({ securityId, accountId, date, amount, taxes, notes: notes.trim() });
	};

	return (
		<FormDialog
			title={dividend ? t('dividends.form.editTitle') : t('dividends.form.addTitle')}
			canSave={canSave}
			onSave={save}
			onCancel={onCancel}>
			<FormField label={t('dividends.form.security')}>
				<SecurityPicker
					value={securityId}
					label={t('dividends.form.security')}
					placeholder={t('dividends.form.securityChoose')}
					onChange={setSecurityId}/>
			</FormField>

			<FormField label={t('dividends.form.account')}>
				<AccountPicker
					side='brokerage'
					value={accountId}
					label={t('dividends.form.account')}
					placeholder={t('dividends.form.accountChoose')}
					onChange={setAccountId}/>
			</FormField>

			<FormField label={t('dividends.form.date')} hint={t('dividends.form.dateHint')}>
				<DateField value={date} label={t('dividends.form.date')} required onChange={setDate}/>
			</FormField>

			<FormField label={t('dividends.form.amount')} hint={t('dividends.form.amountHint')}>
				<AmountField
					value={amount}
					label={t('dividends.form.amount')}
					required
					minimum={SMALLEST_AMOUNT}
					onChange={setAmount}/>
			</FormField>

			<FormField
				label={t('dividends.form.taxes')}
				hint={t('dividends.form.taxesHint')}
				refusal={isTaxAboveGross ? t('dividends.form.taxesAboveGross') : undefined}>
				<AmountField value={taxes} label={t('dividends.form.taxes')} required minimum={0} onChange={setTaxes}/>
			</FormField>

			<FormField label={t('dividends.form.notes')}>
				<TextField value={notes} label={t('dividends.form.notes')} placeholder={t('form.optional')} multiline onChange={setNotes}/>
			</FormField>

			<FormField label={t('dividends.form.net')}>
				<p className='investments-screen-derived'>
					{net === undefined ? t('table.notApplicable') : formatter.amount(net)}
				</p>
			</FormField>
		</FormDialog>
	);
};
