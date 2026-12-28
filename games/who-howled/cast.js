'use strict';
/* Who Howled: the villagers. nerve = how quickly they speak up, nose = how well they read people. */
const FOLK = [
  { name: 'Otto', job: 'Baker', nerve: 1.1, nose: .36, coat: '#e8dcc0', apron: '#ffffff', door: '#3f6b4a', hat: 'chef', hatc: '#f4ead2', mous: 1, hair: '#7a4a24', wide: 1.14, skin: '#f0b78a' },
  { name: 'Greta', job: 'Grandmother', nerve: 1.3, nose: .5, coat: '#6b3f6e', scarf: '#d9a441', door: '#8c3b56', locks: 'bun', hair: '#d8d2c6', glass: 1, skin: '#e8b893', brow: .12 },
  { name: 'Bruno', job: 'Butcher', nerve: 1.4, nose: .32, coat: '#a8372a', apron: '#ead9b2', door: '#7a2a22', locks: 'side', hair: '#2a1a12', beard: 1, mous: 1, wide: 1.2, skin: '#dc9468', brow: .34 },
  { name: 'Vera', job: 'Widow, three times', nerve: .9, nose: .44, coat: '#26222c', door: '#4a3a66', hat: 'veil', hatc: '#26222c', hair: '#26222c', skin: '#f0cdb0', brow: -.3 },
  { name: 'Pim', job: 'Postman', nerve: 1.35, nose: .4, coat: '#2f5d96', door: '#2f5d96', hat: 'cap', hatc: '#2f5d96', locks: 'side', hair: '#c8702e', skin: '#f2bf98', snout: [.05, .06, .2] },
  { name: 'Lotte', job: 'Goatherd', nerve: .8, nose: .34, coat: '#4f8a4a', apron: '#f4ead2', door: '#c98a2e', locks: 'braid', hair: '#e0a83e', skin: '#f6c6a0', brow: -.25 },
  { name: 'Klaus', job: 'Mayor', nerve: 1.2, nose: .32, coat: '#23493f', scarf: '#d9a441', door: '#23493f', hat: 'top', hatc: '#23262b', mous: 1, hair: '#b9b2a6', wide: 1.16, skin: '#e9a886' },
  { name: 'Finch', job: 'Schoolteacher', nerve: 1, nose: .5, coat: '#8a6a3a', door: '#6b7a3a', hat: 'bowler', hatc: '#4a3626', glass: 1, hair: '#4a3626', skin: '#eec3a0', snout: [.045, .1, .13] },
  { name: 'Sepp', job: 'Retired', nerve: .65, nose: .42, coat: '#5a6b3a', door: '#9c5a2a', hat: 'tyrol', hatc: '#4f6b3a', beard: 1, mous: 1, hair: '#efe8da', skin: '#e2a07c', snout: [.09, .09, .11], nosec: '#d9785a' },
  { name: 'Mina', job: 'Beekeeper', nerve: .95, nose: .38, coat: '#d9962e', door: '#d9962e', hat: 'kerch', hatc: '#c14f3a', hair: '#5a3420', skin: '#d79a70' },
];
const ME = { name: 'You', me: 1, coat: '#2c6f8a', scarf: '#d2381f', door: '#d2381f', locks: 'mop', hair: '#6b3f22', skin: '#f0c09a' };
