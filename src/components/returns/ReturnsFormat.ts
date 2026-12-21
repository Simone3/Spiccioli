import type { SpiccioliTranslator } from 'src/i18n/Translations';
import type { ReturnYear } from 'src/logic/portfolio/Returns';
import type { IsoDate } from 'src/types/LedgerTypes';

/**
 * How the Returns screen names a month and a year, which the chart and the table must write the same way.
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
 * The month and year the file starts in, which is what the headline is measured since, and whether its rate is a yearly one.
 * @param translator The translator.
 * @param date The file's first day.
 * @param annualised Whether the headline is annualised, which it is once the file has a year behind it.
 * @returns *since March 2016*, or *since March 2026 · not annualised*.
 */
export const sinceLabel = (translator: SpiccioliTranslator, date: IsoDate, annualised: boolean): string => {
	const { t } = translator;
	const values = { month: t(`returns.monthsLong.${monthKeyOf(date)}`), year: date.slice(0, 4) };

	return annualised ? t('returns.since', values) : t('returns.sinceShort', values);
};

/**
 * What a year is called on the chart and in the table.
 * @param translator The translator.
 * @param year The year.
 * @returns Its number, or its number and the months it covers.
 */
export const yearLabel = (translator: SpiccioliTranslator, year: ReturnYear): string => {
	const { t } = translator;

	if(!year.partial) {
		return String(year.year);
	}

	const boundary = (date: IsoDate, isEdge: boolean): string => {
		const month = t(`returns.monthsShort.${monthKeyOf(date)}`);

		return isEdge ? month : t('returns.monthDay', { month, day: String(dayOf(date)) });
	};

	return t('returns.partialYear', {
		year: String(year.year),
		from: boundary(year.firstDay, dayOf(year.firstDay) === 1),
		to: boundary(year.lastDay, isLastDayOfMonth(year.lastDay))
	});
};
