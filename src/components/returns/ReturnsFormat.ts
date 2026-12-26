import type { BarChartPoint } from 'src/components/common/BarChart';
import type { SpiccioliTranslator } from 'src/i18n/Translations';
import type { Formatter } from 'src/logic/format/Formatter';
import type { PriceGaps, ReturnYear, WindowReturns } from 'src/logic/portfolio/Returns';
import type { IsoDate } from 'src/types/LedgerTypes';

/**
 * How the Returns screen names a month and a year, which the chart and the table must write the same way, and how it words what a
 * year was valued without.
 *
 * **A year the file covers whole is its number**; the first year and the current one are labelled with the months they cover —
 * *2026 · Jan – Dec 21* — so a partial year reads as one wherever it appears. A boundary that falls on the edge of its month is
 * written as the month alone, and any other as the month and the day.
 */

const MONTH_KEYS = [ 'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec' ] as const;

type MonthKey = typeof MONTH_KEYS[number];

const monthKeyOf = (date: IsoDate): MonthKey => {
	return MONTH_KEYS[Number(date.slice(5, 7)) - 1];
};

const dayOf = (date: IsoDate): number => {
	return Number(date.slice(8, 10));
};

// The last day of a stored day's month, which is where a period that ends on it ends on the month alone
const isLastDayOfMonth = (date: IsoDate): boolean => {
	const year = Number(date.slice(0, 4));
	const month = Number(date.slice(5, 7));

	return dayOf(date) === new Date(Date.UTC(year, month, 0)).getUTCDate();
};

/**
 * What the headline is measured since, and whether its rate is a yearly one: the month and year the file starts in, or the day a
 * window shorter than the file starts on.
 * @param translator The translator.
 * @param formatter The formatter, which writes the day.
 * @param returns The window's returns.
 * @returns *since March 2016*, *since 26/12/2021*, or *since March 2026 · not annualised*.
 */
export const sinceLabel = (translator: SpiccioliTranslator, formatter: Formatter, returns: WindowReturns): string => {
	const { t } = translator;
	const { since, wholeFile, total } = returns;
	const start = wholeFile ?
		t('returns.sinceMonth', { month: t(`returns.monthsLong.${monthKeyOf(since)}`), year: since.slice(0, 4) }) :
		formatter.storedDate(since);

	return total.annualised ? t('returns.since', { start }) : t('returns.sinceShort', { start });
};

// The months a partial year covers, which is *Jan – Dec 21*
const monthsCovered = (translator: SpiccioliTranslator, year: ReturnYear): string => {
	const { t } = translator;

	const boundary = (date: IsoDate, isEdge: boolean): string => {
		const month = t(`returns.monthsShort.${monthKeyOf(date)}`);

		return isEdge ? month : t('returns.monthDay', { month, day: String(dayOf(date)) });
	};

	return t('returns.partialYearMonths', {
		from: boundary(year.firstDay, dayOf(year.firstDay) === 1),
		to: boundary(year.lastDay, isLastDayOfMonth(year.lastDay))
	});
};

/**
 * What a year is called on the charts and in the table.
 * @param translator The translator.
 * @param year The year.
 * @returns Its number, or its number and the months it covers.
 */
export const yearLabel = (translator: SpiccioliTranslator, year: ReturnYear): string => {
	return year.partial ?
		translator.t('returns.partialYear', { year: String(year.year), months: monthsCovered(translator, year) }) :
		String(year.year);
};

/**
 * What a year is called under its bar, where a partial one takes a second line for its months rather than its neighbours' room.
 * @param translator The translator.
 * @param year The year.
 * @returns The year's name, and the two lines of it where it has two.
 */
export const yearBarLabel = (translator: SpiccioliTranslator, year: ReturnYear): Pick<BarChartPoint, 'label' | 'axisLabel'> => {
	const label = yearLabel(translator, year);

	return year.partial ? { label, axisLabel: { name: String(year.year), detail: monthsCovered(translator, year) } } : { label };
};

// One line for each problem one end of a period has: what was carried at cost there, and what at an old price
const priceGapLines = (
	translator: SpiccioliTranslator,
	formatter: Formatter,
	gaps: PriceGaps | undefined,
	end: 'start' | 'end',
	priceStalenessDays: number
): string[] => {
	const { t, formatList } = translator;

	if(!gaps) {
		return [];
	}

	const date = formatter.storedDate(gaps.day);
	const lines: string[] = [];

	if(gaps.atCost.length > 0) {
		lines.push(t(`returns.priceGaps.${end}AtCost`, {
			date,
			securities: formatList(gaps.atCost.map((security) => {
				return security.ticker;
			}))
		}));
	}

	if(gaps.stale.length > 0) {
		lines.push(t(`returns.priceGaps.${end}Stale`, {
			date,
			count: priceStalenessDays,
			securities: formatList(gaps.stale.map(({ security, pricedOn }) => {
				return t('returns.priceGaps.staleSecurity', { ticker: security.ticker, date: formatter.storedDate(pricedOn) });
			}))
		}));
	}

	return lines;
};

/**
 * What is wrong with a year valued without a recent price, and which securities are behind it.
 *
 * **One paragraph for each problem the year has and none for a problem it has not**, after a first one saying what they mean for the
 * year's figures. It is one string, being the name of the control that carries it as well as the words drawn beside it.
 * @param translator The translator.
 * @param formatter The formatter, which writes the days.
 * @param year The year.
 * @param priceStalenessDays How old a price may be before the value it gives is marked.
 * @returns The note, or undefined where both ends of the year were valued at recent prices.
 */
export const priceGapsNote = (
	translator: SpiccioliTranslator,
	formatter: Formatter,
	year: ReturnYear,
	priceStalenessDays: number
): string | undefined => {
	const lines = [
		...priceGapLines(translator, formatter, year.startGaps, 'start', priceStalenessDays),
		...priceGapLines(translator, formatter, year.endGaps, 'end', priceStalenessDays)
	];

	return lines.length === 0 ? undefined : [ translator.t('returns.priceGaps.yearMeaning'), ...lines ].join('\n\n');
};

/**
 * What is wrong with a window whose first day was valued without a recent price, in the words a year's note has.
 * @param translator The translator.
 * @param formatter The formatter, which writes the days.
 * @param returns The window's returns.
 * @param priceStalenessDays How old a price may be before the value it gives is marked.
 * @returns The note, or undefined where the window started on recent prices or on nothing at all.
 */
export const windowGapsNote = (
	translator: SpiccioliTranslator,
	formatter: Formatter,
	returns: WindowReturns,
	priceStalenessDays: number
): string | undefined => {
	const lines = priceGapLines(translator, formatter, returns.startGaps, 'start', priceStalenessDays);

	return lines.length === 0 ? undefined : [ translator.t('returns.priceGaps.windowMeaning'), ...lines ].join('\n\n');
};
