import type { CSSProperties, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cvFile, elementHop, email, links, phone, presentation, site, upwork } from './contact';
import { clients, content, itch, REACH, stops, type Client, type Content, type FactId, type Game, type JobId, type Lang, type SkillId, type Stop } from './content';

/* ---------- small parts ---------- */

const Icon = ({ d, className = 'icon' }: { d: ReactNode; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const icons = {
  pad: (
    <>
      <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01" />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
    </>
  ),
  play: <path d="M7 4.2v15.6L20 12z" fill="currentColor" stroke="none" />,
  talk: <path d="M4 5h16v11h-8l-4.5 4V16H4zM10 8.2v4.6l4-2.3z" />,
  down: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />,
  page: <path d="M6 3h9l4 4v14H6zM9.5 11h6M9.500 15h6" />,
  boat: <path d="M2.500 14.500h19c-1 3.500-3.500 5.500-9.500 5.500s-8.500-2-9.500-5.500zM5.500 11 12 4.500 18.500 11z" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  sound: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9c1.500 2 1.500 4 0 6M18.500 6.500c3 3.500 3 7.500 0 11" />,
  before: <path d="M15 5l-7 7 7 7" />,
  after: <path d="m9 5 7 7-7 7" />,
  below: <path d="m5 9 7 7 7-7" />,
  copy: <path d="M9 9h11v11H9zM15 9V4H4v11h5" />,
  out: <path d="M8 6H5v13h13v-3M12 5h7v7M19 5l-9 9" />,
  /* personal info */
  born: <path d="M4 11h16v9H4zM4 15.500c2 1.500 3.300 1.500 5.300 0 2 1.500 3.400 1.500 5.400 0 2 1.500 3.300 1.500 5.300 0M8 11V7.500M12 11V7.500M16 11V7.500M8 4.500v.01M12 4.500v.01M16 4.500v.01" />,
  gender: (
    <>
      <circle cx="12" cy="7.500" r="3.700" />
      <path d="M4.500 20.500c.6-4.600 3.400-6.700 7.500-6.700s6.900 2.100 7.500 6.700" />
    </>
  ),
  phone: <path d="M6 3h3.500l1.700 4.600-2.300 1.700a12 12 0 0 0 5.800 5.800l1.700-2.300L21 14.500V18a3 3 0 0 1-3 3C10.300 21 3 13.700 3 6a3 3 0 0 1 3-3z" />,
  mail: <path d="M3 5.500h18v13H3zM3 6l9 7 9-7" />,
  place: (
    <>
      <path d="M12 21.500c5-5.500 7-8.800 7-12a7 7 0 0 0-14 0c0 3.200 2 6.500 7 12z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </>
  ),
  linkedin: (
    <>
      <circle cx="7" cy="8" r="2.800" />
      <circle cx="17" cy="8" r="2.800" />
      <circle cx="12" cy="17.500" r="2.800" />
      <path d="M9.800 8h4.400M8.400 10.500l2.200 4.500M15.600 10.500 13.400 15" />
    </>
  ),
  speak: <path d="M3 5h12v9H8.500L5 17v-3H3zM18 9h3v8h-2v3l-3.500-3H11v-.5" />,
  goal: (
    <>
      <path d="M6 21.500V3.500M6 4.500c4-2 7 2 12 0v8c-5 2-8-2-12 0" />
    </>
  ),
  study: <path d="M12 4 1.500 9.500 12 15l10.500-5.500zM6 12v5c3.500 3 8.500 3 12 0v-5M22.500 9.500V16" />,
  /* twelve fields */
  programming: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4.500l-4 15" />,
  design: <path d="M3.500 4h7v6h-7zM13.500 14h7v6h-7zM7 10v7h6.500M17 14V7h-6.500" />,
  network: (
    <>
      <circle cx="12" cy="4.800" r="2.300" />
      <circle cx="4.800" cy="18.500" r="2.300" />
      <circle cx="19.200" cy="18.500" r="2.300" />
      <path d="M12 7.100v5.400M12 12.500 6.200 16.700M12 12.500l5.800 4.200" />
    </>
  ),
  mobile: <path d="M8 2.500h8A1.500 1.500 0 0 1 17.500 4v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500zM11 18.300h2" />,
  performance: <path d="M4 18.500a9 9 0 1 1 16 0M12 15.500 16 9M12 15.500v.01M5.500 13h1.300M12 6.500v1.300" />,
  web3: <path d="M9.500 14.500 14.500 9.500M8 11.500l-2.800 2.800a3.900 3.900 0 0 0 5.500 5.500L13.500 17M10.500 7l2.800-2.800a3.900 3.900 0 0 1 5.500 5.500L16 12.500" />,
  backend: <path d="M4 4.500h16V11H4zM4 13h16v6.500H4zM7.500 7.800v.01M7.500 16.300v.01M11 7.800h6M11 16.300h6" />,
  ai: <path d="M5 9h14v10.500H5zM12 9V5.500M12 4v.01M9.200 13.500v.8M14.800 13.500v.8M2.500 13v3M21.500 13v3" />,
  money: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M14.800 9.200c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.700.8-2.700 2 0 2.900 5.500 1.400 5.500 4.300 0 1.200-1.100 2.100-2.800 2.100-1.300 0-2.400-.5-3-1.600M12 6v12" />
    </>
  ),
  art: <path d="M20.500 3.500c-5.500 1.200-9.500 5.500-11.500 9.500l2 2c4.200-2 8.400-6 9.500-11.500zM8.500 14c-3 0-4 2-4 4 0 1.200-.7 2-2 2 4 1.800 8.500.5 8.500-4" />,
  tools: <path d="M20.500 6.800 17 10.300 13.700 7l3.500-3.500a5 5 0 0 0-6.300 6.300L3.500 17.200a2.300 2.300 0 0 0 3.300 3.300l7.400-7.400a5 5 0 0 0 6.300-6.300z" />,
  gamedev: null as ReactNode,
};
icons.gamedev = icons.pad;
/** One sign for each job, in the corner of its card. */
const suits: Record<JobId, ReactNode> = {
  freelance: icons.boat,
  doubled: <path d="M12 3c1 4 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.300 2-4.300.3 1.500 1 2.300 2 2.800C10 9 10.500 5.500 12 3z" />,
  hifiveplus: <path d="M12 2.500l4.300 2.500v5L12 12.500 7.700 10V5zM7.700 11.500l4.300 2.500v5l-4.300 2.500L3.400 19v-5zM16.300 11.500l4.300 2.500v5l-4.300 2.500L12 19v-5z" />,
  tnt: <path d="M3.500 3.500H11V11H3.500zM13 3.500h7.500V11H13zM3.500 13H11v7.500H3.500zM13 13h7.500v7.500H13z" />,
  startup: <path d="M4 7h4.500a2.300 2.300 0 1 1 4 0H17v4.500a2.300 2.300 0 1 1 0 4V20H4z" />,
};

const youtube = (id: string, start?: number) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;
/** The two sites he worked on, and videos, become links. */
const linked = (text: string) =>
  text.split(/((?:bstories\.beekids|bkids)\.edu\.vn|youtu\.be\/[\w-]+)/).map((part, i) =>
    i % 2 ? (
      <a key={part} href={`https://${part}`} {...away}>
        {part}
      </a>
    ) : (
      part
    ),
  );
/** other sites open beside this one, so that the boat waits */
const away = { target: '_blank', rel: 'noopener' };
/** long names may break after a slash or a dot */
const breaking = (text: string) => text.split(/(?<=[/.])(?=\S)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));
/** Which edition is written, set by render(): for clients on Upwork, or (none) the full one; and the folder that it lies in. */
let client: Client | undefined;
let root = '/';
const home = (lang: Lang) => (lang === 'vi' ? `${root}vi/` : root);

