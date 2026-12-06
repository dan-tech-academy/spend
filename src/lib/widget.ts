import type { UpdateWidgets } from './widget-data';

/** No Home Screen widget on this platform; it exists so callers import widgets without a platform check. */
export const updateWidgets: UpdateWidgets = async () => {};
