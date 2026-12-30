/**
 * Every word on the site and in the CV, in English and Vietnamese.
 * Edit this file, push, and Vercel publishes the change. Email, phone and links are in contact.ts.
 */
import type { Words } from './haunt/screen';

export type Lang = 'en' | 'vi';
/** The five stones, in the order the boat meets them. */
export const stops = ['about', 'experience', 'games', 'skills', 'contact'] as const;
export type Stop = (typeof stops)[number];

export type JobId = 'freelance' | 'doubled' | 'hifiveplus' | 'tnt' | 'startup';
export type Job = {
  id: JobId;
  studio: string;
  /** the name on the card */
  short: string;
  role: string;
  when: string;
  /** the same on the card, where there is little room */
  dates: string;
  tools: string[];
  project?: string;
  text?: string;
  list?: string[];
  /** a game from this job that has a video of its own */
  game?: { name: string; text: string; watch: string; length: string };
  /** what moves on the card, for people who cannot see it */
  picture: string;
  /** where the games can be seen */
  sites?: [name: string, address: string][];
  /** what came after it, where the next job is far away */
  after?: string;
  /** the same job in short lines, so that the CV stays on one page */
  cv: string[];
};

export type Game = {
  id: 'trust-maze' | 'mam-mouse-maze' | 'level-demon' | 'web3-quiz';
  name: string;
  pitch: string;
  tags: string[];
  when: string;
  text: string;
  tech: string[];
  features: [name: string, text: string][];
  note?: string;
  /** one line for the CV */
  cv: string;
  /** where it starts in the presentation video, in seconds */
  start: number;
  code: string;
  video: string;
  length: string;
  play?: string;
};

export type SkillId = 'programming' | 'design' | 'gamedev' | 'network' | 'mobile' | 'performance' | 'web3' | 'backend' | 'ai' | 'money' | 'art' | 'tools';
export type FactId = 'born' | 'gender' | 'phone' | 'mail' | 'place' | 'linkedin' | 'speak';

export type Content = {
  title: string;
  description: string;
  nav: { label: string; skip: string };
  hero: { role: string; line: string; text: string; open: string; place: string; cv: string; watch: string };
  /** the boat trip */
  bay: {
    begin: string;
    /** what the boy says: a greeting, then what to do */
    hello: string;
    call: string;
    callTouch: string;
    scroll: string;
    keys: string;
    swipe: string;
    wait: string;
    touch: string;
    stops: Record<Stop, [name: string, carved: string]>;
    open: string;
    rest: string;
    /** the fish in the water under the parts */
    feed: string;
    /** at the end of the way */
    end: string;
    again: string;
    restTouch: string;
    more: string;
    moreTouch: string;
    close: string;
    next: string;
    sound: string;
    soundWait: string;
    view: string;
    read: string;
    row: string;
    aboard: string;
    from: string;
  };
  jobs: { title: string; text: string; hand: string; before: string; after: string; project: string; sites: string; read: string; list: Job[] };
  games: {
    title: string;
    text: string;
    reel: string;
    watch: string;
    play: string;
    code: string;
    video: string;
    close: string;
    tech: string;
    features: string;
    choose: string;
    before: string;
    after: string;
    list: Game[];
  };
  skills: {
    title: string;
    text: string;
    engines: string;
    engineList: { id: 'unity' | 'cocos' | 'unreal' | 'roblox'; name: string; note?: string }[];
    groups: { id: SkillId; name: string; items: string[] }[];
    learn: string;
    ai: string;
  };
  about: {
    title: string;
    lead: string;
    text: string;
    goal: { title: string; text: string };
    study: { title: string; school: string; course: string; when: string; done: string; grade: string; seal: string };
    facts: { title: string; list: [FactId, string, string][] };
    /** the old computer that he crawls out of */
    desk: { still: string; label: string; again: string; skip: string; quiet: string; boo: string; words: Words };
  };
  contact: {
    title: string;
    lead: string;
    seek: string;
    mail: string;
    write: string;
    copy: string;
    copied: string;
    phone: string;
    call: string;
    linkedin: string;
    gitlab: string;
    youtube: string;
    cv: string;
    stamp: string;
  };
  cv: {
    title: string;
    summary: string;
    skills: string;
    skillList: [string, string][];
    jobs: string;
    games: string;
    study: string;
    about: string;
    languages: string;
    site: string;
    print: string;
    back: string;
  };
};

const code = (repo: string) => `https://gitlab.com/trandangtin2003/${repo}`;
export const itch = 'https://trandangtin2003.itch.io/level-demon';
/* the same in both languages: links, times and names */
const demon = { id: 'level-demon', name: 'Level Demon', start: 16, code: code('level-demon'), video: 'JB5ebj1z_RQ', length: '2:40', play: itch, tech: ['Unity Engine', 'C#', 'Unity Addressables', 'Object Pooling', 'Git'] } as const;
const mam = { id: 'mam-mouse-maze', name: 'MAM Mouse Maze', start: 69, code: code('mam-mouse-maze'), video: 'XH4LjBaM-zY', length: '19:59', tech: ['Unity Engine', 'C#', 'Firebase', 'Google AdMob', 'NavMesh'] } as const;
const quiz = { id: 'web3-quiz', name: 'Fusion Quiz Blockchain', start: 219, code: code('blockchaingame-photonfusion'), video: 'szGCMO7iAz4', length: '3:15', tech: ['Unity Engine', 'C#', 'Photon Fusion', 'Solidity', 'Hardhat', 'Node.js', 'Web3.js', 'Thirdweb SDK'] } as const;
const trust = { id: 'trust-maze', name: 'Trust Maze', start: 277, code: code('trust-maze-1'), video: 'teqmqQYeYOQ', length: '4:15', tech: ['Unity Engine', 'C#', 'Photon PUN 2', 'Photon Voice'] } as const;
const game = (fixed: typeof demon | typeof mam | typeof quiz | typeof trust, words: Pick<Game, 'pitch' | 'tags' | 'when' | 'text' | 'features' | 'cv' | 'note'>): Game => ({ ...fixed, ...words, tech: [...fixed.tech] });

/* the editor on the screen of the old computer speaks English, like every game engine */
const editor = {
  title: 'TĐT Engine',
  menu: ['File', 'Edit', 'Assets', 'GameObject', 'Window'],
  tabs: { tree: 'Hierarchy', scene: 'Scene', game: 'Game', look: 'Inspector', log: 'Console', files: 'Project' },
  tree: ['▾ Portfolio', 'Main Camera', '▸ Tín', 'Light', 'Water', 'Koi'],
  role: 'Unity Game Developer',
  place: 'Transform',
  script: 'Game Developer (C#)',
  friendly: 'Is Friendly',
  gone: 'Tín (Missing)',
};

