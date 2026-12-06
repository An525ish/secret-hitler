import { CARD, PolicyArtDefs, PolicyBackArt } from './PolicyArt';

const ID = 'lacquer-back';
const VIEW = `0 0 ${CARD.width} ${CARD.height}`;

/**
 * The policy card back for the room, as one symbol: the same lacquer back the cards draw (see
 * `PolicyBackArt`), so a face-down card on a desk matches the one in your hand. Put
 * `LacquerBackDefs` in the document once.
 */
export function LacquerBackDefs() {
  return (
    <svg aria-hidden="true" focusable="false" className="absolute size-0 overflow-hidden">
      <PolicyArtDefs p={ID} />
      <defs>
        <symbol id={ID} viewBox={VIEW}>
          <PolicyBackArt p={ID} detail="mini" />
        </symbol>
      </defs>
    </svg>
  );
}

/**
 * One face-down policy, 5 by 7, sized by `className`. `flat` stretches it to whatever box the
 * class gives, for a card seen lying on a desk.
 */
export function LacquerBack({ className, flat = false }: { className?: string; flat?: boolean }) {
  return (
    <svg
      viewBox={VIEW}
      preserveAspectRatio={flat ? 'none' : undefined}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <use href={`#${ID}`} />
    </svg>
  );
}
