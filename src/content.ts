/**
 * The text of the site and the CV. Edit this file, push, and Vercel publishes the change.
 * Captions, buttons and picture descriptions are in pages.tsx.
 * Email address and personal links are in contact.ts.
 */

export const site = {
  url: 'https://tran-dang-tin-portfolio.vercel.app',
  name: 'Tran Dang Tin',
  title: 'Tran Dang Tin (Dang), Unity game developer in Vietnam',
  description:
    'Unity game developer in Da Nang, Vietnam. Watch the games I built, play one in your browser, and see how a 14-milestone client project went. Open to freelance projects and studio roles.',
};

export const hero = {
  title: ['One developer.', 'The whole game.'],
  intro:
    "I'm Dang, a Unity game developer in Da\u00a0Nang, Vietnam. I take games from first idea to release build, for mobile, PC and web.",
  open: 'Making Unity games since 2023. Open to freelance projects and studio roles.',
  review: { quote: 'Fast and adaptable.', by: 'Client, after 14 milestones' },
};

/**
 * Labels sit on top of the gameplay and say what I built.
 * Positions are percentages of the video frame, times are seconds in the loop.
 * Second 0 of each loop is its still picture, so nothing jumps when it starts to play.
 */
export type Label = {
  text: string;
  /** Where the label sits, and the point in the game it is about. */
  at: [x: number, y: number];
  to?: [x: number, y: number];
  /** Which edge of the label sits on `at`. */
  align?: 'left' | 'right';
  /** The label lights up at these moments. */
  lit?: [from: number, to: number][];
  /** The label is only there at these moments. */
  during?: [from: number, to: number][];
  /** Too much for a phone screen. */
  wide?: boolean;
};

export const elementHop = {
  name: 'Element Hop',
  line: 'Guide a leopard over lava, water and grass. Tap left to switch its element, tap right to jump.',
  text: 'A 3D runner for phones. I did everything on it except the art: game design, all the programming and all the audio.',
  built: [
    ['Runner', 'Movement, jump, double jump, pickups and three elements to switch between.'],
    ['Levels', 'Lava, water and grass tiles, a level map and star ratings.'],
    ['Everything around it', 'Tutorial, menus, sound settings, win and lose screens.'],
  ],
  facts: 'Unity and C#. Mobile. Built in 2026 for DoubleD Studio, which made the art and owns the game.',
  credit: 'Element Hop. Design, code and audio by me, art by DoubleD Studio',
  video: { id: 'K7jHdl69-60', length: '1:23, no sound', tall: true },
  labels: [
    { text: 'Movement, jump, double jump', at: [4, 19], to: [47, 30], align: 'left', lit: [[3.74, 5.73]] },
    { text: 'Pickups and level layout', at: [28, 12], to: [76, 20], align: 'left', lit: [[0.69, 1.14], [1.49, 1.94], [2.09, 2.54], [6.03, 7.28]] },
    { text: 'Element switching', at: [10, 48], to: [47, 36], align: 'left', lit: [[0.14, 0.94], [2.84, 4.14]] },
  ] as Label[],
};

export const contract = {
  title: ['14 milestones in four months.', 'Every deadline met.'],
  text: 'A client hired me to build a casual browser game from their design document. I built it alone, from the system plan to the last balance fixes, between May and September 2026.',
  deliveries:
    'Deliveries came with a playable browser build, a walkthrough video and a written report, so the client could check the work without opening Unity.',
  facts: "Unity 6, C# and WebGL. The game and the client's name are private, so I can only show how the project went.",
  quote: 'Fast and adaptable. Proficient with Generative AI use.',
  quoteBy: 'Client review on Upwork, rated 5.0',
  legend: 'Had a deadline. All nine were approved on time or early.',
  note: 'The dates show when the client approved each step. After the final build I stayed for three more milestones, until the last one was approved.',
  milestones: [
    { name: 'System plan', approved: 'Jun 6', due: true },
    { name: 'Overview and editor', approved: 'Jun 15', due: true },
    { name: 'Core systems', approved: 'Jun 21', due: true },
    { name: 'Feature design', approved: 'Jun 28', due: true },
    { name: 'New features', approved: 'Jul 5', due: true },
    { name: 'New missions', approved: 'Jul 11', due: true },
    { name: 'Mini-campaign', approved: 'Jul 18', due: true },
    { name: 'Player skills', approved: 'Jul 24', due: true },
    { name: 'AI graphics', approved: 'Aug 8', due: false },
    { name: 'Game fixes', approved: 'Aug 15', due: false },
    { name: 'Final build', approved: 'Aug 23', due: true },
    { name: 'Final fixes', approved: 'Sep 3', due: false },
    { name: 'Mission overhaul', approved: 'Sep 13', due: false },
    { name: 'Balance', approved: 'Sep 20', due: false },
  ],
};

