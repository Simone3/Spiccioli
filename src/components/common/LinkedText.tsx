import 'src/components/common/LinkedText.css';
import { useMemo, type MouseEvent, type ReactElement } from 'react';
import { splitAtWebAddresses } from 'src/logic/format/WebAddresses';

/**
 * A text the user wrote, with the web addresses in it as links that open in their own browser.
 *
 * **The window itself never follows one.** Every way of pressing the link is answered here and handed to the main process, the
 * middle button included, which would otherwise ask for a second window. It cannot be dragged, so that it can be selected.
 */

export interface LinkedTextProps {
	text: string;
}

/**
 * The text.
 * @param props The text's props.
 * @param props.text What the user wrote.
 * @returns The text, with its addresses as links.
 */
export const LinkedText = ({ text }: LinkedTextProps): ReactElement => {
	const segments = useMemo(() => {
		return splitAtWebAddresses(text);
	}, [ text ]);

	const open = (event: MouseEvent, address: string): void => {
		event.preventDefault();
		void window.spiccioliExternalLinks.open(address);
	};

	return (
		<>
			{segments.map(({ text: written, address }, index) => {
				if(address === undefined) {
					return written;
				}

				return (
					<a
						key={index}
						className='linked-text-link'
						href={address}
						draggable={false}
						onClick={(event) => {
							open(event, address);
						}}
						onAuxClick={(event) => {
							if(event.button === 1) {
								open(event, address);
							}
						}}>
						{written}
					</a>
				);
			})}
		</>
	);
};