const en: Content = {
  title: 'Trần Đăng Tín, Unity Game Developer in Da Nang, Vietnam',
  description: 'Portfolio of Trần Đăng Tín, a Unity game developer in Da Nang, Vietnam. Work experience, four personal games with a video walkthrough, skills and CV.',
  nav: { label: 'Main menu', skip: 'Skip to content' },
  hero: {
    role: 'Unity Game Developer',
    line: 'Give me your team’s idea and an empty project. I’ll give you back a finished game.',
    text: 'Software engineer with an art background: gameplay, enemy AI, multiplayer, and care for every frame.',
    open: 'Available for game dev roles',
    place: 'Da Nang or remote',
    cv: 'Download CV',
    watch: 'Watch my games, 6:53',
  },
  bay: {
    begin: 'Start rowing',
    hello: 'Hi! Come aboard, I’ll row.',
    call: 'Scroll, and I row!',
    callTouch: 'Swipe up, and I row!',
    scroll: 'Scroll to row the boat',
    keys: 'or hold the down arrow key',
    swipe: 'Swipe up to row the boat',
    wait: 'Painting the bay',
    touch: 'Lanterns, water, boy and boat all answer a click',
    stops: {
      about: ['About me', 'Unity developer in Da Nang'],
      experience: ['Experience', 'Five jobs, 2023 to now'],
      games: ['Games', 'Four games and a video tour'],
      skills: ['Skills', '4 engines, 12 fields'],
      contact: ['Contact', 'Looking for a studio to join'],
    },
    open: 'Read this stone',
    rest: 'or keep scrolling to row on',
    feed: 'Click the water to feed the fish',
    end: 'Good morning! Thank you for coming along.',
    again: 'Row again from the start',
    restTouch: 'or swipe up to row on',
    more: 'Keep scrolling to row',
    moreTouch: 'Keep swiping up to row',
    close: 'Back to the boat',
    next: 'Row on to',
    sound: 'Music',
    soundWait: 'Click anywhere to hear the music',
    view: 'Two ways to see this portfolio',
    read: 'Quick view',
    row: 'Boat trip',
    aboard: 'Back to the boat',
    from: 'Row on from',
  },
  jobs: {
    title: 'Work experience',
    text: 'A professional journey through top technology companies and studios.',
    hand: 'Five jobs, held like a hand of cards',
    before: 'Previous card',
    after: 'Next card',
    project: 'Project',
    sites: 'Featured game platforms',
    read: 'Read this job',
    list: [
      {
        id: 'freelance',
        studio: 'Freelance',
        short: 'Freelance',
        role: 'Game Developer',
        when: 'May 2026 – Present',
        dates: 'May 2026 – now',
        tools: ['Unity', 'C#', 'Mobile', 'PC', 'WebGL', 'HTML5'],
        text: 'I build games for mobile, PC and web (WebGL and HTML5). My work includes gameplay, UI, levels, game economy, ads, in-app purchases, online multiplayer, testing, bug fixing and performance optimization. I use AI tools in every part of the work (coding, 2D/3D art, UI and game design) to deliver fast, accurate and high-quality results. I review everything AI makes before it goes into the game.',
        picture: 'Painted scene: a phone, a computer and a web page float on the bay, a small game running on each',
        cv: [
          'Games for mobile, PC and web (WebGL, HTML5): gameplay, UI, levels, economy, ads, in-app purchases, online multiplayer, testing, bug fixing, optimization. AI tools in every part; I review all they make.',
        ],
      },
      {
        id: 'doubled',
        studio: 'DoubleD Studio',
        short: 'DoubleD Studio',
        role: 'Game Developer (Freelance)',
        when: 'March 2026 – April 2026',
        dates: 'Mar – Apr 2026',
        tools: ['Unity', 'C#', '3D', 'Mobile'],
        text: 'Collaborated with a cross-functional team to develop hybrid casual 3D mobile games (Unity/C#), contributing core gameplay implementation across projects.',
        list: [
          'Implemented gameplay systems including player locomotion, jump mechanics, platform interactions, character switching, and tutorial flows.',
          'Built enemy AI (line-of-sight, attack patterns), combat systems, stat scaling, and in-game economy across wave-based game modes.',
          'Gained hands-on experience shipping production-ready Unity features under real project constraints and client feedback cycles.',
        ],
        game: {
          name: 'Element Hop',
          text: 'Hybrid-casual 3D runner. Guide a leopard along a floating track: tap the left side to switch elements, tap the right side to jump or double jump, and get past lava and water tiles. I did everything except the art: game design, all programming and all audio. Art by DoubleD Studio.',
          watch: 'Watch Element Hop (1:23, recorded without sound)',
          length: '1:23',
        },
        picture: 'Gameplay of Element Hop: a leopard runs and jumps along a floating track',
        cv: [
          'Gameplay of hybrid casual 3D mobile games: movement, jumps, platforms, character switching, tutorials.',
          'Enemy AI (line of sight, attack patterns), combat, stat scaling and economy for wave-based modes.',
          'Element Hop, a 3D runner: game design, all code and audio by me, art by the studio. youtu.be/K7jHdl69-60',
        ],
      },
      {
        id: 'hifiveplus',
        studio: 'HIFIVEPLUS Technology Solutions Joint Stock Company',
        short: 'HIFIVEPLUS',
        role: 'Game Developer',
        when: 'November 2025 – May 2026',
        dates: 'Nov 2025 – May 2026',
        tools: ['Cocos Creator', 'TypeScript', '2D', 'Web'],
        project: 'Beekids Educational Game Platform',
        text: 'Designed and implemented 2D educational minigames for the Beekids platform.',
        list: [
          'Developed standalone minigames for bstories.beekids.edu.vn, integrated with learning content.',
          'Updated and upgraded existing minigames on bkids.edu.vn based on the Education team’s requirements.',
          'Researched and implemented game version upgrades and optimization strategies.',
          'Conducted code reviews and provided technical support to team members.',
        ],
        sites: [
          ['BStories', 'https://bstories.beekids.edu.vn/'],
          ['Beekids Edu', 'https://bkids.edu.vn/'],
        ],
        picture: 'Painted scene: a bee carries the right number to a sum on a lotus pond',
        cv: [
          'New standalone 2D educational minigames for the Beekids platform, on bstories.beekids.edu.vn.',
          'Upgrades and optimization of the games on bkids.edu.vn, as the Education team required.',
          'Code reviews and technical support for the team.',
        ],
      },
      {
        id: 'tnt',
        studio: 'TNT Media & Isocial Co., Ltd',
        short: 'TNT Media & Isocial',
        role: 'Game Developer',
        when: 'January 2025 – November 2025',
        dates: 'Jan – Nov 2025',
        tools: ['Unity', 'Cocos Creator'],
        list: [
          'Integrated and assembled disparate game modules, assets, and scripts into complete, playable builds using Unity and Cocos Creator.',
          'Analyzed and understood existing project codebases to connect UI, gameplay logic, audio, and level components into cohesive prototypes and final products.',
          'Collaborated with team members to resolve integration issues, debug cross-engine compatibility problems, and ensure stable, functional game deliveries.',
        ],
        picture: 'Painted scene: blocks for sound, code, interface and level join into one lantern that lights up',
        cv: [
          'Assembled game modules, assets and scripts into complete, playable builds with Unity and Cocos Creator.',
          'Connected UI, gameplay logic, audio and levels in existing codebases into prototypes and final products.',
          'Resolved integration issues and cross-engine compatibility bugs with the team.',
        ],
      },
      {
        id: 'startup',
        studio: 'Startup Game Team',
        short: 'Startup Game Team',
        role: 'Game Developer',
        when: 'January 2023 – June 2023',
        dates: 'Jan – Jun 2023',
        tools: ['Unity', 'C#', 'Git', 'Agile'],
        text: 'Developed core puzzle mechanics, level features, and asset integration for a Unity-based puzzle game prototype in a startup environment, gaining hands-on experience with C#, Git, debugging, and agile workflows.',
        after: 'After that, until the end of 2024: software engineering studies at VKU, Trust Maze (11/2023 – 01/2024) and the start of MAM Mouse Maze (12/2024).',
        picture: 'Painted scene: a sliding puzzle of stone puts the moon together',
        cv: [
          'Core puzzle mechanics, level features and asset integration for a Unity prototype, in an agile team.',
        ],
      },
    ],
  },
  games: {
    title: 'Personal projects',
    text: 'Where I experiment with the latest technologies like Blockchain, AI, and High-performance Networking.',
    reel: 'Quick look at my products: in this video I present all four games myself, in English.',
    watch: 'Watch the presentation, 6:53',
    play: 'Play in browser',
    code: 'Git source',
    video: 'Gameplay video',
    close: 'Close the video',
    tech: 'Technologies',
    features: 'Key features',
    choose: 'Choose a cartridge',
    before: 'Previous game',
    after: 'Next game',
    list: [
      game(trust, {
        pitch: 'Up to five players, one is the monster',
        tags: ['Unity 3D', 'PC', 'Online multiplayer'],
        when: '11/2023 – 01/2024',
        text: 'Developed a 3D multiplayer maze game using Photon PUN 2 and Photon Voice for real-time networking and voice chat, focusing on cooperative and competitive gameplay mechanics.',
        features: [
          ['Multiplayer Networking', 'Implemented Photon PUN 2 for room creation, player synchronization, and real-time interactions, including private rooms and a lobby system with up to 5 players per room.'],
          ['Player and Monster System', 'Designed a role-based system where one player becomes a monster with a cooldown-based ability to spawn a monster entity, while others must find a gate and avoid it to survive.'],
          ['Movement and Camera', 'Built player movement with walking, running, and camera rotation, synced across the network, with billboard effects for UI elements.'],
          ['Gameplay Mechanics', 'Added teleportation gates for strategic movement and a time-based game over system, determining winners (humans or monster) based on survival.'],
          ['Room Settings', 'Created a settings menu to adjust room duration, synchronized across all players using Photon’s custom properties.'],
        ],
        cv: 'Online 3D horror for PC, up to 5 players, one monster. Photon PUN 2, Voice.',
      }),
      game(mam, {
        pitch: 'Steal three relics from the Rat Gods',
        tags: ['Unity 3D', 'Mobile', 'Offline'],
        when: '12/2024 – 01/2025',
        text: 'Developed a 3D maze game for mobile platforms with intelligent mouse AI to chase the player, focusing on engaging gameplay and performance optimization.',
        features: [
          ['AI Navigation', 'Designed mouse monsters with NavMeshAgent for smart pathfinding to pursue the player within the maze. Integrated animation and audio synchronization based on AI states.'],
          ['Performance Optimization', 'Applied LOD and occlusion culling to enhance performance on low-end mobile devices, ensuring smooth gameplay.'],
          ['Radar System', 'Built a compass and minimap system to display monster directions relative to the player, using real-time positional updates.'],
          ['Firebase Integration', 'Implemented a leaderboard system using Firebase Realtime Database to store and display player scores upon reaching the finish line, with name validation and ranking UI.'],
          ['Google AdMob Integration', 'Integrated rewarded interstitial ads to monetize the game, triggered when players interact with the third collectible item.'],
          ['Save/Load System', 'Developed a secure save system to store and load player positions using JSON with AES encryption, ensuring data persistence across sessions.'],
          ['Gameplay Features', 'Added interactive elements like lamp activation with UI feedback and a reset system to clear saved data and restart the game.'],
        ],
        note: 'It was released on Google Play; the page is now closed.',
        cv: '3D horror maze for Android, once released on Google Play: NavMesh monsters, minimap, Firebase leaderboard, AdMob, AES-encrypted saves, LOD and occlusion culling.',
      }),
      game(demon, {
        pitch: 'A penguin against a level full of traps',
        tags: ['Unity 2D', 'Cross-platform', 'Offline'],
        when: 'Early 2025',
        text: 'Developed a challenging 2D platformer where a penguin character navigates treacherous obstacles, inspired by the game “Level Devil”.',
        features: [
          ['Adaptive Control System', 'Automatic device detection (mobile/PC) with dynamic UI switching between touch buttons (for mobile) and keyboard inputs (for PC).'],
          ['Optimized Trap System', 'Implemented Object Pooling pattern for trap projectiles, reducing instantiation overhead and improving performance.'],
          ['Asynchronous Scene Management', 'Used Unity Addressables for efficient scene loading and catalog updates.'],
        ],
        cv: '2D platformer, playable in the browser: controls for phone and PC, pooled trap projectiles, scenes loaded through Addressables.',
      }),
      game(quiz, {
        pitch: 'A quiz with a smart contract behind it',
        tags: ['Unity 2D', 'WebGL (Web3)', 'Online multiplayer'],
        when: '03/2025 – 04/2025',
        text: 'Integrated blockchain (Web3) and MetaMask wallet functionality into an existing Photon Fusion-based multiplayer quiz game (Fusion-quiz-network-2.0.5) for networked multiplayer, focusing on experimenting with real-time blockchain features.',
        features: [
          ['Blockchain Integration', 'Added Ethereum blockchain support using Hardhat network, connecting Unity with a smart contract for betting functionality.'],
          ['Smart Contract Development', 'Created a Solidity smart contract to manage betting sessions, player actions, and winner payouts with events like BetPlaced and WinnerPaid.'],
          ['Server Setup', 'Built a Node.js server (server.js) with Web3.js to handle payment transactions, utilizing environment configuration (config.env) for secure API keys and contract addresses.'],
          ['Unity Implementation', 'Developed a payment handler in Unity to connect MetaMask wallets, display balances, and execute ETH transactions (1 ETH bet) with Thirdweb SDK.'],
        ],
        cv: 'Added a Solidity betting contract, MetaMask login and a Node.js payout server to Photon’s Fusion quiz sample.',
      }),
    ],
  },
  skills: {
    title: 'Technical skills',
    text: 'The advanced toolkit I use to build cutting-edge gaming worlds.',
    engines: 'Game engines',
    engineList: [
      { id: 'unity', name: 'Unity', note: 'What I work with every day' },
      { id: 'cocos', name: 'Cocos Creator', note: 'HIFIVEPLUS, TNT Media & Isocial' },
      { id: 'unreal', name: 'Unreal Engine' },
      { id: 'roblox', name: 'Roblox Studio' },
    ],
    groups: [
      { id: 'programming', name: 'Programming', items: ['C#', 'C++', 'Lua', 'Solidity', 'TypeScript', 'JavaScript', 'Node.js'] },
      { id: 'design', name: 'Software Design', items: ['OOP', 'SOLID', 'Design Patterns (Singleton, Observer)', 'ECS (Entity Component System)'] },
      { id: 'gamedev', name: 'Game Development', items: ['2D/3D', 'Cross-platform', 'Scene Management', 'Educational Games', 'Casual Games', 'UI System'] },
      { id: 'network', name: 'Networking', items: ['Photon PUN 2/Voice/Fusion', 'Real-time Multiplayer'] },
      { id: 'mobile', name: 'Mobile', items: ['Android/iOS', 'Google Play Publishing', 'Performance Optimization'] },
      {
        id: 'performance',
        name: 'Performance',
        items: ['Object Pooling', 'LOD', 'Occlusion Culling', 'Memory Management', 'ECS (Entity Component System)', 'Job System (IJob, IJobParallelFor)', 'Burst Compiler', 'Unity.Mathematics', 'Unity.Collections'],
      },
      { id: 'web3', name: 'Web3/Blockchain', items: ['Smart Contracts', 'MetaMask', 'Hardhat', 'Web3.js'] },
      { id: 'backend', name: 'Backend', items: ['Firebase', 'AES Encryption', 'RESTful APIs', 'Data Synchronization'] },
      { id: 'ai', name: 'AI', items: ['NavMeshAgent', 'State-based Systems', 'Pathfinding'] },
      { id: 'money', name: 'Monetization', items: ['Google AdMob', 'In-app Purchases'] },
      { id: 'art', name: '3D/Art', items: ['Blender Modeling'] },
      { id: 'tools', name: 'Tools', items: ['Git', 'Sourcetree', 'Unity Addressables', 'Async Loading', 'Git Submodules', 'Hot Update Pipeline'] },
    ],
    learn: 'Constantly learning and adapting to new technologies',
    ai: 'Programming is my main skill. I use AI tools (Claude Code with Unity, and AI for images, 3D and audio) to work faster, and I review everything they make.',
  },
  about: {
    title: 'About me',
    lead: 'Passionate Game Developer with expertise across multiple engines, always ready to tackle new challenges and push the boundaries of interactive entertainment.',
    text: 'I think like an engineer and see like an artist. Idea, code, optimization, release: I have walked the whole road of a game on my own. Now I am looking for one steady place to go the distance, with a strong team.',
    goal: {
      title: 'Professional goal',
      text: 'As a passionate Game Developer, I am eager to apply my programming skills and creativity to deliver high-quality games. With a strong growth mindset, I aim to advance rapidly while contributing innovative solutions and collaborative effort to support the company’s long-term success.',
    },
    study: {
      title: 'Education',
      school: 'Vietnam–Korea University of Information and Communication Technology (VKU)',
      course: 'Software Engineering',
      when: '2021 – 2026',
      done: 'Academic program completed, degree received',
      grade: 'GPA',
      seal: 'Graduated',
    },
    facts: {
      title: 'Personal info',
      list: [
        ['born', 'Date of birth', 'March 13, 2003'],
        ['gender', 'Gender', 'Male'],
        ['phone', 'Phone', ''],
        ['mail', 'Email', ''],
        ['place', 'Address', 'Da Nang City, Vietnam (UTC+7)'],
        ['linkedin', 'LinkedIn', 'View profile'],
        ['speak', 'Languages', 'Vietnamese (native), English (conversational)'],
      ],
    },
    desk: {
      still: 'An old computer floats on the water. A game editor on its screen shows the portrait of Trần Đăng Tín.',
      label: 'Press Enter: a 15-second horror scene with sound and flickering light',
      again: 'Press Enter to see the horror scene again',
      skip: 'Skip',
      quiet: 'Mute',
      boo: 'Boo! It’s just me, Tín. I make horror games too!',
      words: {
        ...editor,
        rows: [['Engine', 'Unity, C#'], ['Base', 'Da Nang']],
        loading: 'Opening Tín.prefab…',
        ready: 'Ready. Press Enter to run.',
        running: 'Running…',
        lost: '‘Tín’ is not in the scene.',
        fixed: 'Fixed. ‘Tín’ is on your side of the screen.',
      },
    },
  },
  contact: {
    title: 'Get in touch',
    lead: 'Ready to collaborate? Let’s connect and build something extraordinary.',
    seek: 'I am looking for a studio to join, in Da Nang or remote.',
    mail: 'Email',
    write: 'Write an email',
    copy: 'Copy email',
    copied: 'Copied',
    phone: 'Phone',
    call: 'Call',
    linkedin: 'Professional network',
    gitlab: 'Source code of my games',
    youtube: 'Videos of my games',
    cv: 'Download CV',
    stamp: 'Da Nang',
  },
  cv: {
    title: 'CV of Trần Đăng Tín, Unity Game Developer',
    summary:
      'Unity developer who programs gameplay, enemy AI and multiplayer in C#. Has worked with three companies and a startup team alongside university, and has four personal projects, one released on Google Play.',
    skills: 'Skills',
    skillList: [
      ['Every day', 'Unity, C#, Git, OOP, SOLID, design patterns'],
      ['Gameplay', 'NavMesh enemy AI, pathfinding, state-based systems, combat, economy, UI, 2D and 3D'],
      ['Multiplayer', 'Photon PUN 2, Photon Fusion, Photon Voice'],
      ['Performance', 'Object pooling, LOD, occlusion culling, memory management, Addressables, async loading'],
      ['Mobile', 'Android/iOS, Google Play publishing, Firebase, AdMob, in-app purchases'],
      ['More', 'Cocos Creator, TypeScript, JavaScript, Solidity, Hardhat, Node.js, Blender, AI tools, ECS, Job System, Burst, Unreal Engine, C++, Roblox Studio, Lua'],
    ],
    jobs: 'Work experience',
    games: 'Personal projects (2023 to 2025, while studying)',
    study: 'Education',
    about: 'Personal details',
    languages: 'Languages: Vietnamese (native), English (conversational)',
    site: 'Portfolio with videos',
    print: 'Download PDF',
    back: 'Back to the portfolio',
  },
};

