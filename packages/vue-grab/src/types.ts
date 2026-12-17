export type Hotkey = KeyboardEvent["key"];

export interface Options {
  adapter?: { open: (text: string) => void };
  enabled?: boolean;
  /** Start outside a development build. Off by default; leave it off. */
  allowProduction?: boolean;
  hotkey?: Hotkey | Hotkey[];
  keyHoldDuration?: number;
  highlightColor?: string;
  labelTextColor?: string;
  showTagHint?: boolean;
  includeLocatorTag?: boolean;
  filter?: {
    ignoreSelectors?: string[];
    ignoreTags?: string[];
    skipCommonComponents?: boolean;
  };
}

export type SelectionBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};