const Loop = ({ name, size, className, label }: { name: string; size: [number, number]; className?: string; label?: string }) => (
  <video
    className={className}
    width={size[0]}
    height={size[1]}
    data-poster={`/media/${name}.webp`}
    muted
    loop
    playsInline
    preload="none"
    data-loop
    aria-label={label}
    aria-hidden={label ? undefined : true}
    tabIndex={-1}
  >
    <source src={`/media/${name}-loop.av1.mp4`} type="video/mp4; codecs=av01.0.05M.10" />
    <source src={`/media/${name}-loop.mp4`} type="video/mp4" />
  </video>
);

/* ---------- the page ---------- */

const mark = (
  <svg className="mark" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M5 25 24 10l19 15q-19 7-38 0z" fill="currentColor" />
    <path d="M7 33h34q-4 9-17 9T7 33z" fill="currentColor" opacity=".72" />
  </svg>
);

const Bar = ({ t, lang }: { t: Content; lang: Lang }) => (
  <header className="bar">
    <a className="brand" href="#top" data-home>
      {mark}
      <span lang="vi">Trần Đăng Tín</span>
    </a>
    <div className="tools">
      <button type="button" className="tool sound on-trip" data-sound aria-pressed="true">
        <i className="bars" aria-hidden="true">
          <b />
          <b />
          <b />
        </i>
        <span>{t.bay.sound}</span>
      </button>
      <div className="views needs-js" role="group" aria-label={t.bay.view}>
        <button type="button" className="tool" data-view="row" aria-pressed="false" aria-label={t.bay.row}>
          <Icon d={icons.boat} />
          <span>{t.bay.row}</span>
        </button>
        <button type="button" className="tool" data-view="read" aria-pressed="false" aria-label={t.bay.read}>
          <Icon d={icons.page} />
          <span>{t.bay.read}</span>
        </button>
      </div>
      {client ? (
        <a className="tool cv" href={upwork} {...away} aria-label={t.contact.write}>
          <Icon d={icons.mail} />
          <span>Upwork</span>
        </a>
      ) : (
        <a className="tool cv" href={cvFile[lang]} download aria-label={t.hero.cv}>
          <Icon d={icons.down} />
          <span>CV</span>
        </a>
      )}
      <span className="lang">
        <a href={home('en')} hrefLang="en" lang="en" aria-label="EN, English" aria-current={lang === 'en' ? 'true' : undefined} data-lang>
          EN
        </a>
        <a href={home('vi')} hrefLang="vi" lang="vi" aria-label="VI, Tiếng Việt" aria-current={lang === 'vi' ? 'true' : undefined} data-lang>
          VI
        </a>
      </span>
    </div>
    <p className="sound-wait on-trip" data-sound-wait hidden>
      {t.bay.soundWait}
    </p>
  </header>
);

