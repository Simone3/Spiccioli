import type { ReactElement } from 'react';
import { SegmentedControl, type SegmentedControlOption } from 'src/components/common/SegmentedControl';
import { useTranslator } from 'src/i18n/TranslationContext';
import { RETURN_WINDOWS, type ReturnWindow } from 'src/logic/portfolio/Returns';

/**
 * The window the headline and the four kinds of money are measured over ([§16.1]).
 *
 * **It is drawn on each of the two cards it governs** rather than once above them, so that it is always beside the figures it
 * changes, and moving either moves both. **Unlike the windows of the charts it changes the figures** and not how many are drawn.
 */

export interface ReturnWindowSwitchProps {
	window: ReturnWindow;
	onChange: (window: ReturnWindow) => void;
}

/**
 * The switch.
 * @param props The switch's props.
 * @param props.window The window being measured.
 * @param props.onChange What choosing another does.
 * @returns The switch.
 */
export const ReturnWindowSwitch = ({ window, onChange }: ReturnWindowSwitchProps): ReactElement => {
	const { t } = useTranslator();

	const options: readonly SegmentedControlOption<ReturnWindow>[] = RETURN_WINDOWS.map((option) => {
		return { key: option, label: t(`returns.window.${option}`) };
	});

	return <SegmentedControl options={options} value={window} label={t('returns.window.label')} onChange={onChange}/>;
};