export const process = {
  title: 'How a project runs',
  steps: [
    ['Scope in writing', 'I confirm in writing what you need, and send a short plan before I build anything.'],
    ['An early playable build', 'You play a first version while changing direction is still easy.'],
    ['Tested deliveries', 'I test before every delivery and send clear notes with it. Between deliveries you get written updates, screenshots and videos.'],
  ],
  ai: {
    title: 'I use AI, and I check what it makes',
    text: 'Programming is my main skill, and the source code of four projects on this page is public. I work with Claude Code connected to the Unity editor, and use AI tools for images, 3D models and audio. I review everything AI makes before it goes into your game.',
  },
};

export type Video = {
  id: string;
  length: string;
  /** Skips to the second where the action begins. */
  start?: number;
  /** Filmed upright on a phone. */
  tall?: boolean;
};

export type Game = {
  id: string;
  name: string;
  line: string;
  text: string;
  built: [what: string, how: string][];
  facts: string;
  video: Video;
  code: string;
  labels?: Label[];
};

export const levelDemon: Game & { onPhone: string; itch: string; embed: string; controls: string } = {
  id: 'level-demon',
  name: 'Level Demon',
  line: 'A penguin, a few jumps and a lot of spikes.',
  onPhone: 'On a computer you can play it right here.',
  text: 'A 2D platformer inspired by Level Devil, where the level itself is out to get you. I built it alone.',
  built: [
    ['Traps', 'Moving platforms and flying spikes. The spikes come from an object pool, so the game reuses them instead of creating new ones.'],
    ['Two sets of controls', 'Keyboard or touch buttons, with a switch at the top of the game.'],
    ['Updates', 'The game checks for new content at startup and loads its win scene through Unity Addressables.'],
  ],
  facts: 'Unity 2021.3 and C#. Browser. Early 2025.',
  video: { id: 'JB5ebj1z_RQ', length: '2:40' },
  code: 'https://gitlab.com/trandangtin2003/level-demon',
  itch: 'https://trandangtin2003.itch.io/level-demon',
  embed: 'https://itch.io/embed-upload/13773730?color=FF86C3',
  controls: 'Arrow keys or A and D to move. Space to jump.',
};

export const trustMaze: Game = {
  id: 'trust-maze',
  name: 'Trust Maze',
  line: 'One of you is the monster.',
  text: 'An online horror maze for up to five players, with voice chat. One player hunts while the others try to survive the round. I built it alone.',
  built: [
    ['The monster', "The hunter holds E to become the monster, with a ten-second cooldown. Players it touches are out and watch the rest of the round from the monster's camera."],
    ['Rooms', 'Public rooms in a list, private rooms with a code. The host sets the round length and it syncs to every player.'],
    ['Teleport gates', 'Three gates. Press 1, 2 or 3 to choose where you come out.'],
    ['Voice', 'Live voice chat with a mute key.'],
  ],
  facts: 'Unity, C#, Photon PUN 2 and Photon Voice. PC. November 2023 to January 2024.',
  video: { id: 'teqmqQYeYOQ', length: 'from 2:06', start: 126 },
  code: 'https://gitlab.com/trandangtin2003/trust-maze-1',
  labels: [
    { text: 'Teleport gates: choose 1, 2 or 3', at: [27, 24], to: [44, 13], during: [[2.57, 4.77]] },
    { text: 'Monster ability, 10-second cooldown', at: [72, 13], to: [52, 47], during: [[0, 0.95], [5.87, 7.4]] },
  ],
};

