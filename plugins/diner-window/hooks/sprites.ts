// What's on the diner's tables and counter, and who's in it, as little pictures of letters:
// one letter a block (half a terminal cell), colored by INKS. Drawn twice, small for the strip
// above the prompt and larger for the welcome card.

import type { Season } from './shared/season'

/** A picture in letters, one string a row, every row as wide as the first. */
export type Sprite = readonly string[]

/** The set of pictures for one size of diner. */
export type Sprites = Record<'mug' | 'pie' | 'condiments' | 'burger' | 'shake' | 'urn' | 'dome' | 'stool' | 'hat' | 'guest' | 'waitress' | 'cook', Sprite>

/** The letters' colors. `f` and `v` are the pie's filling, set by the season; a `.` is empty. */
export const INKS: Record<string, number> = {
  W: 0xffffff, // china, aprons, paper
  w: 0xdcdce0, // china in shadow
  T: 0x2ab0a8, // the mugs' teal stripe
  C: 0xfff6e4, // whipped cream
  o: 0xe2a850, // crust
  O: 0xc08434, // crust in shadow
  r: 0xd42a30, // ketchup, cherries, the stools' vinyl
  R: 0xa01c26, // red in shadow
  y: 0xf0c430, // mustard, fries
  g: 0x5aa83a, // lettuce
  m: 0x6a3a20, // the patty
  b: 0xd89a50, // the bun
  p: 0xf7a8c0, // a strawberry shake
  L: 0xe8ecf2, // chrome
  M: 0xb2b8c2, // steel
  D: 0x5a606c, // steel in shadow
  k: 0x2a1a14, // coffee
  G: 0xc4e0e8, // glass
  s: 0xe8b898, // skin
  h: 0x5a3420, // hair
  H: 0x2e2a38, // the hat
  B: 0x8a3040, // its band
  P: 0xf083a4, // the waitress's uniform
  q: 0xd0607f, // it in shadow
  J: 0x3a4668, // a jacket, recolored for each guest
  j: 0x2a3450, // it in shadow
}

/** The pie of the season: key lime in spring, cherry in summer, pumpkin in autumn, chocolate in winter. */
export const FILLINGS: Record<Season, { face: number; shade: number }> = {
  spring: { face: 0xb8dc70, shade: 0x94bc50 },
  summer: { face: 0xd02a40, shade: 0x9c1a30 },
  autumn: { face: 0xe88230, shade: 0xc4641c },
  winter: { face: 0x74402a, shade: 0x54301e },
}

/** For the strip above the prompt. */
export const SMALL: Sprites = {
  mug: [
    'WWWW..',
    'TTTTWW',
    'WWWwW.',
    'wwwwww',
  ],
  pie: [
    '.....CC..',
    '...ooooo.',
    '.fffffvo.',
    'wWWWWWWWw',
  ],
  condiments: [
    '........',
    'r.y.LLL.',
    'r.y.LWWM',
    'R.y.LMMM',
  ],
  burger: [
    '.bbbb...',
    'gmmmmgyy',
    '.bbbb.yy',
    'rrrrrrrr',
  ],
  shake: [
    '.r.',
    'CCC',
    'ppp',
    '.p.',
    'MMM',
  ],
  urn: [
    'LMMMM',
    'MDDDM',
    'M.GGD',
    'M.kkD',
    'LMMMM',
  ],
  dome: [
    '...M...',
    '.GGGGG.',
    'GooooOG',
    'GfffvfG',
    'LMMMMMM',
  ],
  stool: [
    'rrrr',
    'RRRR',
    '.LD.',
    '.LD.',
    '.LD.',
  ],
  hat: [
    '..HHH..',
    '..BBB..',
    '.HHHHH.',
    '..sss..',
    '.JJJJJ.',
    'JJJJJJj',
    'JJJJJJj',
  ],
  guest: [
    '.......',
    '..hhh..',
    '..hhh..',
    '..sss..',
    '.JJJJJ.',
    'JJJJJJj',
    'JJJJJJj',
  ],
  waitress: [
    '..WW...',
    '.hhss..',
    '.hhss..',
    '.qPPW..',
    '.qPPPs.',
    '.qPPPkk',
    '.WWWW..',
  ],
  cook: [
    '.WW.',
    '.ss.',
    'WWWW',
  ],
}

/** For the welcome card. */
export const LARGE: Sprites = {
  mug: [
    'WWWWWW...',
    'WWWWWwWW.',
    'TTTTTT.W.',
    'WWWWWwWW.',
    '.WWWw....',
    'wWWWWWWWw',
  ],
  pie: [
    '.........CC...',
    '........CCCC..',
    '.....oooooooo.',
    '..ooffffffffo.',
    '.ffffvfffvffO.',
    '..OOOOOOOOOOO.',
    'wWWWWWWWWWWWWw',
  ],
  condiments: [
    '.............',
    'r..y...MM....',
    'rr.yy.LLLLLL.',
    'rR.yy.LWWWWM.',
    'WW.yy.LWWWWM.',
    'rR.yy.LMMMMM.',
    'RR.yy.DDDDDD.',
  ],
  burger: [
    '..bbbbbb...y.',
    '.bbbbbbbb.yyy',
    '.gggggggg.yyy',
    '.mmmmmmmm.rrr',
    '.bbbbbbbb.rRr',
    'wWWWWWWWWWWWw',
  ],
  shake: [
    '..r..',
    '.CCC.',
    'CCCCC',
    'Gpppp',
    'Gpppp',
    '.Gpp.',
    '..M..',
    '.LMM.',
  ],
  urn: [
    'LMMMMMMM',
    'LMMMMMMD',
    'MDDDDDDD',
    'MD.GG.DM',
    'MDGGGGWM',
    'MDkkkkWM',
    'MDkkkk.M',
    'LMMMMMMD',
  ],
  dome: [
    '.....M.....',
    '...GGGGG...',
    '.GGG.C.GGG.',
    'G.ooooooo.G',
    'GoffffffvoG',
    'GOOOOOOOOOG',
    'LMMMMMMMMMM',
  ],
  stool: [
    '.rrrrr.',
    'rrrrrrr',
    'LMMMMMD',
    '..LMD..',
    '..LMD..',
    '..LMD..',
    '.LMMMD.',
  ],
  hat: [
    '...HHHH...',
    '..HHHHHH..',
    '..BBBBBB..',
    'HHHHHHHHHH',
    '...ssss...',
    '...ssss...',
    '..JJJJJJ..',
    '.JJJJJJJj.',
    'JJJJJJJJJj',
    'JJJJJJJJJj',
    'JJJJJJJJJj',
  ],
  guest: [
    '..........',
    '..........',
    '...hhhh...',
    '..hhhhhh..',
    '..hhhhhh..',
    '...hsss...',
    '..JJJJJJ..',
    '.JJJJJJJj.',
    'JJJJJJJJJj',
    'JJJJJJJJJj',
    'JJJJJJJJJj',
  ],
  waitress: [
    '...WWWW....',
    '..hhhhhs...',
    '..hhhsss...',
    '..hhssss...',
    '...hsss....',
    '...qsPW....',
    '..qPPPPW...',
    '..qPPPPPss.',
    '..qPPPPP.G.',
    '..WWWWWWkkk',
    '..WWWWWWkkk',
  ],
  cook: [
    '.WWWW.',
    '.WWWW.',
    '.ssss.',
    '.ssss.',
    'WWWWWW',
    'WWWWWW',
  ],
}
