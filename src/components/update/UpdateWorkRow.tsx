import type { ReactElement, ReactNode } from 'react';
import { useTranslator } from 'src/i18n/TranslationContext';

/** One piece of work inside an open step: what it is, what it says, and the controls that do it. */

export interface UpdateWorkRowProps {

	// The number it is listed under, or how it came out. Undefined on a step whose work is a single piece.
	mark?: number | 'done' | 'mismatch';

	title: string;
	actions: ReactNode;
	children: ReactNode;
}

/**
 * A piece of work.
 * @param props The row's props.
 * @param props.mark The number it is listed under, or how it came out.
 * @param props.title What it is.
 * @param props.actions The controls that do it.
 * @param props.children What it says.
 * @returns The row.
 */
export const UpdateWorkRow = ({ mark, title, actions, children }: UpdateWorkRowProps): ReactElement => {
	const { t } = useTranslator();

	const renderMark = (): ReactElement => {
		if(mark === 'done' || mark === 'mismatch') {
			return (
				<span className={`update-screen-mark update-screen-mark-${mark}`} role='img' aria-label={t(`update.states.${mark}`)}>
					{mark === 'done' ? '✓' : '!'}
				</span>
			);
		}

		return <span className='update-screen-mark update-screen-mark-current'>{mark}</span>;
	};

	return (
		<div className='update-screen-work'>
			{renderMark()}
			<div className='update-screen-work-text'>
				<h3 className='update-screen-work-title'>{title}</h3>
				{children}
			</div>
			<div className='update-screen-work-actions'>{actions}</div>
		</div>
	);
};