export const mam: Game = {
  id: 'mam-mouse-maze',
  name: 'MAM Mouse Maze',
  line: 'Steal a power from a Rat God and it will hunt you down.',
  text: 'A 3D horror maze for phones. There are three powers to steal: lighting the lamps, sprinting and seeing the Rat Gods on a radar. If the Rat God you stole from catches you, you lose the power. I built the game alone and released it on Google Play. The store page is gone because my developer account there no longer exists, so watch the game here.',
  built: [
    ['Chase AI', 'The three Rat Gods hunt you through the maze with NavMesh pathfinding. Each state has its own animation and sound.'],
    ['Leaderboard and ads', 'Firebase ranks the fastest runs. The radar costs one rewarded ad: skip it and the radar is taken away.'],
    ['Performance', 'LOD and occlusion culling cut what the phone has to draw.'],
  ],
  facts: 'Unity 2022.3 and C#. Android. December 2024 to January 2025. The first-person controls are a ready-made asset.',
  video: { id: 'XH4LjBaM-zY', length: 'from 10:18', start: 618 },
  code: 'https://gitlab.com/trandangtin2003/mam-mouse-maze',
  labels: [
    { text: 'Radar with one dot for each Rat God', at: [50, 41], to: [50, 64] },
    { text: 'A Rat God, chasing with NavMesh', at: [20, 24], to: [52.5, 22], during: [[0, 0.46], [3.72, 6]], wide: true },
  ],
};

export const quiz: Game = {
  id: 'web3-quiz',
  name: 'Web3 quiz',
  line: 'Players bet, a smart contract holds the pot, the winner gets paid.',
  text: "I took Photon's official Fusion quiz sample and added the blockchain part. It is a prototype that runs on a local test network.",
  built: [
    ['Wallet', 'Players connect MetaMask and see their balance inside the Unity game.'],
    ['Contract', 'A Solidity contract takes the bets and records every payout.'],
    ['Server', 'A Node.js server calls the contract to pay the winner.'],
  ],
  facts: "Unity, Solidity, Hardhat, Thirdweb, Web3.js and Node.js, on top of Photon's sample. March to April 2025.",
  video: { id: 'szGCMO7iAz4', length: '3:15' },
  code: 'https://gitlab.com/trandangtin2003/blockchaingame-photonfusion',
};

type Job = { place: string; role: string; when: string; text: string; link?: { text: string; href: string } };

export const experience: { title: string; jobs: Job[]; school: Job } = {
  title: 'Experience',
  jobs: [
    {
      place: 'Freelance',
      role: 'Game developer',
      when: 'May 2026 to now',
      text: "Built a client's browser game alone in Unity: 14 milestones, every deadline met, rated 5.0.",
    },
    {
      place: 'DoubleD Studio',
      role: 'Freelance game developer',
      when: 'March to April 2026',
      text: 'Element Hop, plus enemy AI, combat and in-game economy for hybrid-casual 3D mobile games in Unity.',
    },
    {
      place: 'HIFIVEPLUS Technology Solutions',
      role: 'Game developer',
      when: 'November 2025 to May 2026',
      text: 'Built 2D educational mini-games in Cocos Creator for Bkids, a learning platform for children aged 4 to 10. Upgraded and optimized older games, and reviewed code.',
      link: { text: 'bkids.edu.vn', href: 'https://bkids.edu.vn/' },
    },
    {
      place: 'TNT Media & Isocial',
      role: 'Game developer',
      when: 'June to September 2025',
      text: 'Assembled modules, assets and scripts into playable Unity and Cocos builds, and fixed the integration bugs.',
    },
    {
      place: 'Startup Game Team',
      role: 'Game developer',
      when: 'January to June 2023',
      text: 'Puzzle game prototype in Unity: mechanics, level features and asset integration.',
    },
  ],
  school: {
    place: 'Education',
    role: 'Software Engineering',
    when: '2021 to 2026',
    text: 'Vietnam-Korea University of Information and Communication Technology, Da\u00a0Nang. Coursework completed alongside the jobs above.',
  },
};

/** Every tool is listed with the place it was used, so nothing here is just a keyword. */
export const tools = {
  title: 'Tools, and where I used them',
  list: [
    ['Unity (6, 2022, 2021) and C#', 'Every game on this page'],
    ['Photon PUN 2 and Voice', 'Trust Maze'],
    ['Firebase and AdMob', 'MAM Mouse Maze'],
    ['WebGL', 'Client game, Level Demon'],
    ['Addressables, object pooling', 'Level Demon'],
    ['Cocos Creator', 'HIFIVEPLUS, TNT Media & Isocial'],
    ['Solidity, Hardhat, Node.js', 'Web3 quiz'],
    ['Claude Code with Unity MCP', 'Client game'],
    ['Git', 'Four projects on GitLab'],
  ],
  also: 'I also work with TypeScript, JavaScript and Blender.',
};

export const contact = {
  title: 'Need\u00a0a Unity developer?',
  text: 'Hire me for a whole game, one part of it, or a role at your studio. A rough idea is enough to start.',
  person: 'Trần Đăng Tín (Dang)',
  where: 'Da\u00a0Nang, Vietnam, UTC+7. Vietnamese (native), English (conversational).',
};