const Start = ({ t, lang }: { t: Content; lang: Lang }) => (
  <section className="start" id="top">
    <picture className="poster" data-poster>
      <source media="(max-aspect-ratio: 53/100)" srcSet="/media/bay-tall.webp" width="900" height="1688" />
      <source media="(max-aspect-ratio: 1/1)" srcSet="/media/bay-low.webp" width="920" height="1328" />
      <img
        src="/media/bay.webp"
        width="2000"
        height="860"
        fetchPriority="high"
        alt={lang === 'vi' ? 'Trần Đăng Tín phiên bản hoạt hình 3D ngồi trên chiếc thuyền gỗ giữa vịnh lúc chập tối, cười tươi và vẫy tay chào' : 'Trần Đăng Tín as a 3D cartoon character: he sits in a wooden boat on a bay at dusk, smiles and waves hello.'}
      />
    </picture>
    <div className="start-text">
      <h1 lang="vi">Trần Đăng Tín</h1>
      <p className="role" lang="en">
        {t.hero.role}
      </p>
      <p className="pledge">{t.hero.line}</p>
      <p className="say">{t.hero.text}</p>
      <p className="open">
        {t.hero.open}. {t.hero.place}.
      </p>
      <div className="go on-trip">
        <button type="button" className="button big" data-go>
          <Icon d={icons.boat} />
          {t.bay.begin}
        </button>
        <button type="button" className="button line" data-view="read">
          <Icon d={icons.page} />
          {t.bay.read}
        </button>
      </div>
      <p className="hint on-trip" data-hint>
        <Mouse />
        <span>
          <b data-label data-scroll={t.bay.scroll} data-swipe={t.bay.swipe}>
            {t.bay.wait}
          </b>
          <small className="for-mouse">{t.bay.keys}</small>
        </span>
      </p>
      <div className="go on-read">
        {client ? (
          <a className="button big" href={upwork} {...away}>
            <Icon d={icons.mail} />
            {t.contact.write}
          </a>
        ) : (
          <a className="button big" href={cvFile[lang]} download>
            <Icon d={icons.down} />
            {t.hero.cv}
          </a>
        )}
        <button type="button" className="button big ivory needs-js" data-view="row">
          <Icon d={icons.boat} />
          {t.bay.aboard}
        </button>
        <a className="button line" href={youtube(presentation)} data-watch>
          <Icon d={icons.play} />
          {t.hero.watch}
        </a>
      </div>
    </div>
  </section>
);

/** A mouse whose wheel turns, and for phones a finger that swipes up. */
const Mouse = () => (
  <span className="turn-me" aria-hidden="true">
    <svg className="for-mouse" viewBox="0 0 40 64">
      <rect x="4" y="2" width="32" height="46" rx="16" />
      <path className="keys" d="M20 2v8M4 23h32" />
      <path className="wheel" d="M20 11v7" />
      <path className="down" d="m12 53 8 7 8-7" />
    </svg>
    <svg className="for-touch" viewBox="0 0 48 64">
      <path className="trail" d="M24 30V6M15 14l9-9 9 9" />
      <path className="finger" d="M19 44V31a4.500 4.500 0 0 1 9 0v11l8.500 2.500a4 4 0 0 1 3 4.500L38 58H22L12.500 47.500a3.400 3.400 0 0 1 5-4.600z" />
    </svg>
  </span>
);

/** One part of the portfolio. On the trip a stone opens it; in quick view the five follow each other as one page. */
const Leaf = ({ id, t, title, text, children }: { id: Stop; t: Content; title: string; text?: string; children: ReactNode }) => (
  <section className={`leaf leaf-${id}`} id={id} data-leaf={id} aria-labelledby={`${id}-title`} tabIndex={-1}>
    <div className="view on-read">
      <picture>
        <source media="(max-width: 760px)" srcSet={`/media/stop-${id}-small.webp`} width="900" height="640" />
        <img src={`/media/stop-${id}.webp`} width="2000" height="720" alt="" loading="lazy" />
      </picture>
    </div>
    <div className="board">
      <i className="lotus" aria-hidden="true" />
      <i className="lotus is-low" aria-hidden="true" />
      <header className="head">
        <h2 id={`${id}-title`}>{title}</h2>
        {text && <p>{text}</p>}
      </header>
      {children}
    </div>
  </section>
);

/* ---------- about: a character sheet ---------- */

