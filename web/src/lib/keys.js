// Keys held with Alt, Ctrl or Cmd belong to the browser: Back, page zoom and so on.
export const isShortcut = (event) => event.altKey || event.ctrlKey || event.metaKey;
