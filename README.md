# Meal plan

A personal meal planner that runs in a web browser and installs to a phone's Home Screen.

- `index.html`: the app
- `feed.json`: Woolworths prices and swaps shown in the shopping list
- `sw.js`: offline use and background updates

People's details stay on their own device. Nothing personal is stored here.

- `engine-7/`: a separate 3D firefighting game, all in one file
- `fireground/`: a separate app, a structural command trainer. Its training text and GARS defaults are in `fireground/content.js`, and the marking tool is in `fireground/marking.js`
  Doctrine notes are in `fireground/doctrine.js`. PDFs in `fireground/docs/` are unaltered and © State of Queensland, under the CC BY 4.0 or CC BY-ND 4.0 licence stated in each (TacD 05.09.00, 15.01.00 and 18.01.00 state no licence)

The Turnout tab and its PDF writer are in `fireground/turnout.js`; the call types and their wording are `CALLS` in `fireground/content.js`. Audio marking is optional: `wordback.js` listens from start to stop and reads the words, and `audio.js` holds the rules for each criterion. `photo.js` draws smoke and fire into a photo on the device and always adds a training label.

`fireground/library.json` holds the full wording of 21 documents and `marking-full.js` the full marking descriptors. Guides whose notices prohibit copying are not in this repository; the app loads them from a private file kept on the user's device.

- `bars/`: Top Shelf, a separate guide to wine and cocktail bars. `venues.json` holds the bars, parking and stops, and `feed.json` holds the regular updates
