import { category, type CategoryId } from './categories';
import type { GlyphStyle } from './category-glyphs';
import { t } from './i18n';
import type { IconSetId } from './prefs';
import type { Theme } from './theme';

/** Chip sizes that show a category: icon set cards, expense and category rows, the Add expense picker. */
export type ChipSize = 28 | 38 | 52;

/** A chip's background and the icon colour on it. */
export type Paint = { bg: string; fg: string };

type Pair = readonly [light: string, dark: string];
type Scheme = { dark: boolean; theme: Theme };

type Tone = {
  /** Viet Craft colour: solid chips, share bars and the picked chip of the three new sets. */
  viet: Pair;
  /** Icon colour on a solid Viet Craft chip, the same in light and dark. */
  on: string;
  /** Soft set: chip background and icon colour. */
  wash: Pair;
  ink: Pair;
};

// Computed from the design tokens; keep the values as they are.
const tones: Record<CategoryId, Tone> = {
  food: { viet: ['#C54730', '#DF5C53'], on: '#FFFFFF', wash: ['#FFE7E0', '#442320'], ink: ['#C54730', '#DF5C53'] },
  coffee: { viet: ['#7B4104', '#925A20'], on: '#FFFFFF', wash: ['#FFEADB', '#3C2919'], ink: ['#7B4104', '#A86E37'] },
  transport: { viet: ['#397DE0', '#5394FA'], on: '#FFFFFF', wash: ['#E0F0FF', '#1E2E47'], ink: ['#397DE0', '#5394FA'] },
  shopping: { viet: ['#D962A2', '#AC3D86'], on: '#FFFFFF', wash: ['#FFE5F2', '#3F2334'], ink: ['#CF5999', '#C05098'] },
  home: { viet: ['#237B02', '#558E00'], on: '#FFFFFF', wash: ['#E3F5DF', '#243318'], ink: ['#237B02', '#558E00'] },
  bills: { viet: ['#3A43AB', '#5864AB'], on: '#FFFFFF', wash: ['#E7EDFF', '#272C43'], ink: ['#3A43AB', '#6976BE'] },
  health: { viet: ['#06958E', '#04A2A1'], on: '#FFFFFF', wash: ['#D8F6F3', '#0F3434'], ink: ['#06958E', '#04A2A1'] },
  // Yellow is too light for a white icon, so this chip takes dark brown.
  fun: { viet: ['#E8A847', '#CA9400'], on: '#2B1D00', wash: ['#FDECD5', '#3A2B0D'], ink: ['#B37600', '#CA9400'] },
  learn: { viet: ['#885892', '#C07AD0'], on: '#FFFFFF', wash: ['#F8E8FC', '#39253D'], ink: ['#885892', '#C07AD0'] },
  other: { viet: ['#857F79', '#8E8881'], on: '#FFFFFF', wash: ['#F0EEEC', '#2F2D2B'], ink: ['#857F79', '#8E8881'] },
};

const shade = (pair: Pair, dark: boolean) => pair[dark ? 1 : 0];
const viet = (id: CategoryId, { dark }: Scheme) => shade(tones[id].viet, dark);
const solid = (id: CategoryId, scheme: Scheme): Paint => ({ bg: viet(id, scheme), fg: tones[id].on });

type IconSet = {
  name: string;
  sub: string;
  /** Extracted glyphs that draw the set; null keeps the SF Symbols and Material Symbols. */
  glyphs: GlyphStyle | null;
  /** Glyph size inside each chip: 28 is the 38 size scaled by 28/38, 52 comes straight from the design. */
  sizes: Record<ChipSize, number>;
  chip: (id: CategoryId, scheme: Scheme) => Paint;
  /** Share bar on Home. */
  bar: (id: CategoryId, scheme: Scheme) => string;
  /** Picked chip in Add expense. */
  picked: (id: CategoryId, scheme: Scheme) => Paint;
};

const phosphor: Record<ChipSize, number> = { 28: 16, 38: 22, 52: 26 };

export const iconSets: Record<IconSetId, IconSet> = {
  def: {
    name: t.setDefault,
    sub: t.setDefaultSub,
    glyphs: null,
    sizes: { 28: 13, 38: 18, 52: 22 },
    chip: (id) => {
      const { color } = category(id);
      return { bg: `${color}22`, fg: color };
    },
    bar: (id) => category(id).color,
    picked: (id) => ({ bg: category(id).color, fg: '#fff' }),
  },
  viet: {
    name: t.setViet,
    sub: t.setVietSub,
    glyphs: 'fill',
    sizes: phosphor,
    chip: solid,
    bar: viet,
    picked: solid,
  },
  soft: {
    name: t.setSoft,
    sub: t.setSoftSub,
    glyphs: 'duo',
    sizes: phosphor,
    chip: (id, { dark }) => ({ bg: shade(tones[id].wash, dark), fg: shade(tones[id].ink, dark) }),
    bar: viet,
    picked: solid,
  },
  emoji: {
    name: t.setEmoji,
    sub: t.setEmojiSub,
    glyphs: 'emoji',
    sizes: { 28: 18, 38: 24, 52: 30 },
    // Emoji keep their own colours, so the icon colour is never used.
    chip: (_id, { theme }) => ({ bg: theme.fill, fg: theme.text }),
    bar: viet,
    picked: (id, scheme) => ({ bg: viet(id, scheme), fg: scheme.theme.text }),
  },
};

// The keys of a Record<IconSetId, …> are exactly the set ids, in the order the Icon sets page lists them.
export const iconSetIds = Object.keys(iconSets) as IconSetId[];

/** How categories look in one set and colour scheme. */
export type CategoryLook = {
  set: IconSetId;
  chip: (id: CategoryId) => string;
  glyph: (id: CategoryId) => string;
  bar: (id: CategoryId) => string;
  pick: (id: CategoryId, active: boolean) => Paint;
  /** Glyph size inside a chip of this size. */
  size: (chip: ChipSize) => number;
};

export function categoryLook(set: IconSetId, dark: boolean, theme: Theme): CategoryLook {
  const rules = iconSets[set];
  const scheme = { dark, theme };
  return {
    set,
    chip: (id) => rules.chip(id, scheme).bg,
    glyph: (id) => rules.chip(id, scheme).fg,
    bar: (id) => rules.bar(id, scheme),
    // Every set shows an unpicked category the same way: a gray chip with a dim icon.
    pick: (id, active) => (active ? rules.picked(id, scheme) : { bg: theme.fill, fg: theme.dim }),
    size: (chip) => rules.sizes[chip],
  };
}
