import 'src/components/returns/ReturnsScreen.css';
import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppLinkButton } from 'src/components/common/AppButton';
import { EmptyState } from 'src/components/common/EmptyState';
import { ReturnKindsTable } from 'src/components/returns/ReturnKindsTable';
import { ReturnsChart } from 'src/components/returns/ReturnsChart';
import { ReturnsHeadline } from 'src/components/returns/ReturnsHeadline';
import { ReturnYearDetail } from 'src/components/returns/ReturnYearDetail';
import { ReturnYearsTable } from 'src/components/returns/ReturnYearsTable';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { ScreenLayout } from 'src/components/shell/ScreenLayout';
import { useChecks } from 'src/contexts/ChecksContext';
import { useLedger } from 'src/contexts/LedgerContext';
import { useRemembered } from 'src/contexts/ScreenMemoryContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { DateUtils } from 'src/framework/utils/DateUtils';
import { deriveHoldings, walkPositions } from 'src/logic/investments/Holdings';
import { MONEY_SCALES, narrowFromWorkingScale } from 'src/logic/money/Money';
import { derivePortfolioBalances } from 'src/logic/portfolio/NetWorth';
import { derivePortfolioReturns, type ReturnYear } from 'src/logic/portfolio/Returns';

// The year the screen opens on: the most recent complete one, or the current one while there is none
const defaultYear = (years: readonly ReturnYear[]): number => {
	const complete = years.filter((year) => {
		return !year.partial;
	});

	return (complete.length > 0 ? complete[complete.length - 1] : years[years.length - 1]).year;
};

/**
 * How well the money was kept ([§16]).
 *
 * **Portfolio says what the money is and this screen says how well it did**: every figure on it is [§11.9]'s, measured on four
 * kinds of money, year by year and over the life of the file. **It reads and never writes** — no tab, no form, no link out of a
 * figure. Its one choice is which year is shown in detail, which is what the screen is found showing and so is remembered.
 *
 * **The year can be chosen from the chart or from the table**, and the two follow each other: pointing at a bar lights its row,
 * and clicking either selects the year. The table's control is a real button, which is what the keyboard reaches.
 * @returns The screen.
 */
export const ReturnsScreen = (): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const { document } = useLedger();
	const { failingCount } = useChecks();

	const today = DateUtils.toStandardYearMonthDay(DateUtils.startOfToday());

	// Undefined until a year is chosen, so that the screen keeps opening on the default as years go by
	const [ rememberedYear, setRememberedYear ] = useRemembered<number | undefined>('returns', 'year', undefined);
	const [ pointedYear, setPointedYear ] = useState<number | undefined>(undefined);

	const measured = useMemo(() => {
		if(!document) {
			return undefined;
		}

		const walk = walkPositions(document.trades);
		const returns = derivePortfolioReturns({ document, walk, today });

		if(!returns) {
			return undefined;
		}

		const balances = derivePortfolioBalances({ document, holdings: deriveHoldings({ document, walk, translator }) });

		return {
			returns,
			notTakenOff: narrowFromWorkingScale(balances.grossNetWorth - balances.figures.netWorth, MONEY_SCALES.amount)
		};
	}, [ document, translator, today ]);

	if(!document || !measured || document.accounts.length === 0) {
		return (
			<ScreenLayout title={t('screens.returns')}>
				<EmptyState message={t('emptyState.returns')}>
					<AppLinkButton to={APP_ROUTES.accounts} variant='primary'>{t('emptyState.goToAccounts')}</AppLinkButton>
				</EmptyState>
			</ScreenLayout>
		);
	}

	const { returns, notTakenOff } = measured;

	const selected = returns.years.find((year) => {
		return year.year === rememberedYear;
	}) ?? returns.years.find((year) => {
		return year.year === defaultYear(returns.years);
	});

	const newestFirst = [ ...returns.years ].reverse();

	return (
		<ScreenLayout title={t('screens.returns')}>
			{failingCount > 0 && (
				<div className='returns-screen-banner' role='status'>
					<p>{t('returns.failingChecks', { count: failingCount })}</p>
					<Link className='returns-screen-link' to={APP_ROUTES.checks}>{t('returns.reviewChecks')}</Link>
				</div>
			)}

			<ReturnsHeadline returns={returns} notTakenOff={notTakenOff}/>
			<ReturnKindsTable returns={returns}/>

			{selected && (
				<>
					<ReturnsChart
						years={returns.years}
						selectedYear={selected.year}
						onSelect={setRememberedYear}
						onPoint={setPointedYear}/>
					<ReturnYearsTable
						years={newestFirst}
						kinds={returns.kinds}
						selectedYear={selected.year}
						pointedYear={pointedYear}
						onSelect={setRememberedYear}/>
					<ReturnYearDetail year={selected} kinds={returns.kinds}/>
				</>
			)}
		</ScreenLayout>
	);
};
