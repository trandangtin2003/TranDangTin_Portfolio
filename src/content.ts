/**
 * Every word on the site and in the CV, in English and Vietnamese.
 * Edit this file, push, and Vercel publishes the change. Email, phone and links are in contact.ts.
 */
export type Lang = 'en' | 'vi';

export type Job = {
  when: string;
  studio: string;
  role: string;
  tools?: string;
  text: string[];
  /** set small: too little to say, or not a job */
  quiet?: boolean;
  /** not a job, so not in the CV's list of jobs */
  study?: boolean;
};

export type Game = {
  id: 'level-demon' | 'mam-mouse-maze' | 'web3-quiz' | 'trust-maze';
  name: string;
  pitch: string;
  kind: string;
  text: string;
  /** where it starts in the presentation video, in seconds */
  start: number;
  code?: string;
  video?: string;
  play?: string;
};

export type Content = {
  title: string;
  description: string;
  nav: { experience: string; games: string; skills: string; contact: string; label: string; skip: string };
  hero: { role: string; text: string; brief: [what: string, where: string]; open: string; place: string; cv: string; watch: string };
  play: {
    region: string;
    title: string;
    about: string;
    click: string;
    tap: string;
    lens: string;
    start: string;
    view: string;
    game: string;
    pause: string;
    resume: string;
    stop: string;
    gems: string;
    seconds: string;
    best: string;
    caught: string;
    bumped: string;
    gate: string;
    won: string;
    again: string;
    keys: string;
  };
  jobs: { title: string; list: Job[]; hop: string };
  games: { title: string; text: string; tryIt: string; watch: string; play: string; code: string; video: string; close: string; list: Game[] };
  skills: { title: string; daily: string; groups: { name: string; text: string; proof?: string }[]; ai: string };
  about: { title: string; text: string; study: { title: string; school: string; course: string; grade: string }; facts: { title: string; list: [string, string][] } };
  contact: { title: string; phone: string; cv: string };
  credit: { text: string; source: string };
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

const id = { demon: 'level-demon', mam: 'mam-mouse-maze', quiz: 'web3-quiz', trust: 'trust-maze' } as const;
const code = (repo: string) => `https://gitlab.com/trandangtin2003/${repo}`;
export const itch = 'https://trandangtin2003.itch.io/level-demon';
const quizVideo = 'https://www.youtube.com/watch?v=szGCMO7iAz4';

const en: Content = {
  title: 'Trần Đăng Tín, Unity Game Developer in Da Nang, Vietnam',
  description: 'Portfolio of Trần Đăng Tín, a Unity game developer in Da Nang, Vietnam. Work experience, four personal games with a video walkthrough, skills and CV.',
  nav: { experience: 'Experience', games: 'Games', skills: 'Skills', contact: 'Contact', label: 'Main menu', skip: 'Skip to content' },
  hero: {
    role: 'Unity Game Developer',
    text: 'I program gameplay, enemy AI and multiplayer in C#. I have worked at DoubleD Studio, HIFIVEPLUS and TNT Media & Isocial, and built three games on my own.',
    brief: ['Gameplay, enemy AI, multiplayer, C#.', 'Worked at DoubleD Studio, HIFIVEPLUS, TNT Media & Isocial.'],
    open: 'Available for game dev roles',
    place: 'Da Nang, Vietnam',
    cv: 'Download CV',
    watch: 'Watch my games, 6:53',
  },
  play: {
    region: 'A small maze game that plays behind the text',
    title: 'You can play this',
    about: 'Inspired by my Unity game MAM Mouse Maze. Made for the web with three.js and Claude Code.',
    click: 'Click the floor to run there. Steal three gems and stay out of sight.',
    tap: 'Tap the floor to run there. Steal three gems and stay out of sight.',
    lens: 'Move the mouse to see paths, colliders and sight lines.',
    start: 'Play',
    view: 'Scene view',
    game: 'Game view',
    pause: 'Pause motion',
    resume: 'Play motion',
    stop: 'Stop playing',
    gems: 'Gems',
    seconds: 's',
    best: 'Best',
    caught: 'Caught. The rat took its gem back.',
    bumped: 'Caught. Shake it off and run.',
    gate: 'All three. Run to the gate!',
    won: 'You got out.',
    again: 'Next maze in a moment',
    keys: 'Arrow keys or WASD also work. Esc stops.',
  },
  jobs: {
    title: 'Work experience',
    list: [
      {
        when: 'May 2026 to now',
        studio: 'Freelance Game Developer',
        role: 'Unity, C#',
        text: ['I build the whole game alone, from an empty project to the delivered build: gameplay, UI and sound. Client work stays private.'],
        quiet: true,
      },
      {
        when: 'Mar to Apr 2026',
        studio: 'DoubleD Studio',
        role: 'Game Developer, freelance',
        tools: 'Unity, C#',
        text: [
          'Hybrid-casual 3D games for phones.',
          'Element Hop, a 3D runner: game design, all code and audio by me. The studio made the art and owns the game.',
          'Player movement, character switching, enemy AI with line of sight, combat and economy for wave modes.',
        ],
      },
      {
        when: 'Nov 2025 to May 2026',
        studio: 'HIFIVEPLUS Technology Solutions JSC',
        role: 'Game Developer',
        tools: 'Cocos Creator',
        text: [
          'New 2D learning mini-games for Beekids (bstories.beekids.edu.vn), for children aged 4 to 10.',
          'Upgrades and optimization of the games on bkids.edu.vn, code reviews and technical support.',
        ],
      },
      {
        when: 'Jun to Sep 2025',
        studio: 'TNT Media & Isocial Co., Ltd',
        role: 'Game Developer',
        tools: 'Unity, Cocos Creator',
        text: ['Put modules, assets and scripts together into playable builds and fixed integration bugs.'],
      },
      { when: 'Jul 2023 to May 2025', studio: 'Studying at VKU', role: 'Software Engineering. My personal games are from these two years.', text: [], quiet: true, study: true },
      {
        when: 'Jan to Jun 2023',
        studio: 'Startup Game Team',
        role: 'Game Developer',
        tools: 'Unity, C#, Git',
        text: ['Puzzle mechanics, level features and asset integration for a Unity prototype, in an agile team.'],
      },
    ],
    hop: 'Watch Element Hop (1:23, no sound)',
  },
  games: {
    title: 'Personal games',
    text: "Three games I built alone, plus a Web3 prototype based on Photon's sample. In the video I walk you through each one, in English.",
    tryIt: 'Play Level Demon in your browser',
    watch: 'Watch the presentation, 6:53',
    play: 'Play in browser',
    code: 'Source code',
    video: 'Gameplay video',
    close: 'Close the video',
    list: [
      {
        id: id.trust,
        name: 'Trust Maze',
        pitch: 'Up to five players, one is the monster',
        kind: '3D online horror for PC. Unity, November 2023 to January 2024.',
        text: 'Photon PUN 2 keeps the players in sync, Photon Voice carries the voice chat. Public rooms, private rooms with a code.',
        start: 277,
        code: code('trust-maze-1'),
      },
      {
        id: id.mam,
        name: 'MAM Mouse Maze',
        pitch: 'Steal three relics from the Rat Gods',
        kind: '3D horror for Android. Unity 2022.3, December 2024 to January 2025.',
        text: 'The monsters chase you with NavMesh agents. Firebase leaderboard, AdMob, LOD and occlusion culling for weaker phones. It was on Google Play; the page is now closed.',
        start: 69,
        code: code('mam-mouse-maze'),
      },
      {
        id: id.demon,
        name: 'Level Demon',
        pitch: 'A penguin against a level full of traps',
        kind: '2D platformer for the browser. Unity 2021.3, May 2025.',
        text: 'Trap projectiles are reused from an object pool. The win scene and updates load through Addressables.',
        start: 16,
        code: code('level-demon'),
        play: itch,
      },
      {
        id: id.quiz,
        name: 'Web3 Quiz',
        pitch: 'A quiz with a smart contract behind it',
        kind: 'Multiplayer prototype. Unity, March to April 2025.',
        text: "Built on Photon's Fusion quiz sample. I added the Solidity contract that holds the stakes, the MetaMask login and a Node.js server that pays the winner.",
        start: 219,
        video: quizVideo,
      },
    ],
  },
  skills: {
    title: 'Skills',
    daily: 'What I work with every day',
    groups: [
      { name: 'Gameplay and AI', text: 'NavMesh, pathfinding, state machines, line of sight, combat, game economy, UI', proof: 'DoubleD Studio, MAM Mouse Maze' },
      { name: 'Multiplayer', text: 'Photon PUN 2, Photon Fusion, Photon Voice, rooms, real-time sync', proof: 'Trust Maze, Web3 Quiz' },
      { name: 'Performance', text: 'Object pooling, LOD, occlusion culling, Addressables, async loading, memory', proof: 'MAM Mouse Maze, Level Demon' },
      { name: 'Mobile', text: 'Android, Google Play release, Firebase, AdMob', proof: 'MAM Mouse Maze, Element Hop' },
      { name: 'Cocos Creator', text: 'TypeScript, JavaScript, 2D mini-games', proof: 'HIFIVEPLUS, TNT Media & Isocial' },
      { name: 'Web3 and backend', text: 'Solidity, Hardhat, MetaMask, Web3.js, Node.js, REST', proof: 'Web3 Quiz' },
      { name: 'Code and tools', text: 'OOP, SOLID, design patterns, Git, Sourcetree, hot update, Blender', proof: 'Level Demon, MAM Mouse Maze' },
      { name: 'Also studied', text: 'ECS, Job System and Burst, Unreal, C++, Roblox Studio, Lua' },
    ],
    ai: 'Programming is my main skill. I use AI tools (Claude Code with Unity, and AI for images, 3D and audio) to work faster, and I review everything they make.',
  },
  about: {
    title: 'About me',
    text: 'I worked at these studios alongside my software engineering studies. I also have a background in art and drawing. Now I want to join one studio, make high-quality games with its team, and keep getting better at it.',
    study: {
      title: 'Education',
      school: 'Vietnam-Korea University of Information and Communication Technology (VKU), Da Nang',
      course: 'Software Engineering, 2021 to 2026. Academic program completed.',
      grade: 'GPA 3.03 / 4.0',
    },
    facts: {
      title: 'Personal details',
      list: [
        ['Born', '13 March 2003'],
        ['Gender', 'Male'],
        ['Lives in', 'Da Nang, Vietnam (UTC+7)'],
        ['Languages', 'Vietnamese (native), English (conversational)'],
      ],
    },
  },
  contact: { title: 'Looking for a studio to join', phone: 'Phone', cv: 'Download CV' },
  credit: {
    text: 'The maze, the rats and the light on this page run live in your browser. The code of the page was written with Claude Code, in TypeScript and three.js.',
    source: 'Source code of this page',
  },
  cv: {
    title: 'CV of Trần Đăng Tín, Unity Game Developer',
    summary:
      'Unity developer who programs gameplay, enemy AI and multiplayer in C#. Has worked with three companies and a startup team alongside university, and built three games alone, one of them released on Google Play.',
    skills: 'Skills',
    skillList: [
      ['Every day', 'Unity, C#, Git'],
      ['Gameplay', 'NavMesh enemy AI, pathfinding, state machines, combat, game economy, UI, 2D and 3D'],
      ['Multiplayer', 'Photon PUN 2, Photon Fusion, Photon Voice'],
      ['Performance', 'Object pooling, LOD, occlusion culling, Addressables, async loading'],
      ['Mobile', 'Android, Google Play, Firebase, AdMob'],
      ['Code', 'OOP, SOLID, design patterns'],
      ['Also used', 'Cocos Creator, TypeScript, JavaScript, Solidity, Node.js, Blender, AI tools'],
      ['Also studied', 'ECS, Job System, Burst, Unreal, C++, Roblox Studio'],
    ],
    jobs: 'Work experience',
    games: 'Personal games (2023 to 2025, while studying)',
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
  nav: { experience: 'Kinh nghiệm', games: 'Game', skills: 'Kỹ năng', contact: 'Liên hệ', label: 'Menu chính', skip: 'Đến nội dung chính' },
  hero: {
    role: 'Unity Game Developer',
    text: 'Mình lập trình gameplay, AI kẻ địch và multiplayer bằng C#. Mình đã làm việc tại DoubleD Studio, HIFIVEPLUS, TNT Media & Isocial và tự làm ba game.',
    brief: ['Gameplay, AI kẻ địch, multiplayer, C#.', 'Đã làm tại DoubleD Studio, HIFIVEPLUS, TNT Media & Isocial.'],
    open: 'Đang tìm việc Game Developer',
    place: 'Đà Nẵng, Việt Nam',
    cv: 'Tải CV',
    watch: 'Xem game mình làm, 6:53',
  },
  play: {
    region: 'Một game mê cung nhỏ chạy phía sau phần chữ',
    title: 'Cảnh này chơi được',
    about: 'Lấy ý tưởng từ game Unity MAM Mouse Maze của mình. Làm cho web bằng three.js và Claude Code.',
    click: 'Bấm xuống sàn để chạy tới đó. Lấy đủ ba viên ngọc, đừng để chuột nhìn thấy.',
    tap: 'Chạm xuống sàn để chạy tới đó. Lấy đủ ba viên ngọc, đừng để chuột nhìn thấy.',
    lens: 'Rê con trỏ để xem đường đi, collider và tầm nhìn.',
    start: 'Chơi',
    view: 'Scene view',
    game: 'Game view',
    pause: 'Dừng chuyển động',
    resume: 'Bật chuyển động',
    stop: 'Thôi chơi',
    gems: 'Ngọc',
    seconds: 'giây',
    best: 'Nhanh nhất',
    caught: 'Bị bắt rồi. Chuột lấy lại viên ngọc của nó.',
    bumped: 'Bị bắt rồi. Chạy tiếp đi!',
    gate: 'Đủ ba viên. Chạy tới cổng!',
    won: 'Thoát rồi!',
    again: 'Mê cung tiếp theo sắp mở',
    keys: 'Dùng phím mũi tên hoặc WASD cũng được. Esc để thôi.',
  },
  jobs: {
    title: 'Kinh nghiệm làm việc',
    list: [
      {
        when: '05/2026 đến nay',
        studio: 'Freelance Game Developer',
        role: 'Unity, C#',
        text: ['Mình tự làm trọn game, từ project trống đến bản build bàn giao: gameplay, UI và âm thanh. Dự án của khách mình giữ kín.'],
        quiet: true,
      },
      {
        when: '03/2026 đến 04/2026',
        studio: 'DoubleD Studio',
        role: 'Game Developer, freelance',
        tools: 'Unity, C#',
        text: [
          'Game mobile 3D thể loại hybrid-casual.',
          'Element Hop, 3D runner: mình làm game design, toàn bộ code và âm thanh. Studio làm art và sở hữu game.',
          'Di chuyển, đổi nhân vật, AI kẻ địch có tầm nhìn, combat và economy cho chế độ wave.',
        ],
      },
      {
        when: '11/2025 đến 05/2026',
        studio: 'HIFIVEPLUS Technology Solutions JSC',
        role: 'Game Developer',
        tools: 'Cocos Creator',
        text: [
          'Làm mini-game học tập 2D mới cho Beekids (bstories.beekids.edu.vn), dành cho trẻ 4 đến 10 tuổi.',
          'Nâng cấp và tối ưu các game trên bkids.edu.vn, review code, hỗ trợ kỹ thuật.',
        ],
      },
      {
        when: '06/2025 đến 09/2025',
        studio: 'TNT Media & Isocial Co., Ltd',
        role: 'Game Developer',
        tools: 'Unity, Cocos Creator',
        text: ['Ghép module, asset và script thành bản build chơi được, sửa bug tích hợp.'],
      },
      { when: '07/2023 đến 05/2025', studio: 'Học tại VKU', role: 'Kỹ thuật phần mềm. Các game cá nhân của mình ra đời trong hai năm này.', text: [], quiet: true, study: true },
      {
        when: '01/2023 đến 06/2023',
        studio: 'Startup Game Team',
        role: 'Game Developer',
        tools: 'Unity, C#, Git',
        text: ['Cơ chế giải đố, tính năng màn chơi và ghép asset cho một prototype Unity, trong team làm việc theo agile.'],
      },
    ],
    hop: 'Xem Element Hop (1:23, không tiếng)',
  },
  games: {
    title: 'Game cá nhân',
    text: 'Ba game mình tự làm một mình, cộng một prototype Web3 dựa trên game mẫu của Photon. Trong video mình giới thiệu từng game, bằng tiếng Anh.',
    tryIt: 'Chơi Level Demon trên trình duyệt',
    watch: 'Xem video thuyết trình, 6:53',
    play: 'Chơi ngay trên web',
    code: 'Mã nguồn',
    video: 'Video gameplay',
    close: 'Đóng video',
    list: [
      {
        id: id.trust,
        name: 'Trust Maze',
        pitch: 'Tối đa năm người, một người là quái vật',
        kind: 'Kinh dị 3D online cho PC. Unity, 11/2023 đến 01/2024.',
        text: 'Photon PUN 2 đồng bộ người chơi, Photon Voice lo voice chat. Có phòng công khai và phòng riêng dùng mã.',
        start: 277,
        code: code('trust-maze-1'),
      },
      {
        id: id.mam,
        name: 'MAM Mouse Maze',
        pitch: 'Trộm ba cổ vật của các Thần Chuột',
        kind: 'Kinh dị 3D cho Android. Unity 2022.3, 12/2024 đến 01/2025.',
        text: 'Quái đuổi theo bằng NavMesh agent. Có bảng xếp hạng Firebase, AdMob, LOD và occlusion culling cho máy yếu. Từng phát hành trên Google Play, trang nay đã đóng.',
        start: 69,
        code: code('mam-mouse-maze'),
      },
      {
        id: id.demon,
        name: 'Level Demon',
        pitch: 'Chim cánh cụt giữa màn chơi đầy bẫy',
        kind: 'Platformer 2D chơi trên web. Unity 2021.3, 05/2025.',
        text: 'Đạn của bẫy được tái sử dụng từ object pool. Scene chiến thắng và bản cập nhật tải bằng Addressables.',
        start: 16,
        code: code('level-demon'),
        play: itch,
      },
      {
        id: id.quiz,
        name: 'Web3 Quiz',
        pitch: 'Game đố vui có smart contract phía sau',
        kind: 'Prototype multiplayer. Unity, 03 đến 04/2025.',
        text: 'Dựa trên game mẫu Fusion quiz của Photon. Mình viết thêm hợp đồng Solidity giữ tiền cược, đăng nhập MetaMask và server Node.js trả thưởng.',
        start: 219,
        video: quizVideo,
      },
    ],
  },
  skills: {
    title: 'Kỹ năng',
    daily: 'Mình dùng mỗi ngày',
    groups: [
      { name: 'Gameplay và AI', text: 'NavMesh, tìm đường, state machine, tầm nhìn của kẻ địch, combat, economy, UI', proof: 'DoubleD Studio, MAM Mouse Maze' },
      { name: 'Multiplayer', text: 'Photon PUN 2, Photon Fusion, Photon Voice, phòng chơi, đồng bộ thời gian thực', proof: 'Trust Maze, Web3 Quiz' },
      { name: 'Tối ưu', text: 'Object pooling, LOD, occlusion culling, Addressables, async loading, bộ nhớ', proof: 'MAM Mouse Maze, Level Demon' },
      { name: 'Mobile', text: 'Android, phát hành Google Play, Firebase, AdMob', proof: 'MAM Mouse Maze, Element Hop' },
      { name: 'Cocos Creator', text: 'TypeScript, JavaScript, mini-game 2D', proof: 'HIFIVEPLUS, TNT Media & Isocial' },
      { name: 'Web3 và backend', text: 'Solidity, Hardhat, MetaMask, Web3.js, Node.js, REST', proof: 'Web3 Quiz' },
      { name: 'Code và công cụ', text: 'OOP, SOLID, design pattern, Git, Sourcetree, hot update, Blender', proof: 'Level Demon, MAM Mouse Maze' },
      { name: 'Đã học thêm', text: 'ECS, Job System và Burst, Unreal, C++, Roblox Studio, Lua' },
    ],
    ai: 'Thế mạnh chính của mình là lập trình. Mình dùng công cụ AI (Claude Code với Unity, AI cho hình ảnh, 3D và âm thanh) để làm nhanh hơn, và kiểm tra lại mọi thứ AI làm ra.',
  },
  about: {
    title: 'Giới thiệu',
    text: 'Mình làm ở các studio trên song song với việc học Kỹ thuật phần mềm. Mình cũng có nền tảng mỹ thuật, hội họa. Giờ mình muốn vào hẳn một studio, cùng team làm ra những game chất lượng và ngày càng giỏi nghề hơn.',
    study: {
      title: 'Học vấn',
      school: 'Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn (VKU), Đà Nẵng',
      course: 'Kỹ thuật phần mềm, 2021 đến 2026. Đã hoàn thành chương trình học.',
      grade: 'GPA 3.03 / 4.0',
    },
    facts: {
      title: 'Thông tin cá nhân',
      list: [
        ['Ngày sinh', '13/03/2003'],
        ['Giới tính', 'Nam'],
        ['Nơi ở', 'Đà Nẵng, Việt Nam (UTC+7)'],
        ['Ngôn ngữ', 'Tiếng Việt (bản ngữ), tiếng Anh (giao tiếp)'],
      ],
    },
  },
  contact: { title: 'Mình đang tìm studio để gắn bó', phone: 'Điện thoại', cv: 'Tải CV' },
  credit: {
    text: 'Mê cung, lũ chuột và ánh sáng trên trang này chạy trực tiếp trong trình duyệt của bạn. Code của trang được viết cùng Claude Code, bằng TypeScript và three.js.',
    source: 'Mã nguồn của trang này',
  },
  cv: {
    title: 'CV của Trần Đăng Tín, Unity Game Developer',
    summary:
      'Unity developer lập trình gameplay, AI kẻ địch và multiplayer bằng C#. Vừa học đại học vừa làm việc với ba công ty và một team startup, tự làm ba game, một game từng phát hành trên Google Play.',
    skills: 'Kỹ năng',
    skillList: [
      ['Mỗi ngày', 'Unity, C#, Git'],
      ['Gameplay', 'AI kẻ địch với NavMesh, tìm đường, state machine, combat, economy, UI, 2D và 3D'],
      ['Multiplayer', 'Photon PUN 2, Photon Fusion, Photon Voice'],
      ['Tối ưu', 'Object pooling, LOD, occlusion culling, Addressables, async loading'],
      ['Mobile', 'Android, Google Play, Firebase, AdMob'],
      ['Code', 'OOP, SOLID, design pattern'],
      ['Đã dùng thêm', 'Cocos Creator, TypeScript, JavaScript, Solidity, Node.js, Blender, công cụ AI'],
      ['Đã học thêm', 'ECS, Job System, Burst, Unreal, C++, Roblox Studio'],
    ],
    jobs: 'Kinh nghiệm làm việc',
    games: 'Game cá nhân (2023 đến 2025, khi đang học)',
    study: 'Học vấn',
    about: 'Thông tin cá nhân',
    languages: 'Ngôn ngữ: tiếng Việt (bản ngữ), tiếng Anh (giao tiếp)',
    site: 'Portfolio có video',
    print: 'Tải file PDF',
    back: 'Về trang portfolio',
  },
};

export const content: Record<Lang, Content> = { en, vi };
