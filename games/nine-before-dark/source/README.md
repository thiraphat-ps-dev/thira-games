# Nine Before Dark: source

`sh build.sh` joins the parts into `../index.html`. There is no other build step.

| File | What it holds |
|---|---|
| `head.html` | Page, styles, English and Thai text |
| `a.js` | Renderer, noise, painted textures, shared shader code |
| `c.js` | The nine holes as data, and the light for every height of the sun |
| `w.js` | Baking a hole into height, normal and mask grids; ground and sea |
| `v.js` | Clouds, sky, grass, bushes, trees |
| `p.js` | The golfer, clubs, bag, ball and flag |
| `h0.js`, `h.js` | Tower, walls, bridge, sheep, boat, clubhouse, lighthouse, lanterns |
| `g.js` | Clubs, ball flight, bounce and roll, camera |
| `u.js` | Shadows, final image, sound, score card, the round, input |

Open the game with `#dev` to get the `D$` object for testing.
