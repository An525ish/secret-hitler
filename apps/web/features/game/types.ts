/**
 * Opens a HUD sheet from outside it. The sheet keeps its open state to itself, so opening it
 * re-renders only the sheet, never the stage that holds the trigger.
 */
export type Opener = { open: () => void };