/** The CV page (/cv/) and the PDF that is made from it. Keep it to one printed page. */
export const cv = {
  title: 'Tran Dang Tin, Unity game developer: CV',
  name: 'Tran Dang Tin (Dang)',
  role: 'Unity Game Developer',
  where: 'Da Nang, Vietnam (UTC+7)',
  summary:
    "Unity developer making games since 2023, from first idea to release build. Built and released a mobile game alone, completed a 14-milestone client contract with every deadline met (rated 5.0), and made children's educational mini-games at HIFIVEPLUS. Open to studio roles and freelance projects.",
  jobs: [
    {
      role: 'Freelance Game Developer',
      place: 'via Upwork',
      when: 'May 2026 to present',
      did: [
        "Built a casual browser game (Unity 6, C#, WebGL) alone from the client's design document: architecture, editor, missions, mini-campaign, player skills and balance.",
        'Completed 14 milestones in four months and met all nine deadlines. Client rating: 5.0, “Fast and adaptable.”',
        'Delivered playable builds with walkthrough videos and written reports.',
      ],
    },
    {
      role: 'Freelance Game Developer',
      place: 'DoubleD Studio',
      when: 'Mar 2026 to Apr 2026',
      did: [
        'Element Hop ([video](https://youtu.be/K7jHdl69-60)), a hybrid-casual 3D runner for mobile (Unity, C#): game design, all programming and all audio.',
        'Player movement, character switching, tutorials, enemy AI, combat and in-game economy for hybrid-casual 3D games.',
      ],
    },
    {
      role: 'Game Developer',
      place: 'HIFIVEPLUS Technology Solutions JSC',
      when: 'Nov 2025 to May 2026',
      did: [
        'Built 2D educational mini-games in Cocos Creator for Bkids, a learning platform for children aged 4 to 10.',
        'Upgraded and optimized older games, reviewed code and gave technical support.',
      ],
    },
    {
      role: 'Game Developer',
      place: 'TNT Media & Isocial Co., Ltd',
      when: 'Jun 2025 to Sep 2025',
      did: ['Assembled modules, assets and scripts into playable Unity and Cocos Creator builds and fixed integration bugs.'],
    },
    {
      role: 'Game Developer',
      place: 'Startup Game Team',
      when: 'Jan 2023 to Jun 2023',
      did: ['Built mechanics and level features and integrated assets for a Unity puzzle prototype.'],
    },
  ],
  games: [
    {
      game: 'mam',
      name: 'MAM Mouse Maze, Android',
      when: 'Dec 2024 to Jan 2025',
      text: '3D horror maze, released on Google Play (store page since closed). NavMesh chase AI for three monsters, radar, Firebase leaderboard, AdMob rewarded ads, LOD and occlusion culling.',
    },
    {
      game: 'trustMaze',
      name: 'Trust Maze, PC',
      when: 'Nov 2023 to Jan 2024',
      text: 'Online horror maze for up to five players. Public and private rooms with Photon PUN 2, live voice chat, synced round settings, and one player who turns into the monster.',
    },
    {
      game: 'levelDemon',
      name: 'Level Demon, browser',
      when: 'Early 2025',
      text: '2D platformer. Object pooling for traps, keyboard and touch controls, Addressables.',
    },
    {
      game: 'quiz',
      name: 'Web3 quiz, prototype',
      when: 'Mar 2025 to Apr 2025',
      text: "Added MetaMask wallets, a Solidity betting contract and a Node.js payout server to Photon's Fusion quiz sample.",
    },
  ],
  skills: [
    ['Engines', 'Unity (6, 2022, 2021), Cocos Creator'],
    ['Languages', 'C#, TypeScript, JavaScript, Solidity'],
    ['Multiplayer', 'Photon PUN 2, Photon Voice'],
    ['Mobile and web', 'Android, WebGL, Firebase, AdMob, Addressables, object pooling, LOD, occlusion culling'],
    ['Tools', 'Git (GitLab), Blender, Claude Code with Unity MCP, AI tools for images, 3D models and audio'],
    ['Spoken languages', 'Vietnamese (native), English (conversational)'],
  ],
  school: {
    name: 'Software Engineering',
    when: '2021 to 2026',
    text: 'Vietnam-Korea University of Information and Communication Technology (VKU), Da Nang. Coursework completed alongside the jobs above.',
  },
};
