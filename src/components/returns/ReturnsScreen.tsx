import 'src/components/returns/ReturnsScreen.css';
import { useMemo, useState, type ReactElement } from 'react';
import { AppLinkButton } from 'src/components/common/AppButton';
import { EmptyState } from 'src/components/common/EmptyState';
import { ReturnKindsTable } from 'src/components/returns/ReturnKindsTable';
import { ReturnRatesChart } from 'src/components/returns/ReturnRatesChart';
import { ReturnsChart } from 'src/components/returns/ReturnsChart';
import { ReturnsHeadline } from 'src/components/returns/ReturnsHeadline';
import { ReturnYearDetail } from 'src/components/returns/ReturnYearDetail';
import { ReturnYearsTable } from 'src/components/returns/ReturnYearsTable';
import { APP_ROUTES } from 'src/components/shell/AppRoutes';
import { ScreenLayout } from 'src/components/shell/ScreenLayout';
import { useLedger } from 'src/contexts/LedgerContext';
import { usePreferences } from 'src/contexts/PreferencesContext';
import { useRemembered } from 'src/contexts/ScreenMemoryContext';
import { useTranslator } from 'src/i18n/TranslationContext';
import { DateUtils } from 'src/framework/utils/DateUtils';
import { walkPositions } from 'src/logic/investments/Holdings';
import { derivePortfolioReturns, type ReturnWindow } from 'src/logic/portfolio/Returns';

/**
 * How well the money was kept ([§16]).
 *
 * **Portfolio says what the money is and this screen says how well it did**: every figure on it is [§11.9]'s, measured on four
 * kinds of money, year by year and over the life of the file or its last years. **It reads and never writes** — no tab, no form,
 * no link out of a figure. Its two choices are the window the headline and the kinds are measured over and the year shown in
 * detail, which are what the screen is found showing and so are remembered.
 *
 * **The year can be chosen from either chart or from the table**, and the three follow each other: pointing at a bar lights its row,
 * and clicking either selects the year. The table's control is a real button, which is what the keyboard reaches.
 * @returns The screen.
 */
export const ReturnsScreen = (): ReactElement => {
	const translator = useTranslator();
	const { t } = translator;
	const { document } = useLedger();
	const { preferences } = usePreferences();
	const { priceStalenessDays } = preferences;

	const today = DateUtils.toStandardYearMonthDay(DateUtils.startOfToday());

	const [ window, setWindow ] = useRemembered<ReturnWindow>('returns', 'window', 'all');

	// Undefined until a year is chosen, so that the screen keeps opening on the current one as years go by
	const [ rememberedYear, setRememberedYear ] = useRemembered<number | undefined>('returns', 'year', undefined);
	const [ pointedYear, setPointedYear ] = useState<number | undefined>(undefined);

	const returns = useMemo(() => {
		return document ? derivePortfolioReturns({ document, walk: walkPositions(document.trades), today, priceStalenessDays }) : undefined;
	}, [ document, today, priceStalenessDays ]);

	if(!document || !returns || document.accounts.length === 0) {
		return (
			<ScreenLayout title={t('screens.returns')}>
				<EmptyState message={t('emptyState.returns')}>
					<AppLinkButton to={APP_ROUTES.accounts} variant='primary'>{t('emptyState.goToAccounts')}</AppLinkButton>
				</EmptyState>
			</ScreenLayout>
		);
	}

	const selected = returns.years.find((year) => {
		return year.year === rememberedYear;
	}) ?? returns.years[returns.years.length - 1];

	const newestFirst = [ ...returns.years ].reverse();

	return (
		<ScreenLayout title={t('screens.returns')}>
			<ReturnsHeadline
				returns={returns.windows[window]}
				omittedPositions={returns.omittedPositions}
				priceStalenessDays={priceStalenessDays}
				window={window}
				onWindowChange={setWindow}/>
			<ReturnKindsTable
				returns={returns.windows[window]}
				kinds={returns.kinds}
				window={window}
				onWindowChange={setWindow}/>
			<div className='returns-screen-charts'>
				<ReturnsChart
					years={returns.years}
					selectedYear={selected.year}
					onSelect={setRememberedYear}
					onPoint={setPointedYear}/>
				<ReturnRatesChart
					years={returns.years}
					selectedYear={selected.year}
					onSelect={setRememberedYear}
					onPoint={setPointedYear}/>
			</div>
			<ReturnYearsTable
				years={newestFirst}
				kinds={returns.kinds}
				selectedYear={selected.year}
				pointedYear={pointedYear}
				priceStalenessDays={priceStalenessDays}
				onSelect={setRememberedYear}/>
			<ReturnYearDetail year={selected} kinds={returns.kinds}/>
		</ScreenLayout>
	);
};
