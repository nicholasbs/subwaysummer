// NPCs: specs, schedules, dialog, gifts, hearts, dating.
(function () {
  'use strict';
  const P = (G.People = { defs: {} });
  const T = G.Time;
  const def = (id, o) => { P.defs[id] = Object.assign({ id, loves: [], likes: [], hates: [] }, o); };
  const dry = () => !G.Weather.precip();

  def('dev', {
    name: 'Dev', unknown: 'Guy with Drumsticks', dateable: true, pron: 'he',
    spec: { skin: '#c98e62', hair: '#2a2238', hairStyle: 'curly', top: '#d8473d', bottom: '#2a2238', shoes: '#f4f1e8', stache: '#2a2238', summerShorts: true, coat: '#3f6b4a' },
    sched(S, h, dow) {
      if (h < 10) return { map: 'apt_bushwick', spot: 'kitchen', dir: 'down' };
      if (h < 13) return { map: 'grind', spot: 'seat', dir: 'up', sit: true };
      if (h < 18.5) return { map: 'apt_bushwick', spot: 'drums', dir: 'down' };
      if (dow >= 3 && dow <= 5 && h >= 20) return { map: 'luckys', spot: 'stand', dir: 'up' };
      return { map: 'apt_bushwick', spot: 'couch', dir: 'down', sit: true };
    },
    loves: ['music', 'pizza'], likes: ['food', 'coffee', 'drink'], hates: ['fancy'],
    intro: ['YOOO. {name}! You made it! I\'m Dev. I\'m the one who posted the listing.', 'So: that\'s your room, the door mostly closes. Bathroom schedule is on the fridge. It\'s more of a suggestion.', 'I play drums but only between 2 and 6, and I put towels in the kick. I\'m in three bands. One of them is good.'],
    lines: [
      [0, 'Rent\'s due on the 1st. I Venmo the landlord, you pay me. He thinks Venmo is "the Facebook."'], [0, 'If the hot water goes out, bang the pipe twice. If it stays out, bang it three times and lower your expectations.'],
      [0, 'You learn the L first. Then you learn what to do when there IS no L. That\'s the real education.'], [0, 'Hassan at the bodega downstairs is the mayor of this block. Be nice to the cat.'],
      [2, 'Band practice got noise-complained again. By the guy who runs a nightclub. In his apartment.'], [2, 'I\'ve been here six years. Five more and I can say "I remember when this was all artists" and be right.'],
      [2, 'My band Sublet plays the venue on Wyckoff most Fridays. I\'ll put you on the list. The list is a napkin.'], [4, 'Okay real talk, you\'re the best roommate we\'ve had. The last guy kept a kombucha "mother" in the tub.'],
      [4, 'Sometimes I walk over the bridge at night just to look at it. All those windows. Everybody in there, trying.'], [6, 'I wrote a song about this apartment. It\'s called "No Closets." The bridge is just me yelling the rent.'],
      [6, 'You ever notice you stopped looking up at the buildings? That\'s when you live here. Kind of sad. Kind of great.'], [8, 'I used to think I\'d leave. Now I think — I don\'t know. It\'s different lately. Good different.'],
    ],
    ctx(S) { const w = G.Weather.current(); if (w === 'heat') return 'It\'s nine thousand degrees. I\'m sleeping on the fire escape. If I roll off, tell my bands I loved two of them.'; if (w === 'blizzard') return 'SNOW DAY. Nobody\'s going anywhere. I\'m making chili. It\'s mostly beans and optimism.'; if (S.rentLate) return 'Hey, so, uh. The rent thing. Landlord\'s asking. No stress. Some stress.'; return null; },
    fav: 'venue', dateLine: 'That was — I haven\'t had a night like that in a while. Usually I just load gear and eat a taco alone.',
  });
  def('mika', {
    name: 'Mika', unknown: 'Painter', pron: 'she',
    spec: { skin: '#f6d3b0', hair: '#3d6fd8', hairStyle: 'bob', top: '#2a2238', bottom: '#5a5d6a', shoes: '#d8473d', glasses: true, apron: '#c8c4ba', coat: '#8e5bc4' },
    sched(S, h, dow) {
      if (h < 9) return { map: 'apt_bushwick', spot: 'couch', dir: 'down', sit: true };
      if (dow >= 5 && h >= 12 && h < 18 && dry() && T.season(S.day) !== 'winter') return { map: 'union', spot: 'parkBench', dir: 'down' };
      if (h < 13 || h >= 19) return { map: 'apt_bushwick', spot: 'easel', dir: 'right' };
      return { map: 'apt_bushwick', spot: 'living', dir: 'down', wander: 20 };
    },
    loves: ['art', 'plant'], likes: ['coffee', 'flowers', 'book'], hates: ['tourist'],
    intro: ['Oh. You\'re the new one. I\'m Mika. I paint. Don\'t touch the easel and we\'ll be fine.', 'Dev will tell you there\'s a bathroom schedule. There is not. There is only war.', '...Welcome, though. Really. The first month is the hardest. Then it\'s the second month.'],
    lines: [
      [0, 'I\'m an art handler by day. I carry paintings worth more than this building and then come home to a futon.'], [0, 'The light in here is good from 3 to 3:40. I get a lot done in those forty minutes.'],
      [0, 'If you see a couch on the curb, check it for bedbugs before you get attached. I say this with love.'], [2, 'The Met is pay-what-you-wish if you live here. You live here. Go. Stand in the temple room until you feel small.'],
      [2, 'I had a show once. Group show. In a laundromat. Someone bought a piece! It was the laundromat owner. Still counts.'], [4, 'You\'ve got the walk now. Shoulders forward, eyes dead, heart full. Very New York.'],
      [4, 'I paint pigeons because nobody looks at them. They\'re iridescent, you know. Like oil on a puddle.'], [6, 'I\'m glad you answered Dev\'s weird listing. The apartment feels more like a home. Don\'t tell him I said "home."'],
      [6, 'When I moved here I cried on the G train every day for a month. Now I only cry on it recreationally.'],
    ],
    ctx(S) { if (S.houseplant.has && S.houseplant.stage >= 2) return 'Your plant looks happy. You\'re keeping something alive in this city. That\'s not nothing.'; if (T.season(S.day) === 'fall') return 'October light. Everything\'s gold for an hour and then it\'s dark and you want soup.'; return null; },
  });
  def('hassan', {
    name: 'Hassan', unknown: 'Bodega Guy', pron: 'he',
    spec: { skin: '#c98e62', hair: '#2a2238', hairStyle: 'short', top: '#3fa652', bottom: '#3a4a68', beard: '#2a2238', indoor: true },
    sched() { return { map: 'bodega', spot: 'hassan', dir: 'down' }; },
    loves: ['produce'], likes: ['coffee', 'sweet', 'flowers'], hates: [],
    intro: ['New face! You moved in upstairs, with the drummer. I know everything on this block, my friend.', 'I\'m Hassan. This is my store. That is my cat. She is in charge. What can I get you?'],
    lines: [
      [0, 'Baconeggandcheese. One word. Say it fast or the line behind you gets angry.'], [0, 'Twenty-two years, this corner. I have seen everything. Twice. Nothing surprises me. Okay — the oat milk surprised me.'],
      [0, 'You look tired. Coffee is a dollar fifty. Sleep is free but nobody here can afford it.'], [2, 'The cat? Her name is Bodega. She came with the store. She has caught more mice than the city.'],
      [2, 'My daughter is at City College. Engineering! She says, "Baba, sell the store." I say, then who makes your sandwich?'], [4, 'For you, my friend, I don\'t even ask. I see you at the door, the egg is already on the grill.'],
      [4, 'People think the bodega is a store. No. It\'s the living room of the block. I\'m just the one with the keys.'], [6, 'When you first came in you held your money like a tourist. Now look. A real New Yorker. You even complain right.'],
    ],
    ctx(S) { const w = G.Weather.current(); if (w === 'blizzard' || w === 'snow') return 'Snow, no snow — I\'m open. I was open in the blackout. I was open in the hurricane. Go, take a coffee, on me.'; if (w === 'heat') return 'Stand by the cooler, my friend. Take your time. Everybody "can\'t decide" on days like this.'; return null; },
  });
  def('june', {
    name: 'June', unknown: 'Barista', dateable: true, pron: 'she',
    spec: { skin: '#f6d3b0', hair: '#b8482e', hairStyle: 'bun', top: '#f0c43c', bottom: '#3a4a68', apron: '#3f6b4a', shoes: '#2a2238', blush: true, coat: '#d8a85a' },
    sched(S, h, dow) {
      if (dow !== 0 && h >= 6.5 && h < 15) return { map: 'grind', spot: 'barista', dir: 'down' };
      if ((dow === 4 || dow === 5) && h >= 20) return { map: 'luckys', spot: 'stool1', dir: 'up' };
      if (dow === 6 && h >= 13 && h < 17) return { map: 'bookstore', spot: 'browse', dir: 'up' };
      return null;
    },
    loves: ['plant', 'flowers', 'produce'], likes: ['book', 'sweet', 'cute'], hates: ['coffee'],
    intro: ['Hi! What can I get — oh, you\'re new-new. You have the look. Like a deer, but with a tote bag.', 'I\'m June. I moved here from Ohio four years ago and I still say "ope" when I bump into people. Welcome.'],
    lines: [
      [0, 'The regulars will tell you their whole order like a spell. "Large oat flat white extra hot no foam." You\'ll learn to love them.'], [0, 'Laptop guy has been on page one of that screenplay since March. We don\'t mention it.'],
      [0, 'Do NOT give me coffee as a gift. I am surrounded by it. I dream in espresso. I dream of leaves.'], [2, 'I do ceramics at a studio on Morgan. I\'ve made forty mugs. They\'re all slightly haunted.'],
      [2, 'There\'s a community garden in the East Village, La Plazita. Rosa runs it like a submarine captain. I love her.'], [4, 'Back home there was sky everywhere. Here you have to go find it. Roofs, bridges, Coney Island. It\'s worth more when you find it.'],
      [4, 'Tomás acts grumpy but he gave me two weeks off when my dad was sick and paid me anyway. Don\'t tell him I told you.'], [6, 'I like when you come in. The day goes better. That\'s — that\'s just a fact about the day.'],
      [8, 'I\'ve been thinking about what it means to stay somewhere. Like really stay. I think it\'s mostly about who\'s here.'],
    ],
    ctx(S) { if (S.jobs.barista.hired && S.jobs.barista.shifts > 3) return 'You\'re getting fast on bar! Yesterday you free-poured a heart. It looked like a kidney, but still.'; if (T.season(S.day) === 'spring' && S.day > 10) return 'The callery pears are blooming. They smell terrible and look like heaven. Very New York.'; return null; },
    fav: 'garden', dateLine: 'I had a really nice time. Like, I\'m-going-to-tell-my-mom nice. Too much? That\'s too much. I\'m leaving it.',
  });
  def('tomas', {
    name: 'Tomás', unknown: 'Café Owner', pron: 'he',
    spec: { skin: '#9a6642', hair: '#9aa0aa', hairStyle: 'short', top: '#2a2238', bottom: '#2a2238', apron: '#3f6b4a', stache: '#9aa0aa', indoor: true },
    sched(S, h) { return h >= 6.5 && h < 17 ? { map: 'grind', spot: 'barista2', dir: 'down' } : null; },
    likes: ['food', 'produce'], loves: ['music'],
    intro: ['Welcome to Grind. I\'m Tomás. I opened this place when this block was a tire shop and a rumor.'],
    lines: [[0, 'Coffee is simple. Hot water, good beans, don\'t be a jerk. People make it complicated.'], [0, 'Rent on this place tripled. I tripled nothing. That\'s the math of this city.'], [2, 'You want to know the secret to New York? Find three places that know your name. That\'s it. That\'s the whole thing.'], [4, 'You remind me of me at your age. Broke, stubborn, bad haircut. It works out.']],
  });
  def('brenda', {
    name: 'Brenda', unknown: 'Woman in Blazer', pron: 'she',
    spec: { skin: '#e8b890', hair: '#d8a85a', hairStyle: 'bob', top: '#8e5bc4', bottom: '#2a2238', jacket: '#2a2238', lips: '#d8473d', indoor: true, formal: true },
    sched(S, h, dow) { return dow < 5 && h >= 8.5 && h < 18.5 ? { map: 'office', spot: 'brenda', dir: 'down' } : null; },
    likes: ['coffee', 'fancy'], loves: ['cute'],
    intro: ['Hi! Brenda. VP of Coordination. We\'re a family here. A fast-paced, results-driven family.'],
    lines: [[0, 'At Loopr we don\'t have "problems," we have "opportunities with deadlines."'], [0, 'Let\'s take this offline. And then back online. And then offline again.'], [2, 'My golden retriever, Synergy, has his own LinkedOut. He has more connections than you.'], [4, 'Between us? I wanted to be a marine biologist. Now I coordinate. The ocean is full of deliverables too, probably.']],
  });
  def('priya', {
    name: 'Priya', unknown: 'Coworker', dateable: true, pron: 'she',
    spec: { skin: '#9a6642', hair: '#2a2238', hairStyle: 'long', top: '#2fa7a0', bottom: '#2a2238', shoes: '#f4f1e8', glasses: true, coat: '#d8473d', skirt: true },
    sched(S, h, dow) {
      if (dow < 5 && h >= 9 && h < 18) return { map: 'office', spot: 'priya', dir: 'up' };
      if (dow === 5 && h >= 10 && h < 17 && dry() && T.season(S.day) !== 'winter') return { map: 'uptown', spot: 'lawn', dir: 'down' };
      if (dow === 6 && h >= 12 && h < 16) return { map: 'bookstore', spot: 'browse2', dir: 'up' };
      return null;
    },
    loves: ['book', 'fancy'], likes: ['coffee', 'flowers', 'art'], hates: ['bodega'],
    intro: ['You\'re the new hire! I\'m Priya. I\'ll show you where the good snacks are hidden. Rule one: never reply-all.'],
    lines: [
      [0, 'I have a spreadsheet for everything. Restaurants. Books. Apartments I\'ve lost to people with rich parents.'], [0, 'I run the park loop on Saturdays. Six miles. I\'m training for the marathon. Don\'t tell anyone in case I die.'],
      [0, 'The trick to this job: answer the email, flag the scary one, delete the rest. It\'s basically meditation.'], [2, 'I grew up in Queens. The real New York. We had a yard. Manhattan people don\'t know what a yard is.'],
      [2, 'My mom calls every day at 6 to ask if I\'ve eaten and if I\'ve met someone. In that order. Usually.'], [4, 'You\'re the only person here I\'d get trapped in an elevator with. That\'s the highest honor I give.'],
      [4, 'Sometimes after work I sit on the Met steps and watch people. Everyone\'s in the middle of their own movie.'], [6, 'I added you to my spreadsheet. The "people" one. It\'s short. That\'s a compliment.'],
      [8, 'I planned my whole life in cells and columns and then you showed up in, like, a merged cell. I hate merged cells. I don\'t hate this.'],
    ],
    ctx(S) { if (T.dow(S.day) === 4 && Math.random() < 0.5) return 'It\'s Friday. Brenda\'s going to "quick sync" us at 4:55. I can feel it in my bones.'; return null; },
    fav: 'met', dateLine: 'Okay, I\'m giving tonight five stars and its own tab. That\'s — I don\'t do that for just anything.',
  });
  def('marcus', {
    name: 'Marcus', unknown: 'Coworker with Headphones', dateable: true, pron: 'he',
    spec: { skin: '#6e4428', hair: '#2a2238', hairStyle: 'buzz', top: '#f4f1e8', bottom: '#3a4a68', shoes: '#d8473d', headphones: '#2a2238', beard: '#2a2238', coat: '#2a2238' },
    sched(S, h, dow) {
      if (dow < 5 && h >= 9 && h < 18) return { map: 'office', spot: 'marcus', dir: 'up' };
      if (dow === 3 && h >= 20) return { map: 'luckys', spot: 'pool', dir: 'down' };
      if (dow === 5 && h >= 12 && h < 19 && T.season(S.day) === 'summer' && dry()) return { map: 'coney', spot: 'boardwalk', dir: 'down' };
      if (dow === 6 && h >= 11 && h < 15) return { map: 'grind', spot: 'laptop', dir: 'up' };
      return null;
    },
    loves: ['music'], likes: ['food', 'pizza', 'drink', 'cute'], hates: ['tourist'],
    intro: ['Hey — Marcus. Data team. If Brenda asks, the dashboard is "almost done." It\'s been almost done since the fall.'],
    lines: [
      [0, 'By day I make charts. By night I\'m DJ Markup. Second Thursdays at Lucky\'s in Bushwick. No requests. Okay, some requests.'], [0, 'Best slice in Midtown is the dollar-fifty spot. Anybody who says different is paying for ambiance.'],
      [0, 'Take the stairs at 34th, not the escalator. The escalator has been "under repair" since I was hired.'], [2, 'I\'m from Bed-Stuy. Born and raised. I\'ve watched my block become a brunch.'],
      [2, 'These? Limited release. I waited in line on Lafayette for four hours. No, you can\'t ask what they cost.'], [4, 'Summer Saturdays I\'m at Coney. Boardwalk, a Frank\'s dog, the Cyclops. Clears the spreadsheet out of your skull.'],
      [4, 'My grandmother still thinks I "do computers." She\'s not wrong. She tells the whole church I\'m "in the internet."'], [6, 'I made you a playlist. It\'s nothing. It\'s forty-one songs in a very specific order. It\'s nothing.'],
      [8, 'I plan my sets so the best song lands right when people stop checking their phones. You\'re kind of that song. Don\'t repeat that.'],
    ],
    fav: 'coney', dateLine: 'That was smooth. I mean you were smooth. I mean the night was — yo, I DJ for crowds, why am I nervous.',
  });
  def('walt', {
    name: 'Walt', unknown: 'Chess Player', pron: 'he',
    spec: { skin: '#6e4428', hair: '#9aa0aa', hairStyle: 'short', top: '#7d6a4a', bottom: '#4a3a34', hat: '#5a5d6a', hatType: 'cap', beard: '#9aa0aa', coat: '#5a5d6a', scarf: '#d8473d' },
    sched(S, h, dow) {
      if (h < 9 || h >= 19) return null;
      if (T.season(S.day) === 'winter' || !dry()) return { map: 'bookstore', spot: 'reader', dir: 'down' };
      if (dow === 5) return { map: 'uptown', spot: 'chess', dir: 'down' };
      return { map: 'union', spot: 'chess', dir: 'left' };
    },
    loves: ['coffee'], likes: ['food', 'book', 'sweet'],
    intro: ['You play? Five dollars a game. I\'ve been at this table since 1981. Mayors come and go. I stay.', 'Name\'s Walt. Sit down or move along, you\'re blocking my light.'],
    lines: [
      [0, 'This park? In \'85 you didn\'t walk through here after dark. Now there\'s a store that sells only yoga pants. I don\'t know which is worse.'], [0, 'Everybody\'s in a hurry. Where are they going? I\'ve been everywhere they\'re going. It\'s not that good.'],
      [2, 'I drove a cab thirty years. I know every street in five boroughs. You want to get anywhere, you ask me, not that phone.'], [2, 'The trick to chess is the trick to this town. Control the center, and don\'t fall for anything that looks free.'],
      [4, 'My wife Dolores, rest her, she loved the Wonder Wheel. Every anniversary. Forty-one times around.'], [4, 'You\'re getting better. Still terrible. But a higher class of terrible.'],
      [6, 'You come by, you sit, you listen to an old man. You know how rare that is? Don\'t answer. Your move.'],
    ],
    ctx(S) { if (T.season(S.day) === 'winter') return 'Too cold for the tables. So I read. This one\'s about a whale. Spoiler: it\'s not really about the whale.'; return null; },
  });
  def('eleanor', {
    name: 'Eleanor', unknown: 'Elegant Woman', pron: 'she',
    spec: { skin: '#f6d3b0', hair: '#f4f1e8', hairStyle: 'bob', top: '#ee7fb0', bottom: '#5a5d6a', jacket: '#8e5bc4', glasses: true, lips: '#d8473d', coat: '#8e5bc4', scarf: '#f0c43c', skirt: true },
    sched(S, h) {
      if (h >= 8 && h < 12.5) return { map: 'uptown', spot: 'eleanor', dir: 'down' };
      if (h >= 14 && h < 17.5 && dry()) return { map: 'uptown', spot: 'terrace', dir: 'down' };
      return null;
    },
    loves: ['fancy', 'art'], likes: ['flowers', 'book', 'sweet'], hates: ['bodega'],
    intro: ['You there. You have kind eyes and comfortable shoes. Have you ever walked a dog?', 'I\'m Eleanor. This is Biscuit. He is fourteen pounds of opinion. My hip is not what it was.'],
    lines: [
      [0, 'I\'ve lived in this building since 1968. Rent-controlled. I pay less than your phone bill. They will carry me out.'], [0, 'I was a dancer. City Ballet. You wouldn\'t know it from the hip. You would know it from the posture.'],
      [2, 'Lox from Zeitlin\'s, darling, never the supermarket. Life is too short and so am I.'], [2, 'Leonard Bernstein once held this door for me. Biscuit is named for his dog. That\'s a lie. But it should be true.'],
      [4, 'This city breaks your heart every ten years and you forgive it every eleven.'], [6, 'You\'re a good egg. When I go, I\'m leaving you nothing. But I\'ll put in a word upstairs.'],
    ],
  });
  def('rosa', {
    name: 'Rosa', unknown: 'Gardener', pron: 'she',
    spec: { skin: '#c98e62', hair: '#5a5d6a', hairStyle: 'bun', top: '#3fa652', bottom: '#7d6a4a', hat: '#f0c43c', hatType: 'cap', apron: '#7d4a3a', coat: '#7d4a3a' },
    sched(S, h) {
      if (h < 8 || h >= 17.5) return null;
      if (T.season(S.day) === 'winter') return { map: 'union', spot: 'bookOut', dir: 'down' };
      return { map: 'union', spot: 'garden', dir: 'down', wander: 14 };
    },
    loves: ['produce', 'plant'], likes: ['coffee', 'food', 'sweet'], hates: [],
    intro: ['¡Cuidado! Not on the beds. On the path. PATH.', 'I\'m Rosa. This is La Plazita. In 1979 it was a lot full of bricks and needles. We made it a garden with our hands.'],
    lines: [
      [0, 'The city tried to sell this lot three times. Three times we chained ourselves to the fence. I still have the chain.'], [0, 'Tomatoes want sun and water and for you to leave them alone. Like teenagers.'],
      [2, 'You want to know your neighbors? Grow zucchini. You will have to give it away. That\'s how community is born.'], [2, 'Plant tulips in the fall, mija. You bury them in the cold and you trust. That\'s the whole religion.'],
      [4, 'My grandson says "Abuela, it\'s just dirt." I say, everything you ever ate was "just dirt" once.'], [6, 'You have good hands for this. When I\'m too old for the hose, maybe the keys go to you. Maybe. I\'m watching.'],
    ],
    ctx(S) { if (T.season(S.day) === 'winter') return 'Garden sleeps in winter. I don\'t. I\'m here with the seed catalogs, planning my revenge on the squirrels.'; if (G.Weather.current() === 'rain') return 'Good. Rain. Free water. Go home, the garden doesn\'t need you today.'; return null; },
  });
  def('nico', {
    name: 'Nico', unknown: 'Bartender', dateable: true, pron: 'he',
    spec: { skin: '#e8b890', hair: '#2a2238', hairStyle: 'spiky', top: '#2a2238', bottom: '#2a2238', shoes: '#2a2238', stache: '#2a2238', coat: '#7d4a3a', scarf: '#f0c43c' },
    sched(S, h, dow) {
      if (dow === 0 && h >= 19) return { map: 'basement', spot: 'host', dir: 'right' };
      if (dow >= 1 && dow <= 5 && h >= 17) return { map: 'luckys', spot: 'bartender', dir: 'down' };
      if (dow === 6 && h >= 11 && h < 15) return { map: 'union', spot: 'basementOut', dir: 'down' };
      return null;
    },
    loves: ['book', 'pizza'], likes: ['food', 'coffee', 'music'], hates: ['flowers'],
    intro: ['Welcome to Lucky\'s. I\'m Nico. I pour drinks and I do stand-up, which means I pour drinks.', 'First one\'s not on the house. This is New York. Second one\'s also not on the house.'],
    lines: [
      [0, 'I host the open mic Mondays at The Basement in the Village. Three minutes. Nobody laughs. It\'s beautiful.'], [0, 'A guy tipped me in crypto once. I\'m still mad. It\'s worth eleven cents and it\'s a picture of a frog.'],
      [0, 'You can tell how long someone\'s lived here by how they order. Newcomers say "please." Lifers just point.'], [2, 'I\'ve been "about to get a manager" for five years. I have a guy who says he knows a guy. That\'s a manager, right?'],
      [2, 'My apartment has no windows. The listing called it a "garden-level sanctuary." I call it "the drawer."'], [4, 'Truth? I bombed so hard last week a guy came up after and gave ME a tip. Out of pity. I kept it. Rent.'],
      [4, 'Bartending is just stand-up where the audience can\'t leave and I control the alcohol. It\'s the better gig, honestly.'], [6, 'I wrote a bit about you. It\'s nice! That\'s the problem. Nice isn\'t funny. You\'re ruining my act.'],
      [8, 'I joke about everything because if I stop, I have to mean things. Anyway. I mean this. Whatever this is.'],
    ],
    fav: 'bar', dateLine: 'I have no bit for this. I had a nice time and there\'s no punchline. Disgusting. Let\'s do it again.',
  });
  def('zoe', {
    name: 'Zoe', unknown: 'Bookseller', dateable: true, pron: 'she',
    spec: { skin: '#6e4428', hair: '#2a2238', hairStyle: 'afro', top: '#7d4a3a', bottom: '#2a2238', shoes: '#3f6b4a', glasses: true, lips: '#8e5bc4', coat: '#3f6b4a', scarf: '#ee8a2e' },
    sched(S, h, dow) {
      if (dow === 0) return h >= 19 && h < 23.5 ? { map: 'basement', spot: 'aud2', dir: 'up', sit: true } : null;
      if (h >= 10 && h < 19) return { map: 'bookstore', spot: 'zoe', dir: 'down' };
      if (dow === 5 && h >= 21) return { map: 'luckys', spot: 'booth', dir: 'right', sit: true };
      return null;
    },
    loves: ['book', 'flowers'], likes: ['coffee', 'art', 'sweet', 'plant'], hates: ['tourist'],
    intro: ['Looking for something? Don\'t say "a beach read." I\'ll know.', 'I\'m Zoe. I\'ve read about a third of this store. The good third.'],
    lines: [
      [0, 'People come in and ask for "that book, with the blue cover." And the terrible thing is, I usually know which one.'], [0, 'There are two kinds of New Yorkers: people who read on the subway and people who watch them read. I\'m both.'],
      [0, 'Poetry reading Thursdays at 7. Bring a poem or bring wine. Ideally both.'], [2, 'I write poems on receipt paper during slow shifts. My collected works are four hundred feet long.'],
      [2, 'I grew up in Harlem, went to Stuyvesant, left for college, came back. Everybody comes back. It\'s like a tide.'], [4, 'I shelved a book in the wrong section on purpose once. A cookbook in "Self-Help." Somebody needed it there.'],
      [4, 'You know the lions outside the library? Patience and Fortitude. That\'s the whole instruction manual for living here.'], [6, 'I put a book aside for you. No — don\'t look at the title yet. I want to watch your face when you get to page 40.'],
      [8, 'I\'ve been writing poems that aren\'t sad. It\'s very inconvenient. I blame you entirely.'],
    ],
    fav: 'park', dateLine: 'I\'m going to write about tonight and change all the details so you can\'t prove it\'s you. It\'s going to be so obviously you.',
  });
  def('ahmed', {
    name: 'Ahmed', unknown: 'Halal Cart Guy', pron: 'he',
    spec: { skin: '#c98e62', hair: '#2a2238', hairStyle: 'short', top: '#f4f1e8', bottom: '#2a2238', apron: '#f4f1e8', hat: '#f4f1e8', hatType: 'cap', stache: '#2a2238', coat: '#d8473d' },
    sched(S, h) { return h >= 10 && h < 23 ? { map: 'midtown', spot: 'ahmed', dir: 'down' } : null; },
    likes: ['coffee', 'sweet'], loves: ['produce'],
    intro: ['Chicken, lamb, combo? White sauce, hot sauce? Talk to me, boss.'],
    lines: [[0, 'Twelve hours a day on this corner. I know every suit by their order. That one? Combo, extra white, crying inside.'], [0, 'Hot sauce is not a joke, boss. People think they\'re tough. Then they\'re buying three waters.'], [2, 'I was an accountant in Cairo. Here, I\'m the best cart on Seventh Avenue. I think I like this better. The books are simple.'], [4, 'You, I give extra chicken. Don\'t tell the suits.']],
  });
  def('gus', {
    name: 'Gus', unknown: 'Doorman', pron: 'he',
    spec: { skin: '#e8b890', hair: '#9aa0aa', hairStyle: 'short', top: '#3a4a68', bottom: '#3a4a68', hat: '#3a4a68', hatType: 'cap', tie: '#f0c43c', formal: true, stache: '#9aa0aa' },
    sched() { return { map: 'uptown', spot: 'doorman', dir: 'down' }; },
    likes: ['coffee', 'food', 'sweet'], loves: ['pizza'],
    intro: ['Afternoon. Gus. Thirty-one years on this door. You visiting somebody or just admiring the awning?'],
    lines: [[0, 'I know everything about everybody in this building. I say nothing. That\'s the job. ...4B has a parrot. That\'s all you get.'], [0, 'Packages, taxis, umbrellas, and secrets. I handle all four.'], [2, 'My pop was a doorman. His pop was a doorman in Naples. Three generations of holding it open.'], [4, 'You need a cab in the rain, you come to me. I got a whistle that stops traffic in Jersey.']],
    ctx(S) { if (S.home === 'apt_uws') return 'Welcome home. Package came for you. It\'s socks. I didn\'t open it. Your mother wrote "SOCKS" on the box.'; return null; },
  });

  // ---------- schedule ----------
  P.where = function (id) {
    const S = G.S, d = P.defs[id];
    if (G.Events && G.Events.whereOverride) { const o = G.Events.whereOverride(id); if (o !== undefined) return o; }
    const h = S.t / 60;
    if (h >= 25.5) return null;
    if (G.Weather.current() === 'blizzard' && !['hassan', 'dev', 'mika', 'gus'].includes(id)) return null;
    return d.sched ? d.sched(S, h, T.dow(S.day)) : null;
  };
  P.whereText = function (id) {
    const w = P.where(id); if (!w) return 'Not around right now';
    const key = w.map.split(':')[0], names = { apt_bushwick: 'the Bushwick apartment', grind: 'Grind (Bushwick)', luckys: 'Lucky\'s (Bushwick)', bodega: 'the bodega (Bushwick)', office: 'Loopr (Midtown)', bookstore: 'The Strandline (Union Sq)', basement: 'The Basement (Union Sq)', union: 'Union Square', uptown: 'Uptown / Central Park', midtown: 'Midtown', coney: 'Coney Island', bushwick: 'Bushwick' };
    return 'At ' + (names[key] || key);
  };

  // ---------- hearts ----------
  P.hearts = (id) => G.S.hearts[id] || 0;
  P.heart = function (id, n, quiet) {
    const S = G.S, before = P.hearts(id);
    const mult = S.laundry > 9 && n > 0 ? 0.5 : 1;
    S.hearts[id] = G.clamp(before + n * mult, 0, 10);
    if (Math.floor(S.hearts[id]) > Math.floor(before) && !quiet) { G.UI.toast(P.defs[id].name + ' ' + G.UI.hearts(S.hearts[id]), 'heart'); G.Audio.sfx('heart'); }
    const friends = Object.keys(S.hearts).filter((k) => S.hearts[k] >= 4).length;
    if (friends >= 5 && G.Events) G.Events.moment('friends');
  };
  function giftScore(d, item) {
    const tags = (G.Data.ITEMS[item] || {}).tags || [];
    if (tags.some((t) => d.loves.includes(t))) return 2; if (tags.some((t) => d.hates.includes(t))) return -1; if (tags.some((t) => d.likes.includes(t))) return 1; return 0;
  }
  const GIFT_SAY = {
    2: ['Wait — for me? How did you KNOW? This is perfect.', 'Oh, I love this. I\'m not being polite. I actually love this.', 'You remembered! Nobody remembers. This is the best.'],
    1: ['Hey, thanks! That\'s really thoughtful.', 'Oh nice — thank you. You didn\'t have to.', 'For me? That\'s sweet of you.'],
    0: ['Oh. A thing. Thank you for the thing.', 'Huh! Okay. I\'ll find a place for it.', 'Thanks. It\'s the thought, right?'],
    '-1': ['...Oh. Wow. You really shouldn\'t have. I mean that.', 'I\'m going to be honest, this is not for me. But thank you?', 'Ah. I see. Well. It\'s certainly an object.'],
  };
  P.gift = async function (id, ent) {
    const S = G.S, d = P.defs[id];
    const items = Object.keys(S.inv).filter((k) => { const it = G.Data.ITEMS[k]; return it && (it.gift || it.eat) && k !== 'groceries'; });
    if (!items.length) { await G.narr('You have nothing to give. Shops, the Greenmarket, and museum stores all sell gifts.'); return; }
    const c = await G.choose(items.map((k) => ({ label: G.Data.ITEMS[k].name, icon: G.Data.ITEMS[k].icon, right: '×' + S.inv[k] })).concat([{ label: 'Never mind' }]), { title: 'Give ' + d.name + '…', cancel: items.length });
    if (c === items.length || c === undefined) return;
    const item = items[c], sc = giftScore(d, item);
    G.give(item, -1);
    S.gifted[id] = S.day;
    if (ent) ent.emote(sc >= 1 ? 'heart' : sc < 0 ? 'dots' : 'note');
    await G.say(id, G.pick(GIFT_SAY[sc]));
    P.heart(id, [-0.3, 0.25, 0.6, 1][sc + 1]);
  };

  // ---------- talk ----------
  P.pickLine = function (id) {
    const S = G.S, d = P.defs[id], h = P.hearts(id);
    if (d.ctx && Math.random() < 0.4) { const c = d.ctx(S); if (c) return c; }
    if (G.Events && Math.random() < 0.5) { const f = G.Events.festLine(id); if (f) return f; }
    if (S.laundry > 9 && Math.random() < 0.3) return G.pick(['Hey, no judgment, but... when did you last do laundry?', 'Is that — are you wearing that shirt again? It\'s fine. It\'s fine!']);
    const pool = d.lines.filter((l) => l[0] <= h);
    const top = pool.filter((l) => l[0] >= h - 3);
    const seenKey = 'ln_' + id;
    S.seen[seenKey] = S.seen[seenKey] || 0;
    // cycle through available lines so they don't repeat immediately
    const use = top.length ? top : pool;
    const line = use[S.seen[seenKey] % use.length]; S.seen[seenKey]++;
    return line ? line[1] : '...';
  };
  P.talk = async function (id, ent) {
    const S = G.S, d = P.defs[id];
    if (G.Events && G.Events.talkOverride && (await G.Events.talkOverride(id, ent))) return;
    if (!S.met[id]) {
      await G.say(id, d.intro[0]);
      S.met[id] = S.day + 1; S.hearts[id] = S.hearts[id] || 0;
      for (let i = 1; i < d.intro.length; i++) await G.say(id, d.intro[i]);
      S.cred += 1;
      if (d.onMeet) await d.onMeet(ent);
      if (HOOKS[id]) await HOOKS[id](ent, true);
      return;
    }
    // pending heart event
    if (G.Events && (await G.Events.heartEvent(id, ent))) return;
    if (HOOKS[id] && (await HOOKS[id](ent, false))) return;
    const first = S.talked[id] !== S.day;
    await G.say(id, P.pickLine(id));
    if (first) { S.talked[id] = S.day; P.heart(id, 0.22); }
    const opts = [];
    const hasGift = Object.keys(S.inv).some((k) => { const it = G.Data.ITEMS[k]; return it && (it.gift || it.eat) && k !== 'groceries'; });
    if (hasGift && S.gifted[id] !== S.day) opts.push({ label: 'Give a gift', icon: 'heart', act: 'gift' });
    if (d.dateable && P.hearts(id) >= 4 && S.flags['date_' + id] !== S.day) opts.push({ label: P.hearts(id) >= 6 || S.partner === id ? 'Ask on a date' : 'Ask to hang out', icon: 'star', act: 'date' });
    if (d.dateable && P.hearts(id) >= 8 && (S.flags['dates_' + id] || 0) >= 2 && !S.partner) opts.push({ label: 'Tell ' + (d.pron === 'he' ? 'him' : 'her') + ' how you feel', icon: 'heart', act: 'confess' });
    if (!opts.length) return;
    opts.push({ label: 'See you', act: 'bye' });
    const c = await G.choose(opts, { cancel: opts.length - 1 });
    const act = opts[c] ? opts[c].act : 'bye';
    if (act === 'gift') await P.gift(id, ent);
    else if (act === 'date') await P.date(id, ent);
    else if (act === 'confess') await P.confess(id, ent);
  };

  // NPC-specific menu hooks (return true if handled the whole conversation)
  const HOOKS = {
    async tomas(ent, first) { return G.Jobs.tomas(ent, first); },
    async brenda(ent, first) { return G.Jobs.brenda(ent, first); },
    async eleanor(ent, first) { return G.Jobs.eleanor(ent, first); },
    async rosa(ent, first) { return G.Life.rosa(ent, first); },
    async walt(ent, first) {
      if (first) return true;
      const c = await G.ask('walt', 'You playing or you talking?', ['Play a game ($5)', 'Just talking'], { cancel: 1 });
      if (c === 0) { await P.chess(ent); return true; }
      return false;
    },
    async hassan(ent, first) {
      const S = G.S;
      if (!first && S.stats.becs >= 5 && !S.flags.usual) {
        S.flags.usual = true;
        await G.say('hassan', 'My friend! Don\'t say anything. Baconeggandcheese, saltpepperketchup, on a roll. Yes? I KNOW. I started it when I saw you cross the street.');
        G.Events.moment('regular'); P.heart('hassan', 1);
        return true;
      }
      return false;
    },
  };

  // ---------- chess with Walt ----------
  P.chess = async function (ent) {
    const S = G.S;
    if (!G.canPay(5)) { await G.say('walt', 'No five, no game. This is a business.'); return; }
    G.money(-5, 'chess');
    const tells = [
      ['Walt pushes a pawn and leans back, arms crossed. He\'s daring you.', 0], ['Walt slides a bishop out long and starts humming.', 1], ['Walt castles early and unwraps a sandwich.', 2],
      ['Walt slams a knight into the center. "Hah."', 0], ['Walt stares at your queen for a long time, then at you.', 1], ['Walt moves a rook one square and yawns theatrically.', 2],
    ];
    // 0 = he's attacking (you should Defend), 1 = he's scheming (you should Attack), 2 = he's turtling (you should Develop)
    const moves = ['Defend', 'Attack', 'Develop'];
    let score = 0;
    const plays = (S.flags.chess = (S.flags.chess || 0) + 1);
    for (let r = 0; r < 3; r++) {
      const tl = G.pick(tells);
      const c = await G.ask(null, tl[0], moves);
      const good = c === tl[1] || (plays > 6 && Math.random() < 0.2);
      if (good) { score++; ent.emote('sweat'); await G.narr(G.pick(['Walt grunts. "Huh. Okay."', 'Walt\'s eyebrows go up one millimeter.', '"Somebody\'s been practicing."'])); }
      else { ent.emote('note'); await G.narr(G.pick(['Walt takes your piece without looking at the board.', '"You sure? ...You were sure. Okay." Your knight is gone.', 'Walt hits the clock so gently it\'s insulting.'])); }
    }
    G.passTime(35);
    if (score >= 2 && plays >= 3) {
      await G.say('walt', 'Checkm— no. No, that\'s... huh. You got me. I let you. Tell everybody I let you.');
      G.money(10, 'chess winnings'); G.Events.moment('chesswin'); P.heart('walt', 0.8); S.cred += 2;
    } else {
      await G.say('walt', score >= 2 ? 'Good game, kid. You had me until you didn\'t. Come back. Bring five dollars.' : 'Checkmate. Don\'t feel bad. I\'ve been beating people at this table since before you were an idea.');
      G.Events.moment('chess'); P.heart('walt', 0.4);
    }
  };

  // ---------- dates ----------
  const VENUES = {
    park: { label: 'Walk in Central Park', cost: 0, map: 'uptown', text: ['You walk the loop past the boathouse. A saxophone is playing under the bridge, like someone hired it.', 'You end up on a bench by the lake, talking until the lamps come on.'] },
    met: { label: 'The Met, then the steps', cost: 10, map: 'met', text: ['You wander the Met with no plan. You lose each other in Arms & Armor and find each other in the temple.', 'Afterward you sit on the steps with a pretzel, splitting it badly.'] },
    coney: { label: 'Coney Island', cost: 30, map: 'coney', text: ['The Cyclops nearly kills you both. You scream the whole way. You buy the photo. It is a terrible photo. It is perfect.', 'At the top of the Wonder Wheel the car swings out over nothing, and the whole ocean is right there.'] },
    bar: { label: 'Drinks at Lucky\'s', cost: 28, map: 'luckys', text: ['Two rounds turn into three. You play pool, badly, on purpose, both of you.', 'The jukebox plays a song you both know every word to. Nobody in the bar is safe.'] },
    garden: { label: 'Picnic in the garden', cost: 12, map: 'union', text: ['You bring bread and cheese to La Plazita. Rosa pretends not to watch from behind the tomatoes.', 'A cat walks across the blanket like it pays rent there.'] },
    venue: { label: 'A show on Wyckoff', cost: 20, map: 'bushwick', text: ['The band is too loud to talk, so you just stand close. That works too.', 'After, your ears ring and you get tacos from the truck and eat them on the curb.'] },
    dumplings: { label: 'Dumplings & a long walk', cost: 14, map: 'union', text: ['Five-dollar dumplings on a park bench. The good chili oil.', 'You walk thirty blocks without noticing. That\'s the trick of this city — you can just keep walking.'] },
  };
  P.date = async function (id, ent) {
    const S = G.S, d = P.defs[id], h = S.t / 60, real = P.hearts(id) >= 6 || S.partner === id;
    if (h > 21.5) { await G.say(id, 'Tonight? It\'s late. Ask me earlier in the day — I\'ll say yes.'); return; }
    if (S.energy < 20) { await G.say(id, 'You look like you\'re about to fall over. Rain check — go sleep.'); return; }
    const keys = Object.keys(VENUES).filter((k) => !(k === 'coney' && T.season(S.day) === 'winter') && !((k === 'park' || k === 'garden') && (G.Weather.precip() || T.season(S.day) === 'winter')) && !(k === 'bar' && h < 15));
    const c = await G.ask(id, real ? 'A date? Like a date-date? ...Yeah. Yes. Where are we going?' : 'Hang out? Sure, I\'m free. What did you have in mind?', keys.map((k) => ({ label: VENUES[k].label, right: VENUES[k].cost ? G.fmtMoney(VENUES[k].cost) : 'free', disabled: !G.canPay(VENUES[k].cost) })).concat([{ label: 'Actually, never mind' }]), { cancel: keys.length });
    if (c === keys.length || c === undefined) return;
    const vk = keys[c], v = VENUES[vk];
    const fav = d.fav === vk;
    S.flags['date_' + id] = S.day;
    G.Audio.music('date');
    await G.UI.fade(true, 500);
    if (v.cost) G.money(-v.cost, 'date');
    for (const t of v.text) await G.narr(t);
    if (fav) await G.narr(d.name + ' is completely in ' + (d.pron === 'he' ? 'his' : 'her') + ' element. You have never seen ' + (d.pron === 'he' ? 'him' : 'her') + ' smile like that.');
    await G.say(id, real ? d.dateLine : G.pick(['This was fun. We should do this more.', 'Good call. I needed this.', 'Okay, you\'re officially good company.']));
    G.passTime(170); G.energy(-8);
    P.heart(id, (fav ? 1.2 : 0.8) * (real ? 1 : 0.7));
    if (real) { S.flags['dates_' + id] = (S.flags['dates_' + id] || 0) + 1; S.dates++; G.Events.moment('date'); }
    S.cred += 1;
    if (ent && !ent.dead) ent.remove();
    await G.UI.fade(false, 500);
    G.Events.music();
    G.World.spawnNPCs();
  };
  P.confess = async function (id, ent) {
    const S = G.S, d = P.defs[id];
    const lines = {
      june: ['Oh thank god. I\'ve been rehearsing this in the walk-in fridge for two weeks.', 'Yes. Obviously yes. I\'m going to say "ope" and then I\'m going to kiss you. Ope.'],
      priya: ['I — hold on. I had a whole speech. It had bullet points.', 'Forget the bullet points. Yes. I like you. It\'s in the spreadsheet. It\'s bolded.'],
      zoe: ['You\'re supposed to let the poet say it first. It\'s a whole thing.', 'Fine. You win. I\'ve been yours since page forty.'],
      dev: ['Wait, for real? I wrote a song about this exact — never mind. Never mind!', 'Yes. Yeah. Roommates dating is a terrible idea and I have never been more sure of anything.'],
      marcus: ['Man. I had a whole playlist queued up to tell you first.', 'Track one was going to do the talking. But yeah. Me too. Been me too for a while.'],
      nico: ['...I\'m trying to find the joke and there isn\'t one. That\'s how I know it\'s serious.', 'Yeah. Me too. Don\'t tell the audience, they like me miserable.'],
    }[id];
    ent.emote('heart', 3);
    for (const l of lines) await G.say(id, l);
    S.partner = id; S.hearts[id] = 10;
    G.Audio.sfx('heart');
    await G.narr('The city keeps going around you — sirens, somebody\'s music, a train under the street. For a second, none of it is in a hurry.');
    G.Events.moment('partner'); S.cred += 5;
    G.sms('mom', 'You sound happy on the phone lately. Is there someone?? WHO. Bring them at Thanksgiving. I\'m telling your father.');
  };
  def('mom', { name: 'Mom', known: true, spec: { skin: '#e8b890', hair: '#8a5a36', hairStyle: 'bob', top: '#ee7fb0', bottom: '#3a4a68', glasses: true, indoor: true }, lines: [], intro: [] });
})();