const vi: Content = {
  title: 'Trần Đăng Tín, Unity Game Developer tại Đà Nẵng',
  description: 'Portfolio của Trần Đăng Tín, Unity Game Developer tại Đà Nẵng. Kinh nghiệm làm việc, bốn game cá nhân kèm video thuyết trình, kỹ năng và CV.',
  nav: { label: 'Menu chính', skip: 'Đến nội dung chính' },
  hero: {
    role: 'Unity Game Developer',
    line: 'Đưa mình ý tưởng của team và một project trống, mình trả lại một game hoàn chỉnh.',
    text: 'Kỹ sư phần mềm có nền mỹ thuật: gameplay, AI kẻ địch, multiplayer, chăm chút từng khung hình.',
    open: 'Đang tìm việc Game Developer',
    place: 'Đà Nẵng hoặc làm từ xa',
    cv: 'Tải CV',
    watch: 'Xem game mình làm, 6:53',
  },
  bay: {
    begin: 'Bắt đầu chèo',
    hello: 'Chào bạn! Lên thuyền, mình chèo cho.',
    call: 'Lăn chuột là mình chèo!',
    callTouch: 'Vuốt lên là mình chèo!',
    scroll: 'Lăn chuột để chèo thuyền',
    keys: 'hoặc giữ phím mũi tên xuống',
    swipe: 'Vuốt lên để chèo thuyền',
    wait: 'Đang vẽ vịnh',
    touch: 'Đèn lồng, mặt nước, cậu bé, con thuyền: bấm vào đâu cũng có phản hồi',
    stops: {
      about: ['Giới thiệu', 'Unity developer ở Đà Nẵng'],
      experience: ['Kinh nghiệm', 'Năm công việc, 2023 đến nay'],
      games: ['Game', 'Bốn game và video thuyết trình'],
      skills: ['Kỹ năng', '4 engine, 12 nhóm kỹ năng'],
      contact: ['Liên hệ', 'Đang tìm studio để gắn bó'],
    },
    open: 'Đọc phiến đá này',
    rest: 'hoặc lăn chuột để chèo tiếp',
    feed: 'Bấm vào mặt nước để cho cá ăn',
    end: 'Bình minh rồi! Cảm ơn bạn đã đi cùng mình.',
    again: 'Chèo lại từ đầu',
    restTouch: 'hoặc vuốt lên để chèo tiếp',
    more: 'Lăn chuột tiếp để chèo',
    moreTouch: 'Vuốt lên tiếp để chèo',
    close: 'Về lại thuyền',
    next: 'Chèo tiếp đến',
    sound: 'Nhạc',
    soundWait: 'Bấm vào bất cứ đâu để nghe nhạc',
    view: 'Hai cách xem portfolio này',
    read: 'Xem nhanh',
    row: 'Chèo thuyền',
    aboard: 'Lên lại thuyền',
    from: 'Chèo tiếp từ',
  },
  jobs: {
    title: 'Kinh nghiệm làm việc',
    text: 'Hành trình nghề nghiệp qua các công ty công nghệ và studio hàng đầu.',
    hand: 'Năm công việc, cầm như một bộ bài',
    before: 'Lá trước',
    after: 'Lá sau',
    project: 'Dự án',
    sites: 'Nền tảng game tiêu biểu',
    read: 'Đọc công việc này',
    list: [
      {
        id: 'freelance',
        studio: 'Freelance',
        short: 'Freelance',
        role: 'Game Developer',
        when: '05/2026 – Hiện tại',
        dates: '05/2026 – nay',
        tools: ['Unity', 'C#', 'Mobile', 'PC', 'WebGL', 'HTML5'],
        text: 'Mình làm game cho mobile, PC và web (WebGL và HTML5). Công việc gồm gameplay, UI, màn chơi, economy trong game, quảng cáo, mua hàng trong ứng dụng, multiplayer online, kiểm thử, sửa lỗi và tối ưu hiệu năng. Mình dùng công cụ AI trong mọi khâu (code, hình ảnh 2D/3D, UI và game design) để cho ra kết quả nhanh, chính xác và chất lượng cao. Mọi thứ AI tạo ra đều được mình kiểm tra lại trước khi đưa vào game.',
        picture: 'Cảnh vẽ: một điện thoại, một máy tính và một trang web nổi trên vịnh, mỗi màn hình đang chạy một game nhỏ',
        cv: [
          'Game cho mobile, PC và web (WebGL, HTML5): gameplay, UI, màn chơi, economy, quảng cáo, IAP, multiplayer online, kiểm thử, sửa lỗi, tối ưu. Dùng công cụ AI trong mọi khâu và kiểm tra lại mọi thứ AI làm ra.',
        ],
      },
      {
        id: 'doubled',
        studio: 'DoubleD Studio',
        short: 'DoubleD Studio',
        role: 'Game Developer (Freelance)',
        when: '03/2026 – 04/2026',
        dates: '03 – 04/2026',
        tools: ['Unity', 'C#', '3D', 'Mobile'],
        text: 'Phối hợp với team đa chức năng để phát triển game mobile 3D thể loại hybrid casual (Unity/C#), tham gia lập trình phần gameplay cốt lõi của các dự án.',
        list: [
          'Lập trình các hệ thống gameplay: di chuyển nhân vật, cơ chế nhảy, tương tác với platform, đổi nhân vật và luồng hướng dẫn người chơi.',
          'Xây dựng AI kẻ địch (tầm nhìn, kiểu tấn công), hệ thống chiến đấu, tăng chỉ số và economy trong game cho các chế độ chơi theo wave.',
          'Tích lũy kinh nghiệm thực tế khi hoàn thiện các tính năng Unity đạt chuẩn phát hành, trong ràng buộc của dự án thật và các vòng phản hồi từ khách hàng.',
        ],
        game: {
          name: 'Element Hop',
          text: 'Game 3D runner thể loại hybrid casual. Điều khiển chú báo chạy trên đường chạy lơ lửng: chạm bên trái để đổi nguyên tố, chạm bên phải để nhảy hoặc nhảy hai lần, vượt qua các ô dung nham và ô nước. Mình làm mọi thứ trừ phần art: game design, toàn bộ lập trình và toàn bộ âm thanh. Art của DoubleD Studio.',
          watch: 'Xem Element Hop (1:23, video quay không có tiếng)',
          length: '1:23',
        },
        picture: 'Gameplay Element Hop: chú báo chạy và nhảy trên đường chạy lơ lửng',
        cv: [
          'Gameplay cốt lõi cho game mobile 3D hybrid casual: di chuyển, nhảy, platform, đổi nhân vật, tutorial.',
          'AI kẻ địch (tầm nhìn, kiểu tấn công), combat, tăng chỉ số và economy cho các chế độ chơi theo wave.',
          'Element Hop, 3D runner: tự làm game design, code và âm thanh, art của studio. youtu.be/K7jHdl69-60',
        ],
      },
      {
        id: 'hifiveplus',
        studio: 'HIFIVEPLUS Technology Solutions Joint Stock Company',
        short: 'HIFIVEPLUS',
        role: 'Game Developer',
        when: '11/2025 – 05/2026',
        dates: '11/2025 – 05/2026',
        tools: ['Cocos Creator', 'TypeScript', '2D', 'Web'],
        project: 'Nền tảng game giáo dục Beekids',
        text: 'Thiết kế và lập trình các minigame giáo dục 2D cho nền tảng Beekids.',
        list: [
          'Phát triển các minigame độc lập cho bstories.beekids.edu.vn, gắn liền với nội dung học tập.',
          'Cập nhật và nâng cấp các minigame có sẵn trên bkids.edu.vn theo yêu cầu của team Giáo dục.',
          'Nghiên cứu và triển khai việc nâng cấp phiên bản game cùng các chiến lược tối ưu.',
          'Review code và hỗ trợ kỹ thuật cho các thành viên trong team.',
        ],
        sites: [
          ['BStories', 'https://bstories.beekids.edu.vn/'],
          ['Beekids Edu', 'https://bkids.edu.vn/'],
        ],
        picture: 'Cảnh vẽ: chú ong mang con số đúng đến cho một phép tính trên đầm sen',
        cv: [
          'Minigame giáo dục 2D độc lập cho nền tảng Beekids, trên bstories.beekids.edu.vn.',
          'Cập nhật, nâng cấp và tối ưu các game trên bkids.edu.vn theo yêu cầu của team Giáo dục.',
          'Review code và hỗ trợ kỹ thuật cho team.',
        ],
      },
      {
        id: 'tnt',
        studio: 'TNT Media & Isocial Co., Ltd',
        short: 'TNT Media & Isocial',
        role: 'Game Developer',
        when: '01/2025 – 11/2025',
        dates: '01 – 11/2025',
        tools: ['Unity', 'Cocos Creator'],
        list: [
          'Tích hợp và lắp ghép các module game, asset và script rời rạc thành bản build hoàn chỉnh, chơi được, bằng Unity và Cocos Creator.',
          'Phân tích và nắm rõ codebase có sẵn của dự án để kết nối UI, logic gameplay, âm thanh và các thành phần màn chơi thành prototype và sản phẩm hoàn chỉnh, thống nhất.',
          'Phối hợp với các thành viên để xử lý lỗi tích hợp, debug vấn đề tương thích giữa các engine và bảo đảm game bàn giao chạy ổn định, đúng chức năng.',
        ],
        picture: 'Cảnh vẽ: các khối âm thanh, code, giao diện và màn chơi ghép lại thành một chiếc đèn lồng bừng sáng',
        cv: [
          'Lắp ghép module, asset và script thành bản build hoàn chỉnh, chơi được, bằng Unity và Cocos Creator.',
          'Kết nối UI, gameplay, âm thanh và màn chơi trong codebase có sẵn thành prototype và sản phẩm.',
          'Cùng team xử lý lỗi tích hợp và vấn đề tương thích giữa các engine.',
        ],
      },
      {
        id: 'startup',
        studio: 'Startup Game Team',
        short: 'Startup Game Team',
        role: 'Game Developer',
        when: '01/2023 – 06/2023',
        dates: '01 – 06/2023',
        tools: ['Unity', 'C#', 'Git', 'Agile'],
        text: 'Phát triển cơ chế giải đố cốt lõi, tính năng màn chơi và tích hợp asset cho một prototype game giải đố bằng Unity trong môi trường startup, tích lũy kinh nghiệm thực tế với C#, Git, debug và quy trình agile.',
        after: 'Sau đó, đến hết năm 2024: học Kỹ thuật phần mềm tại VKU, làm Trust Maze (11/2023 – 01/2024) và bắt đầu MAM Mouse Maze (12/2024).',
        picture: 'Cảnh vẽ: trò chơi xếp hình trượt bằng đá ghép thành mặt trăng',
        cv: [
          'Cơ chế giải đố, tính năng màn chơi và tích hợp asset cho một prototype Unity, trong team làm theo agile.',
        ],
      },
    ],
  },
  games: {
    title: 'Dự án cá nhân',
    text: 'Nơi mình thử nghiệm những công nghệ mới nhất như Blockchain, AI và Networking hiệu năng cao.',
    reel: 'Xem nhanh sản phẩm của mình: trong video này mình tự giới thiệu cả bốn game, bằng tiếng Anh.',
    watch: 'Xem video thuyết trình, 6:53',
    play: 'Chơi ngay trên web',
    code: 'Mã nguồn Git',
    video: 'Video gameplay',
    close: 'Đóng video',
    tech: 'Công nghệ',
    features: 'Tính năng chính',
    choose: 'Chọn băng game',
    before: 'Game trước',
    after: 'Game sau',
    list: [
      game(trust, {
        pitch: 'Tối đa năm người, một người là quái vật',
        tags: ['Unity 3D', 'PC', 'Multiplayer online'],
        when: '11/2023 – 01/2024',
        text: 'Game mê cung 3D nhiều người chơi, dùng Photon PUN 2 và Photon Voice cho kết nối thời gian thực và voice chat, tập trung vào lối chơi vừa hợp tác vừa đối kháng.',
        features: [
          ['Kết nối multiplayer', 'Dùng Photon PUN 2 để tạo phòng, đồng bộ người chơi và tương tác thời gian thực, có phòng riêng và hệ thống sảnh chờ, tối đa 5 người mỗi phòng.'],
          ['Hệ thống người chơi và quái vật', 'Thiết kế hệ thống phân vai: một người trở thành quái vật với kỹ năng triệu hồi quái (có thời gian hồi chiêu), những người còn lại phải tìm cổng và né tránh để sống sót.'],
          ['Di chuyển và camera', 'Lập trình di chuyển nhân vật: đi bộ, chạy và xoay camera, đồng bộ qua mạng, với hiệu ứng billboard cho các thành phần UI.'],
          ['Cơ chế gameplay', 'Thêm cổng dịch chuyển để di chuyển có chiến thuật và hệ thống kết thúc trận theo thời gian, phân định bên thắng (con người hay quái vật) dựa trên việc sống sót.'],
          ['Cài đặt phòng', 'Làm menu cài đặt để chỉnh thời lượng của phòng, đồng bộ cho mọi người chơi bằng custom properties của Photon.'],
        ],
        cv: 'Kinh dị 3D online cho PC, tối đa 5 người, một quái vật. Photon PUN 2, Voice.',
      }),
      game(mam, {
        pitch: 'Trộm ba cổ vật của các Thần Chuột',
        tags: ['Unity 3D', 'Mobile', 'Offline'],
        when: '12/2024 – 01/2025',
        text: 'Game mê cung 3D cho mobile với AI chuột thông minh đuổi theo người chơi, tập trung vào gameplay cuốn hút và tối ưu hiệu năng.',
        features: [
          ['AI tìm đường', 'Thiết kế quái vật chuột bằng NavMeshAgent, tìm đường thông minh để truy đuổi người chơi trong mê cung. Đồng bộ animation và âm thanh theo trạng thái của AI.'],
          ['Tối ưu hiệu năng', 'Áp dụng LOD và occlusion culling để tăng hiệu năng trên điện thoại cấu hình thấp, bảo đảm game chạy mượt.'],
          ['Hệ thống radar', 'Làm la bàn và minimap hiển thị hướng của quái vật so với người chơi, cập nhật vị trí theo thời gian thực.'],
          ['Tích hợp Firebase', 'Làm bảng xếp hạng bằng Firebase Realtime Database để lưu và hiển thị điểm khi người chơi về đích, có kiểm tra tên hợp lệ và giao diện xếp hạng.'],
          ['Tích hợp Google AdMob', 'Tích hợp quảng cáo xen kẽ có thưởng (rewarded interstitial) để kiếm tiền cho game, kích hoạt khi người chơi tương tác với vật phẩm thứ ba.'],
          ['Hệ thống lưu/tải', 'Phát triển hệ thống lưu an toàn để lưu và tải vị trí người chơi bằng JSON với mã hóa AES, bảo đảm dữ liệu còn nguyên giữa các lần chơi.'],
          ['Tính năng gameplay', 'Thêm các yếu tố tương tác như thắp đèn có phản hồi trên UI và chức năng reset để xóa dữ liệu lưu và chơi lại từ đầu.'],
        ],
        note: 'Game từng phát hành trên Google Play, trang nay đã đóng.',
        cv: 'Mê cung kinh dị 3D cho Android, từng có trên Google Play: quái dùng NavMesh, minimap, bảng xếp hạng Firebase, AdMob, file lưu mã hóa AES, LOD, occlusion culling.',
      }),
      game(demon, {
        pitch: 'Chim cánh cụt giữa màn chơi đầy bẫy',
        tags: ['Unity 2D', 'Đa nền tảng', 'Offline'],
        when: 'Đầu năm 2025',
        text: 'Game platformer 2D đầy thử thách: một chú chim cánh cụt vượt qua các chướng ngại hiểm hóc, lấy cảm hứng từ game “Level Devil”.',
        features: [
          ['Điều khiển thích ứng', 'Tự nhận diện thiết bị (mobile/PC) và đổi UI linh hoạt giữa nút cảm ứng (cho mobile) và bàn phím (cho PC).'],
          ['Hệ thống bẫy tối ưu', 'Áp dụng Object Pooling cho đạn của bẫy, giảm chi phí khởi tạo và tăng hiệu năng.'],
          ['Quản lý scene bất đồng bộ', 'Dùng Unity Addressables để tải scene hiệu quả và cập nhật catalog.'],
        ],
        cv: 'Platformer 2D chơi ngay trên trình duyệt: điều khiển cho cả điện thoại và PC, đạn của bẫy dùng object pool, scene tải bằng Addressables.',
      }),
      game(quiz, {
        pitch: 'Game đố vui có smart contract phía sau',
        tags: ['Unity 2D', 'WebGL (Web3)', 'Multiplayer online'],
        when: '03/2025 – 04/2025',
        text: 'Tích hợp blockchain (Web3) và ví MetaMask vào một game đố vui nhiều người chơi có sẵn trên Photon Fusion (Fusion-quiz-network-2.0.5), tập trung thử nghiệm các tính năng blockchain theo thời gian thực.',
        features: [
          ['Tích hợp blockchain', 'Thêm hỗ trợ blockchain Ethereum bằng mạng Hardhat, kết nối Unity với smart contract cho chức năng đặt cược.'],
          ['Phát triển smart contract', 'Viết smart contract bằng Solidity để quản lý phiên cược, hành động của người chơi và trả thưởng cho người thắng, với các event như BetPlaced và WinnerPaid.'],
          ['Dựng server', 'Xây dựng server Node.js (server.js) với Web3.js để xử lý giao dịch thanh toán, dùng cấu hình môi trường (config.env) cho API key và địa chỉ contract.'],
          ['Triển khai trong Unity', 'Phát triển bộ xử lý thanh toán trong Unity để kết nối ví MetaMask, hiển thị số dư và thực hiện giao dịch ETH (cược 1 ETH) bằng Thirdweb SDK.'],
        ],
        cv: 'Thêm smart contract đặt cược (Solidity), đăng nhập MetaMask và server Node.js trả thưởng vào game mẫu Fusion quiz của Photon.',
      }),
    ],
  },
  skills: {
    title: 'Kỹ năng chuyên môn',
    text: 'Bộ công cụ nâng cao mình dùng để xây dựng những thế giới game.',
    engines: 'Game engine',
    engineList: [
      { id: 'unity', name: 'Unity', note: 'Mình dùng mỗi ngày' },
      { id: 'cocos', name: 'Cocos Creator', note: 'HIFIVEPLUS, TNT Media & Isocial' },
      { id: 'unreal', name: 'Unreal Engine' },
      { id: 'roblox', name: 'Roblox Studio' },
    ],
    groups: [
      { id: 'programming', name: 'Lập trình', items: ['C#', 'C++', 'Lua', 'Solidity', 'TypeScript', 'JavaScript', 'Node.js'] },
      { id: 'design', name: 'Thiết kế phần mềm', items: ['OOP', 'SOLID', 'Design Patterns (Singleton, Observer)', 'ECS (Entity Component System)'] },
      { id: 'gamedev', name: 'Phát triển game', items: ['2D/3D', 'Đa nền tảng', 'Quản lý scene', 'Game giáo dục', 'Game casual', 'Hệ thống UI'] },
      { id: 'network', name: 'Networking', items: ['Photon PUN 2/Voice/Fusion', 'Multiplayer thời gian thực'] },
      { id: 'mobile', name: 'Mobile', items: ['Android/iOS', 'Phát hành Google Play', 'Tối ưu hiệu năng'] },
      {
        id: 'performance',
        name: 'Hiệu năng',
        items: ['Object Pooling', 'LOD', 'Occlusion Culling', 'Quản lý bộ nhớ', 'ECS (Entity Component System)', 'Job System (IJob, IJobParallelFor)', 'Burst Compiler', 'Unity.Mathematics', 'Unity.Collections'],
      },
      { id: 'web3', name: 'Web3/Blockchain', items: ['Smart Contract', 'MetaMask', 'Hardhat', 'Web3.js'] },
      { id: 'backend', name: 'Backend', items: ['Firebase', 'Mã hóa AES', 'RESTful API', 'Đồng bộ dữ liệu'] },
      { id: 'ai', name: 'AI', items: ['NavMeshAgent', 'Hệ thống theo trạng thái', 'Tìm đường (pathfinding)'] },
      { id: 'money', name: 'Monetization', items: ['Google AdMob', 'Mua hàng trong ứng dụng (IAP)'] },
      { id: 'art', name: '3D/Art', items: ['Dựng mô hình Blender'] },
      { id: 'tools', name: 'Công cụ', items: ['Git', 'Sourcetree', 'Unity Addressables', 'Async Loading', 'Git Submodules', 'Quy trình Hot Update'] },
    ],
    learn: 'Luôn học hỏi và thích nghi với công nghệ mới',
    ai: 'Thế mạnh chính của mình là lập trình. Mình dùng công cụ AI (Claude Code với Unity, AI cho hình ảnh, 3D và âm thanh) để làm nhanh hơn, và kiểm tra lại mọi thứ AI làm ra.',
  },
  about: {
    title: 'Giới thiệu',
    lead: 'Game Developer đầy đam mê, thành thạo nhiều engine, luôn sẵn sàng đón nhận thử thách mới và mở rộng giới hạn của giải trí tương tác.',
    text: 'Mình nghĩ như kỹ sư và nhìn như họa sĩ. Ý tưởng, code, tối ưu, phát hành: mình đã tự đi hết con đường của một game. Giờ mình cần một nơi ổn định để đi đường dài, cùng một team giỏi.',
    goal: {
      title: 'Mục tiêu nghề nghiệp',
      text: 'Là một Game Developer đầy đam mê, mình mong muốn dùng kỹ năng lập trình và sự sáng tạo để làm ra những game chất lượng cao. Với tinh thần cầu tiến, mình đặt mục tiêu tiến bộ thật nhanh, đồng thời đóng góp giải pháp mới và tinh thần hợp tác cho thành công lâu dài của công ty.',
    },
    study: {
      title: 'Học vấn',
      school: 'Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn (VKU)',
      course: 'Kỹ thuật phần mềm',
      when: '2021 – 2026',
      done: 'Đã hoàn thành chương trình học và nhận bằng',
      grade: 'GPA',
      seal: 'Tốt nghiệp',
    },
    facts: {
      title: 'Thông tin cá nhân',
      list: [
        ['born', 'Ngày sinh', '13/03/2003'],
        ['gender', 'Giới tính', 'Nam'],
        ['phone', 'Điện thoại', ''],
        ['mail', 'Email', ''],
        ['place', 'Địa chỉ', 'Đà Nẵng, Việt Nam (UTC+7)'],
        ['linkedin', 'LinkedIn', 'Xem hồ sơ'],
        ['speak', 'Ngôn ngữ', 'Tiếng Việt (bản ngữ), tiếng Anh (giao tiếp)'],
      ],
    },
    desk: {
      still: 'Chiếc máy tính cũ nổi trên mặt nước, màn hình mở ảnh Trần Đăng Tín trong một trình làm game.',
      label: 'Nhấn Enter: cảnh kinh dị 15 giây, có tiếng động và ánh sáng chớp',
      again: 'Nhấn Enter để xem lại cảnh kinh dị',
      skip: 'Bỏ qua',
      quiet: 'Tắt tiếng',
      boo: 'Hù! Mình là Tín đây. Game kinh dị mình cũng làm đấy!',
      words: {
        ...editor,
        rows: [['Engine', 'Unity, C#'], ['Base', 'Đà Nẵng']],
        loading: 'Đang mở Tín.prefab…',
        ready: 'Sẵn sàng. Nhấn Enter để chạy.',
        running: 'Đang chạy…',
        lost: '‘Tín’ không có trong Scene.',
        fixed: 'Đã sửa lỗi. ‘Tín’ ở ngoài này rồi.',
      },
    },
  },
  contact: {
    title: 'Liên hệ',
    lead: 'Sẵn sàng hợp tác? Hãy kết nối và cùng nhau tạo nên điều thật đặc biệt.',
    seek: 'Mình đang tìm studio để gắn bó, ở Đà Nẵng hoặc làm từ xa.',
    mail: 'Email',
    write: 'Viết email',
    copy: 'Sao chép email',
    copied: 'Đã sao chép',
    phone: 'Điện thoại',
    call: 'Gọi',
    linkedin: 'Mạng nghề nghiệp',
    gitlab: 'Mã nguồn các game',
    youtube: 'Video các game',
    cv: 'Tải CV',
    stamp: 'Đà Nẵng',
  },
  cv: {
    title: 'CV của Trần Đăng Tín, Unity Game Developer',
    summary:
      'Unity developer lập trình gameplay, AI kẻ địch và multiplayer bằng C#. Vừa học đại học vừa làm việc với ba công ty và một team startup; có bốn dự án game cá nhân, một game từng phát hành trên Google Play.',
    skills: 'Kỹ năng',
    skillList: [
      ['Mỗi ngày', 'Unity, C#, Git, OOP, SOLID, design pattern'],
      ['Gameplay', 'AI kẻ địch với NavMesh, tìm đường, hệ thống theo trạng thái, combat, economy, UI, 2D và 3D'],
      ['Multiplayer', 'Photon PUN 2, Photon Fusion, Photon Voice'],
      ['Hiệu năng', 'Object pooling, LOD, occlusion culling, quản lý bộ nhớ, Addressables, async loading'],
      ['Mobile', 'Android/iOS, phát hành Google Play, Firebase, AdMob, mua hàng trong ứng dụng'],
      ['Khác', 'Cocos Creator, TypeScript, JavaScript, Solidity, Hardhat, Node.js, Blender, công cụ AI, ECS, Job System, Burst, Unreal Engine, C++, Roblox Studio, Lua'],
    ],
    jobs: 'Kinh nghiệm làm việc',
    games: 'Dự án game cá nhân (2023 đến 2025, khi đang học)',
    study: 'Học vấn',
    about: 'Thông tin cá nhân',
    languages: 'Ngôn ngữ: tiếng Việt (bản ngữ), tiếng Anh (giao tiếp)',
    site: 'Portfolio có video',
    print: 'Tải file PDF',
    back: 'Về trang portfolio',
  },
};

