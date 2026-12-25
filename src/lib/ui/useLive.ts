import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * False until the page's scripts run. A page is drawn before that, and a click
 * or typing in the gap would be lost without a word, so forms wait for it.
 */
export const useLive = () => useSyncExternalStore(never, () => true, () => false);
