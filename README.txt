MATH-TUG: A Game-Based Learning Tool for Grade 6 Mathematics
"Think Fast. Pull Together."

PAANO BUKSAN (quick start)
1. I-extract (unzip) muna ang buong folder.
2. I-double-click ang MATH-TUG.html  (o index.html).
3. Bubukas ito sa Chrome o Edge. Hindi kailangan ng internet o installation.

HOW TO RUN OFFLINE
- MATH-TUG.html  is the whole game in ONE file. Easiest to copy to a USB drive.
- index.html     is the same game using the separate source files (keep the
                 css, js and assets folders beside it).
- For a projector, press F11, or use Settings > Enter fullscreen.

IMPORTANT FOR YOUR RESEARCH DATA
- Records are saved in the browser of ONE computer. They are not inside the
  game file. Another computer or browser starts empty.
- Always open the game with the same file, in the same browser, from the same
  folder. Do not use a private/incognito window.
- Clearing browser data deletes the records. Use Export CSV after every class.
- The access PIN only discourages casual access. It is NOT real security.
- A match is saved when it ends. Closing the page mid-match loses that match.

CONTROLS
- Mouse or touch: tap a choice, or use the on-screen keypad.
- Keyboard, multiple choice:  Green 1 2 3 4     Yellow 7 8 9 0
- Keyboard, typed answers (1 vs 1):
      Green:  number row, Space = submit, Backspace = delete
      Yellow: numpad, Numpad Enter = submit, Numpad minus = delete
  No numpad? Choose "Multiple choice only" on the setup screen.
- Team vs Team: number keys, Enter = submit.
- P or Esc = pause.

GAME RULES AS BUILT (check these against your lesson plan)
- Score = total rope steps a team has pulled, including combo bonuses.
- Easy 1 step, Average 2, Difficult 3. Every 3rd correct answer in a row: +1.
- The match ends as soon as a team reaches notch 5. With Difficult questions
  that can take only 2 correct answers, so a match may be much shorter than
  the 5 or 10 minute timer.
- Progressive: questions 1-3 Easy, 4-6 Average, 7 onward Difficult (it also
  rises as match time passes).
- 1 vs 1: a wrong answer locks that player for 3 seconds, then they may retry.
  Each retry is logged separately ("Attempt No" in the CSV) and counts toward
  accuracy. A question nobody solves expires after 60 seconds (added rule).
- Team vs Team: 20 seconds per turn (first 15 labelled for discussion), then a
  20-second steal for the other team. A timeout counts as incorrect.
- Sudden Death: one attempt per side. If nobody answers, the teacher awards the
  win, declares a draw, or asks another question.
- Manual "End Match": the team ahead on the rope wins; a tie is a draw.

QUESTION BANK
- 135 questions: 5 lesson stages x 3 difficulties x 3 competencies x 3.
- The answer keys were re-solved independently, but a mathematics teacher
  should still validate the items before you use them as a research instrument.
- Check these two against your curriculum guide, since they need a simple
  square root: DI-H-C1-01 and FI-H-C1-01.
- To edit questions, open js/questions_db.js (instructions at the top). Test
  with index.html. To rebuild MATH-TUG.html (needs Python):
      python tools/build-single-file.py

PROJECT STRUCTURE
index.html                 Screens
css/theme.css, fonts.css   Look and layout, embedded fonts
js/app.js                  Start-up, navigation, application state
js/game_engine.js          Match rules and scoring
js/questions_db.js         Questions, answer keys, explanations
js/analytics_logger.js     Statistics, filters, CSV export
js/timer_controller.js     Match, turn and penalty timers
js/rope_controller.js      Rope position and movement
js/ui_controller.js        What is drawn on screen
js/storage_manager.js      Saving records and settings
js/diagrams.js, art.js     SVG diagrams and cartoon artwork
js/audio_controller.js     Sound and music
assets/                    Images, sounds, font licences
tests/run-tests.js         Rule tests for developers (node tests/run-tests.js)

Tested in Chromium (the engine behind Chrome and Edge), offline. Not yet tried
on a real Windows PC, projector or touch screen: do one trial run before class.