export const content: Record<Lang, Content> = { en, vi };

/**
 * The edition for clients on Upwork. Upwork allows no contact details in a portfolio, nor on a site that the portfolio links to. So this
 * edition has none and leads back to Upwork, and it speaks to clients instead of studios. The words come from his profile there.
 */
export type Client = {
  description: string;
  hero: Pick<Content['hero'], 'line' | 'open' | 'place'>;
  /** the last stone: title and line below it */
  stop: [string, string];
  about: Pick<Content['about'], 'text' | 'goal'>;
  contact: Pick<Content['contact'], 'title' | 'lead' | 'seek' | 'write'>;
  how: string;
  steps: string[];
};
/** these say how to reach him */
export const REACH: FactId[] = ['phone', 'mail', 'linkedin'];
export const clients: Record<Lang, Client> = {
  en: {
    description: 'Portfolio of Trần Đăng Tín, a Unity game developer in Da Nang, Vietnam: work experience, four personal games with a video walkthrough, and skills.',
    hero: { line: 'Give me your idea and an empty project. I’ll give you back a finished game.', open: 'Available for new projects', place: 'Da Nang, Vietnam (UTC+7), working remotely' },
    stop: ['Hire me', 'Message me on Upwork'],
    about: {
      text: 'I think like an engineer and see like an artist. Idea, code, optimization, release: I have walked the whole road of a game on my own, and I can take your idea all the way to a game that is ready to release.',
      goal: {
        title: 'What you get',
        text: 'A full game, or any part of one: gameplay, UI, levels, game economy, ads, in-app purchases, online multiplayer, testing, bug fixing, and builds ready to release. Any genre, for mobile, PC or web.',
      },
    },
    contact: { title: 'Let’s build your game', lead: 'Got a game idea? Even a rough one is enough to start.', seek: 'Tell me the game you have in mind, and I will plan it, build it and test it with you.', write: 'Message me on Upwork' },
    how: 'How I work',
    steps: ['I confirm the requirements with you in writing before I build.', 'I send a short plan and a first playable build early.', 'I test before every delivery and send clear notes about what changed.'],
  },
  vi: {
    description: 'Portfolio của Trần Đăng Tín, Unity Game Developer tại Đà Nẵng: kinh nghiệm làm việc, bốn game cá nhân kèm video thuyết trình và kỹ năng.',
    hero: { line: 'Đưa mình ý tưởng và một project trống, mình trả lại một game hoàn chỉnh.', open: 'Đang nhận dự án mới', place: 'Đà Nẵng, Việt Nam (UTC+7), làm từ xa' },
    stop: ['Hợp tác', 'Nhắn mình trên Upwork'],
    about: {
      text: 'Mình nghĩ như kỹ sư và nhìn như họa sĩ. Ý tưởng, code, tối ưu, phát hành: mình đã tự đi hết con đường của một game, và có thể đưa ý tưởng của bạn tới một game sẵn sàng phát hành.',
      goal: {
        title: 'Bạn nhận được gì',
        text: 'Trọn một game hoặc bất kỳ phần nào của game: gameplay, UI, màn chơi, economy trong game, quảng cáo, mua hàng trong ứng dụng, multiplayer online, kiểm thử, sửa lỗi, và bản build sẵn sàng phát hành. Thể loại nào cũng được, cho mobile, PC hoặc web.',
      },
    },
    contact: { title: 'Cùng làm game của bạn', lead: 'Bạn có ý tưởng game? Mới ở dạng thô cũng đủ để bắt đầu.', seek: 'Kể mình nghe game bạn muốn làm, mình sẽ lên kế hoạch, làm và test cùng bạn.', write: 'Nhắn mình trên Upwork' },
    how: 'Cách mình làm việc',
    steps: ['Xác nhận yêu cầu với bạn bằng văn bản trước khi làm.', 'Gửi sớm một kế hoạch ngắn và bản chơi được đầu tiên.', 'Test trước mỗi lần giao, kèm ghi chú rõ ràng về những gì đã thay đổi.'],
  },
};