const About = ({ t, lang }: { t: Content; lang: Lang }) => {
  const value = (id: FactId, text: string) =>
    id === 'phone' ? <a href={`tel:${phone.call}`}>{phone[lang]}</a> : id === 'mail' ? <a href={`mailto:${email}`}>{email}</a> : id === 'linkedin' ? <a href={links.linkedin} {...away}>{text}</a> : text;
  return (
    <Leaf id="about" t={t} title={t.about.title}>
      <div className="sheet">
        <div className="desk" data-desk data-photo="/media/tin-moon.webp" data-words={JSON.stringify(t.about.desk.words)} data-again={t.about.desk.again}>
          <div className="desk-place" data-place>
            {/* only seen where there is no 3D */}
            <img className="desk-still" src="/media/desk.webp" width="1096" height="1134" alt={t.about.desk.still} loading="lazy" />
            <button type="button" className="desk-enter" data-enter aria-label={t.about.desk.label} />
            <p className="boo" data-boo role="status">
              <span>{t.about.desk.boo}</span>
            </p>
            {/* only there while the scene plays */}
            <div className="haunt-tools">
              <button type="button" data-skip-show aria-label={t.about.desk.skip} title={t.about.desk.skip}>
                <Icon d={icons.cross} />
              </button>
              <button type="button" data-quiet aria-pressed="false" aria-label={t.about.desk.quiet} title={t.about.desk.quiet}>
                <Icon d={icons.sound} />
              </button>
            </div>
          </div>
          <div className="desk-foot">
            <p className="desk-name">
              <b lang="vi">Trần Đăng Tín</b>
              <span lang="en">{t.hero.role}</span>
            </p>
          </div>
        </div>
        <div className="story">
          <p className="lead">{t.about.text}</p>
          <p>{t.about.lead}</p>
          <section className="scroll goal">
            <h3>
              <Icon d={icons.goal} />
              {t.about.goal.title}
            </h3>
            <p>{t.about.goal.text}</p>
          </section>
        </div>
      </div>
      <h3 className="over-tags">{t.about.facts.title}</h3>
      <dl className="tags">
        {t.about.facts.list.filter(([id]) => !client || !REACH.includes(id)).map(([id, k, v]) => (
          <div key={id} className={`tag tag-${id}`}>
            <dt>
              <Icon d={icons[id]} />
              {k}
            </dt>
            <dd>{value(id, v)}</dd>
          </div>
        ))}
      </dl>
      <section className="degree">
        <Icon d={icons.study} className="degree-cap" />
        <div>
          <h3>{t.about.study.title}</h3>
          <p className="degree-school">{t.about.study.school}</p>
          <p className="degree-course">
            <b>{t.about.study.course}</b>
            <span>{t.about.study.when}</span>
          </p>
          <p>{t.about.study.done}</p>
        </div>
        <p className="degree-grade">
          <span>{t.about.study.grade}</span>
          <b>3.03</b>
          <span>/ 4.0</span>
        </p>
        <p className="seal" aria-hidden="true">
          <span>VKU</span>
          <small>{t.about.study.seal}</small>
        </p>
      </section>
    </Leaf>
  );
};

/* ---------- experience: a hand of cards ---------- */

