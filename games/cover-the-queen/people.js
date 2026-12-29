'use strict';
/* the five who play under the neem tree; err is how far off a flick can be, in radians */
const FOLK = [
  { name: 'Chintu', note: 'Nine years old. Flicks first, looks later.', err: .05, look: 7, pow: [1.5], bank: 0, hi: 'I get to go when you miss, right?', good: 'Did you see that? Did everyone see that?', bad: 'The board moved.', queen: 'I got the red one!', win: 'I won. I am telling my whole class.', lose: 'Again. Best of a hundred.' },
  { name: 'Meera', note: 'Never hurries, never fouls.', err: .024, look: 14, pow: [1.15, 1.4], bank: 0, hi: 'Let the tea cool first. Then we play.', good: 'Softly. It goes in by itself.', bad: 'My tea is getting cold.', queen: 'The queen comes to those who wait.', win: 'You hit too hard. Come tomorrow.', lose: 'Good hands. Have some tea.' },
  { name: 'Salim', note: 'Tailor. Goes off the far side if he can.', err: .015, look: 26, pow: [1.15, 1.45], bank: 1.15, hi: 'Straight lines are for beginners.', good: 'Off the frame, like a hem.', bad: 'Measured twice. Still missed.', queen: 'Red thread suits me.', win: 'I will sew you a flag to wave.', lose: 'You cut that very fine.' },
  { name: 'Mrs. D’Souza', note: 'Taught geometry for thirty-one years.', err: .0085, look: 30, pow: [1.12, 1.35], bank: .7, sure: 1, hi: 'Show your working, please.', good: 'Angle in, angle out.', bad: 'A rounding error.', queen: 'Queen covered. Full marks.', win: 'See me after the game.', lose: 'Correct. Ten out of ten.' },
  { name: 'Dada', note: 'Sixty years of Sundays at this board.', err: .0045, look: 40, pow: [1.1, 1.3, 1.6], bank: .9, sure: 1, hi: 'I made this board. Mind the left corner.', good: 'Hm.', bad: 'The radio distracted me.', queen: 'She always comes home.', win: 'Come next Sunday.', lose: 'At last. Somebody to play with.' },
];