const Experience = ({ t }: { t: Content }) => (
  <Leaf id="experience" t={t} title={t.jobs.title} text={t.jobs.text}>
    <div className="deal" data-hand>
      <div className="hand-side">
        <div className="hand" role="group" aria-label={t.jobs.hand}>
          <img className="holds" src="/media/hand-back.webp" width="605" height="739" alt="" loading="lazy" draggable={false} />
          {t.jobs.list.map((job, i) => (
            <button key={job.id} type="button" className={i ? `card card-${job.id}` : `card card-${job.id} is-on`} data-card={i} style={{ '--o': i > 2 ? i - 5 : i, '--z': 8 - 2 * Math.min(i, 5 - i) } as CSSProperties} aria-pressed={i === 0} aria-label={`${job.short}, ${job.when}. ${job.picture}`}>
              <span className="card-face" aria-hidden="true">
                <span className="card-picture">
                  <Loop name={job.id === 'doubled' ? 'element-hop' : `job-${job.id}`} size={job.id === 'doubled' ? [588, 984] : [480, 800]} />
                </span>
                {['', ' is-low'].map((low) => (
                  <span key={low} className={`card-sign${low}`}>
                    <Icon d={suits[job.id]} />
                  </span>
                ))}
                <span className="card-edge">{job.short}</span>
                <span className="card-edge is-right">{job.short}</span>
                {job.game && (
                  <span className="card-play">
                    <Icon d={icons.play} />
                    {job.game.length}
                  </span>
                )}
                <span className="card-plate">
                  <b>{job.short}</b>
                  <span>{job.dates}</span>
                </span>
              </span>
            </button>
          ))}
          <img className="holds is-front" src="/media/hand-front.webp" width="605" height="739" alt="" loading="lazy" draggable={false} />
        </div>
        <div className="turn needs-js">
          <button type="button" className="round" data-turn="-1" aria-label={t.jobs.before}>
            <Icon d={icons.before} />
          </button>
          <p className="count" aria-hidden="true">
            <b data-count>1</b> / {t.jobs.list.length}
          </p>
          <button type="button" className="round" data-turn="1" aria-label={t.jobs.after}>
            <Icon d={icons.after} />
          </button>
          <button type="button" className="button small to-job" data-to-job>
            {t.jobs.read}
            <Icon d={icons.below} />
          </button>
        </div>
      </div>
      <ol className="scroll jobs">
        {t.jobs.list.map((job, i) => (
          <li key={job.id} className={i ? `job job-${job.id}` : `job job-${job.id} is-on`} data-job={i}>
            <span className="job-sign">
              <Icon d={suits[job.id]} />
            </span>
            <p className="when">{job.when}</p>
            <h3>{job.studio}</h3>
            <p className="as">{job.role}</p>
            {job.project && (
              <p className="project">
                {t.jobs.project}: <b>{job.project}</b>
              </p>
            )}
            {job.text && <p className="job-text">{linked(job.text)}</p>}
            {job.list && (
              <ul>
                {job.list.map((line) => (
                  <li key={line}>{linked(line)}</li>
                ))}
              </ul>
            )}
            {job.sites && (
              <div className="job-game job-sites">
                <p>
                  <b>{t.jobs.sites}</b>
                </p>
                {job.sites.map(([name, address]) => (
                  <a key={name} className="button small" href={address} {...away}>
                    <Icon d={icons.out} />
                    {name}
                  </a>
                ))}
              </div>
            )}
            {job.game && (
              <div className="job-game">
                <p>
                  <b>{job.game.name}.</b> {job.game.text}
                </p>
                <a className="button small" href={youtube(elementHop)} data-cinema={elementHop}>
                  <Icon d={icons.play} />
                  {job.game.watch}
                </a>
              </div>
            )}
            <ul className="chips">
              {job.tools.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {job.after && <p className="job-after">{job.after}</p>}
          </li>
        ))}
      </ol>
    </div>
  </Leaf>
);

/* ---------- games: a console in the shape of a boat ---------- */

const Fact = ({ t, game, on }: { t: Content; game: Game; on: boolean }) => (
  <article className={on ? 'fact is-on' : 'fact'} data-fact={game.id}>
    <div className="fact-main">
      <div>
        <h3>{game.name}</h3>
        <p className="fact-pitch">{game.pitch}</p>
        <ul className="chips strong">
          {[...game.tags, game.when].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="fact-text">{game.text}</p>
        {game.note && <p className="fact-note">{game.note}</p>}
      </div>
      <div className="fact-tools">
        <h4>{t.games.tech}</h4>
        <ul className="chips">
          {game.tech.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="fact-links">
          <a className="button small" href={youtube(game.video)} data-film={game.video}>
            <Icon d={icons.play} />
            {t.games.video}, {game.length}
            <span className="sr">, {game.name}</span>
          </a>
          {game.play && (
            <a className="button small" href={game.play} data-play {...away}>
              <Icon d={icons.pad} />
              {t.games.play}
            </a>
          )}
          {!client && (
            <a className="button small line" href={game.code} data-code {...away}>
              <Icon d={icons.code} />
              {t.games.code}
              <span className="sr">, {game.name}</span>
            </a>
          )}
        </p>
      </div>
    </div>
    <div className="fact-list">
      <h4>{t.games.features}</h4>
      <ul className="features">
        {game.features.map(([name, text]) => (
          <li key={name}>
            <b>{name}</b>
            {text}
          </li>
        ))}
      </ul>
    </div>
  </article>
);

const Games = ({ t }: { t: Content }) => (
  <Leaf id="games" t={t} title={t.games.title} text={t.games.text}>
    <div data-games data-video={presentation} data-close={t.games.close}>
      <div className="console">
        <picture>
          <source media="(max-width: 760px)" srcSet="/media/console-tall.webp" width="720" height="850" />
          <img className="shell" src="/media/console.webp" width="2360" height="1000" alt="" loading="lazy" />
        </picture>
        <div className="screen" data-screen>
          {t.games.list.map((g, i) => (
            <Loop key={g.id} name={g.id} size={g.id === 'mam-mouse-maze' ? [1248, 702] : g.id === 'trust-maze' ? [1280, 698] : [960, 540]} className={i ? 'show' : 'show is-on'} />
          ))}
          <a className="button watch" href={youtube(presentation)} data-watch>
            <Icon d={icons.play} />
            {t.games.watch}
          </a>
        </div>
        <button type="button" className="key key-left needs-js" data-step="-1" aria-label={t.games.before} />
        <button type="button" className="key key-right needs-js" data-step="1" aria-label={t.games.after} />
        <button type="button" className="key key-up needs-js" data-step="-1" tabIndex={-1} aria-hidden="true" />
        <button type="button" className="key key-down needs-js" data-step="1" tabIndex={-1} aria-hidden="true" />
        <button type="button" className="key lamp lamp-film needs-js" data-lamp="film" aria-label={t.games.video} title={t.games.video}>
          <Icon d={icons.play} />
        </button>
        {client ? (
          <a className="key lamp lamp-code" href={upwork} {...away} aria-label={t.contact.write} title={t.contact.write}>
            <Icon d={icons.mail} />
          </a>
        ) : (
          <button type="button" className="key lamp lamp-code needs-js" data-lamp="code" aria-label={t.games.code} title={t.games.code}>
            <Icon d={icons.code} />
          </button>
        )}
        <button type="button" className="key lamp lamp-play needs-js" data-lamp="play" aria-label={t.games.play} title={t.games.play}>
          <Icon d={icons.pad} />
        </button>
        <button type="button" className="key lamp lamp-talk needs-js" data-lamp="talk" aria-label={t.games.watch} title={t.games.watch}>
          <Icon d={icons.talk} />
        </button>
      </div>
      <a className="button watch-below" href={youtube(presentation)} data-watch>
        <Icon d={icons.play} />
        {t.games.watch}
      </a>
      <ol className="cases" aria-label={t.games.choose}>
        {t.games.list.map((g, i) => (
          <li key={g.id}>
            <a href={youtube(g.video)} data-chapter={g.id} data-start={g.start} className={i ? 'case' : 'case is-on'}>
              <img src={`/media/${g.id}-thumb.webp`} width="320" height="180" alt="" loading="lazy" />
              <span className="case-name">{g.name}</span>
              <span className="case-pitch">{g.pitch}</span>
              <span className="case-count">
                {g.features.length} {t.games.features.toLowerCase()}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <div className="facts">
        {t.games.list.map((g, i) => (
          <Fact key={g.id} t={t} game={g} on={i === 0} />
        ))}
      </div>
      <p className="reel-line">
        <a href={youtube(presentation)} data-watch>
          <Icon d={icons.play} />
          {t.games.reel}
        </a>
      </p>
    </div>
  </Leaf>
);

/* ---------- skills: a street of lanterns ---------- */

/** Which lanterns hang on which cord, so that the four cords are about equally long. */
const cords: SkillId[][] = [
  ['programming', 'tools', 'art'],
  ['performance', 'web3', 'money'],
  ['gamedev', 'ai', 'backend'],
  ['design', 'network', 'mobile'],
];
const hues: Record<SkillId, string> = { programming: 'amber', performance: 'red', gamedev: 'teal', design: 'violet', tools: 'sky', web3: 'violet', ai: 'rose', network: 'amber', art: 'red', money: 'teal', backend: 'sky', mobile: 'rose' };

const Skills = ({ t }: { t: Content }) => (
  <Leaf id="skills" t={t} title={t.skills.title} text={t.skills.text}>
    <h3 className="sr">{t.skills.engines}</h3>
    <ul className="engines">
      {t.skills.engineList.map((e) => (
        <li key={e.id} className={`engine engine-${e.id}`}>
          <img src={`/media/engine-${e.id}.webp`} width="200" height="200" alt="" loading="lazy" />
          <b>{e.name}</b>
          {e.note && <span>{e.note}</span>}
        </li>
      ))}
    </ul>
    <div className="street">
      {cords.map((cord) => (
        <ul key={cord[0]} className="cord">
          {cord.map((id) => {
            const g = t.skills.groups.find((x) => x.id === id)!;
            return (
              <li key={id} className={`lantern is-${hues[id]}`} data-lantern={id}>
                <div className="silk">
                  <h3>
                    <Icon d={icons[id]} />
                    <span>{breaking(g.name)}</span>
                  </h3>
                  <ul>
                    {g.items.map((x) => (
                      <li key={x}>{breaking(x)}</li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
    <div className="also">
      <p className="learn">{t.skills.learn}</p>
      <p>{t.skills.ai}</p>
    </div>
  </Leaf>
);

/* ---------- contact: a postcard at sunrise ---------- */

const Stamp = ({ t }: { t: Content }) => (
  <div className="stamp" aria-hidden="true">
    <img src="/media/stamp.webp" width="260" height="320" alt="" loading="lazy" />
    <b>{t.contact.stamp}</b>
    <svg className="postmark" viewBox="0 0 220 120">
      <circle cx="62" cy="60" r="50" />
      <circle cx="62" cy="60" r="34" />
      <text x="62" y="58">2026</text>
      <text x="62" y="74" className="small">
        UTC+7
      </text>
      <path d="M118 34q12-9 24 0t24 0 24 0 24 0M120 52q12-9 24 0t24 0 24 0 24 0M120 70q12-9 24 0t24 0 24 0 24 0M118 88q12-9 24 0t24 0 24 0 24 0" />
    </svg>
  </div>
);
const paperBoat = (
  <svg className="paper-boat" viewBox="0 0 120 76" aria-hidden="true">
    <path d="M60 4 32 44h28z" fill="#fff8e6" />
    <path d="M60 4 88 44H60z" fill="#e8d3b4" />
    <path d="M6 38l22 34h64l22-34-26 10-28-6-28 6z" fill="#fff8e6" />
    <path d="M60 42v30h32l22-34-26 10z" fill="#ead6b8" />
  </svg>
);

const Contact = ({ t, lang }: { t: Content; lang: Lang }) => (
  <Leaf id="contact" t={t} title={t.contact.title}>
    <div className="postcard" data-postcard>
      <div className="letter">
        <p className="letter-lead">{t.contact.lead}</p>
        <p>{t.contact.seek}</p>
        <p className="letter-buttons">
          <a className="button" href={`mailto:${email}`} data-write>
            <Icon d={icons.mail} />
            {t.contact.write}
          </a>
          <button type="button" className="button line needs-js" data-copy={email} data-done={t.contact.copied}>
            <Icon d={icons.copy} />
            <span data-label>{t.contact.copy}</span>
          </button>
          <a className="button line" href={cvFile[lang]} download>
            <Icon d={icons.down} />
            {t.contact.cv}
          </a>
        </p>
        <p className="sign" lang="vi">
          Trần Đăng Tín
        </p>
      </div>
      <div className="address">
        <Stamp t={t} />
        <dl>
          <div>
            <dt>
              <Icon d={icons.mail} />
              {t.contact.mail}
            </dt>
            <dd>
              <a className="mail" href={`mailto:${email}`}>
                {email}
              </a>
            </dd>
          </div>
          <div>
            <dt>
              <Icon d={icons.phone} />
              {t.contact.phone}
            </dt>
            <dd>
              <a className="tel" href={`tel:${phone.call}`}>
                {phone[lang]}
              </a>
            </dd>
          </div>
          <div>
            <dt>
              <Icon d={icons.linkedin} />
              LinkedIn
            </dt>
            <dd>
              <a href={links.linkedin} {...away}>{t.contact.linkedin}</a>
            </dd>
          </div>
          <div>
            <dt>
              <Icon d={icons.code} />
              GitLab
            </dt>
            <dd>
              <a href={links.gitlab} {...away}>{t.contact.gitlab}</a>
            </dd>
          </div>
          <div>
            <dt>
              <Icon d={icons.play} />
              YouTube
            </dt>
            <dd>
              <a href={links.youtube} {...away}>{t.contact.youtube}</a>
            </dd>
          </div>
        </dl>
      </div>
      {paperBoat}
    </div>
  </Leaf>
);

/** For clients on Upwork: no address, only the way back to Upwork, and how he works. */
const Hire = ({ t, on }: { t: Content; on: Client }) => (
  <Leaf id="contact" t={t} title={t.contact.title}>
    <div className="postcard hire">
      <div className="letter">
        <p className="letter-lead">{t.contact.lead}</p>
        <p>{t.contact.seek}</p>
        <p className="letter-buttons">
          <a className="button" href={upwork} {...away}>
            <Icon d={icons.mail} />
            {t.contact.write}
          </a>
        </p>
        <p className="sign" lang="vi">
          Trần Đăng Tín
        </p>
      </div>
      <div className="address">
        <Stamp t={t} />
        <h3 className="how">{on.how}</h3>
        <ol className="steps">
          {on.steps.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </div>
      {paperBoat}
    </div>
  </Leaf>
);

const Home = ({ t, lang }: { t: Content; lang: Lang }) => (
  <>
    <a className="skip" href="#leaves" data-skip>
      {t.nav.skip}
    </a>
    <div className="bay" data-bay />
    {/* the water under the parts, with koi in it; an open stone takes it along */}
    <div className="pool" data-pool aria-hidden="true" />
    <Bar t={t} lang={lang} />
    <main>
      <Start t={t} lang={lang} />
      <div className="way on-trip" data-way />
      <div className="leaves" id="leaves" data-leaves>
        <About t={t} lang={lang} />
        <Experience t={t} />
        <Games t={t} />
        <Skills t={t} />
        {client ? <Hire t={t} on={client} /> : <Contact t={t} lang={lang} />}
      </div>
    </main>
    {/* on the trip: where the boat is, and the way to every stone */}
    <nav className={client ? 'river for-clients' : 'river'} aria-label={t.nav.label}>
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 20c50-16 100-16 150 0s100 16 150 0 100-16 150 0 100 16 150 0 100-16 150 0 100 16 150 0 50-8 100 0" />
      </svg>
      <span className="raft on-trip" data-raft aria-hidden="true">
        {mark}
      </span>
      <ol>
        {stops.map((id) => (
          <li key={id}>
            <a href={`#${id}`} data-stop={id} data-carved={t.bay.stops[id][1]}>
              <span>{t.bay.stops[id][0]}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
    {/* the boy says what to do; a sign shows where the next stone is */}
    <p className="bubble on-trip" data-bubble data-hello={t.bay.hello} data-call={t.bay.call} data-call-touch={t.bay.callTouch} data-end={t.bay.end} data-more={t.bay.more} data-more-touch={t.bay.moreTouch} aria-hidden="true">
      <Mouse />
      <span data-label />
    </p>
    <p className="beacon on-trip" data-beacon aria-hidden="true">
      <b data-label />
      <span data-far />
    </p>
    <div className="open-stone on-trip" data-open hidden>
      <button type="button" className="button">
        {t.bay.open}
        <span className="sr" data-label />
      </button>
      <button type="button" className="button small again" data-again hidden>
        {t.bay.again}
      </button>
      <p data-rest aria-hidden="true">
        <span className="for-mouse">{t.bay.rest}</span>
        <span className="for-touch">{t.bay.restTouch}</span>
      </p>
    </div>
    <dialog className="stone" data-stone aria-labelledby="about-title">
      <div className="stone-bar">
        <p data-title aria-hidden="true" />
        <button type="button" className="button shut-stone" data-shut>
          <Icon d={icons.boat} />
          {t.bay.close}
        </button>
      </div>
      <div data-body />
      <p className="onward">
        <button type="button" className="button" data-next>
          <Icon d={icons.boat} />
          {t.bay.next} <span data-label />
        </button>
      </p>
    </dialog>
    {/* quick view: the way back to the boat is always there */}
    <button type="button" className="aboard on-read needs-js" data-view="row" data-aboard data-from={t.bay.from}>
      {mark}
      <b>{t.bay.aboard}</b>
      <small data-label />
    </button>
    <dialog className="cinema" data-cinema-room>
      <div data-film-place />
      <button type="button" className="tool">
        <Icon d={icons.cross} />
        {t.games.close}
      </button>
    </dialog>
    <p className="feed-tip" data-feed-tip aria-hidden="true">
      {t.bay.feed}
    </p>
    <div className="veil" data-veil aria-hidden="true" />
  </>
);

/* ---------- the CV, one A4 page ---------- */

const Cv = ({ t, lang }: { t: Content; lang: Lang }) => {
  const short = (url: string) => decodeURI(url.replace(/^https:\/\/(www\.)?/, ''));
  return (
    <>
      <nav className="cv-bar">
        <a href={home(lang)}>{t.cv.back}</a>
        <a className="button small" href={cvFile[lang]} download>
          <Icon d={icons.down} />
          {t.cv.print}
        </a>
      </nav>
      <main className="sheet">
        <header>
          <h1 lang="vi">Trần Đăng Tín</h1>
          <p className="cv-role">{t.hero.role}</p>
          <p className="cv-links">
            <a href={`mailto:${email}`}>{email}</a>
            <a href={`tel:${phone.call}`}>{phone[lang]}</a>
            <span>{t.hero.place}</span>
            <a href={links.gitlab}>{short(links.gitlab)}</a>
          </p>
          <p className="cv-links">
            <a href={site + home(lang)}>
              {t.cv.site}: {short(site)}
            </a>
            <a href={links.linkedin}>{short(links.linkedin)}</a>
          </p>
        </header>
        <p className="cv-summary">{t.cv.summary}</p>
        <section>
          <h2>{t.cv.jobs}</h2>
          {t.jobs.list.map((j) => (
            <article key={j.id}>
              <h3>
                {j.role}, {j.studio.replace('Joint Stock Company', 'JSC')}
                <small>{j.tools.slice(0, j.id === 'hifiveplus' ? 1 : 2).join(', ')}</small>
              </h3>
              <p className="cv-when">{j.when}</p>
              <ul>
                {j.cv.map((line) => (
                  <li key={line}>{linked(line)}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
        <section>
          <h2>{t.cv.games}</h2>
          {t.games.list.map((g) => (
            <p key={g.id} className="cv-game">
              <b>{g.name}</b> ({g.when}). {g.cv} {g.play && <a href={itch}>{short(itch)}</a>}
            </p>
          ))}
          <p className="cv-game">
            <a href={youtube(presentation)}>
              {t.games.watch}: youtu.be/{presentation}
            </a>
          </p>
        </section>
        <section>
          <h2>{t.cv.skills}</h2>
          <dl>
            {t.cv.skillList.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>{t.cv.study}</h2>
          <p>
            <b>{t.about.study.school}</b>
          </p>
          <p>
            {t.about.study.course}, {t.about.study.when}. {t.about.study.done}. {t.about.study.grade} 3.03 / 4.0
          </p>
          <p>{t.cv.languages}</p>
          {lang === 'vi' && (
            <p>
              {t.about.facts.list
                .slice(0, 2)
                .map(([, k, v]) => `${k}: ${v}`)
                .join('. ')}
            </p>
          )}
        </section>
      </main>
    </>
  );
};

/* ---------- documents ---------- */

/** No contact details here, not even in what only machines read, and no way to the full site. Search engines list the full site only. */
function forClients(lang: Lang, on: Client, origin?: string) {
  const full = content[lang];
  const t: Content = {
    ...full,
    description: on.description,
    hero: { ...full.hero, ...on.hero },
    bay: { ...full.bay, stops: { ...full.bay.stops, contact: on.stop } },
    about: { ...full.about, ...on.about },
    contact: { ...full.contact, ...on.contact },
  };
  const head = renderToStaticMarkup(
    <>
      <title>{t.title}</title>
      <meta name="description" content={t.description} />
      <meta name="robots" content="noindex" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={t.title} />
      <meta property="og:description" content={t.description} />
      {origin && (
        <>
          <meta property="og:url" content={origin + home(lang)} />
          <meta property="og:image" content={`${origin}/og-clients.jpg`} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta name="twitter:card" content="summary_large_image" />
        </>
      )}
    </>,
  );
  return { head, body: renderToStaticMarkup(<Home t={t} lang={lang} />) };
}

/** `folder`: where the edition for clients on Upwork lies; `origin`: the address of its own site, if it has one. */
export function render(page: 'home' | 'cv', lang: Lang, folder?: string, origin?: string) {
  client = folder ? clients[lang] : undefined;
  root = folder ?? '/';
  if (client) return forClients(lang, client, origin);
  const t = content[lang];
  const path = (l: Lang) => `${site}${home(l)}${page === 'cv' ? 'cv/' : ''}`;
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Trần Đăng Tín',
    alternateName: ['Tran Dang Tin', 'TínDev'],
    jobTitle: 'Unity Game Developer',
    url: site,
    email: `mailto:${email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Da Nang', addressCountry: 'VN' },
    alumniOf: 'Vietnam-Korea University of Information and Communication Technology',
    sameAs: [links.linkedin, links.gitlab, links.youtube],
  };
  const title = page === 'cv' ? t.cv.title : t.title;
  const head = renderToStaticMarkup(
    <>
      <title>{title}</title>
      <meta name="description" content={t.description} />
      <link rel="canonical" href={path(lang)} />
      <link rel="alternate" hrefLang="en" href={path('en')} />
      <link rel="alternate" hrefLang="vi" href={path('vi')} />
      <link rel="alternate" hrefLang="x-default" href={path('en')} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={t.description} />
      <meta property="og:url" content={path(lang)} />
      <meta property="og:image" content={`${site}/og.jpg`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content={lang === 'vi' ? 'vi_VN' : 'en_US'} />
      <meta name="twitter:card" content="summary_large_image" />
      {page === 'home' && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />}
    </>,
  );
  const body = renderToStaticMarkup(page === 'cv' ? <Cv t={t} lang={lang} /> : <Home t={t} lang={lang} />);
  return { head, body };
}
