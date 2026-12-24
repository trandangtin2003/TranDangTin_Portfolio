import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { links } from './contact';
import {
  contact,
  contract,
  cv,
  elementHop,
  experience,
  hero,
  levelDemon,
  mam,
  process,
  quiz,
  site,
  tools,
  trustMaze,
  type Game,
  type Label,
  type Video,
} from './content';

/* ---------- small parts ---------- */

const Play = () => (
  <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 2.6v14.8L17.5 10z" fill="currentColor" />
  </svg>
);

const STAR = 'm10 1.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L10 14.8l-5.3 2.9 1.1-5.9L1.5 7.7l5.9-.8z';

const Stars = () => (
  <span className="stars" role="img" aria-label="5 out of 5 stars">
    {[0, 1, 2, 3, 4].map((i) => (
      <svg key={i} viewBox="0 0 20 20" aria-hidden="true">
        <path d={STAR} fill="currentColor" />
      </svg>
    ))}
  </span>
);

const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 3 29 10.2 16 17.4 3 10.2z" fill="#8DB51C" />
    <path d="M3 10.2 16 17.4V29L3 21.8z" fill="#F4581C" />
    <path d="M29 10.2 16 17.4V29l13-7.2z" fill="#1E63E9" />
  </svg>
);

/** Opens the video on this page. Without JavaScript it is a normal link to YouTube. */
const Watch = ({ video, name, className = 'button button-plain' }: { video: Video; name: string; className?: string }) => (
  <a
    className={className}
    href={`https://www.youtube.com/watch?v=${video.id}${video.start ? `&t=${video.start}s` : ''}`}
    data-video={video.id}
    data-start={video.start}
    data-tall={video.tall ? '' : undefined}
    data-title={`${name} gameplay`}
  >
    <Play />
    <span>
      Watch gameplay <span className="length">({video.length})</span>
      <span className="hidden"> of {name}</span>
    </span>
  </a>
);

const Built = ({ items }: { items: [string, string][] | string[][] }) => (
  <dl className="built">
    {items.map(([what, how]) => (
      <div key={what}>
        <dt>{what}</dt>
        <dd>{how}</dd>
      </div>
    ))}
  </dl>
);

const times = (windows?: [number, number][]) => windows?.map((w) => w.join('-')).join(' ');

/** A silent gameplay loop. It plays only while it is on screen and can be paused. */
const Loop = ({
  name,
  alt,
  width,
  height,
  labels = [],
  credit,
}: {
  name: string;
  alt: string;
  width: number;
  height: number;
  labels?: Label[];
  credit?: string;
}) => {
  /* The still picture is second 0 of the loop. Labels for later moments start hidden. */
  const off = ({ during }: Label) => (during && !during.some(([from]) => from === 0) ? '' : undefined);
  return (
    <div className="loop">
      <div className="scene" style={{ aspectRatio: `${width} / ${height}` }}>
        <video muted loop playsInline preload="none" poster={`/media/${name}.webp`} width={width} height={height} aria-label={alt} data-loop>
          <source src={`/media/${name}-loop.av1.mp4`} type='video/mp4; codecs="av01.0.05M.10"' />
          <source src={`/media/${name}-loop.mp4`} type="video/mp4" />
        </video>
        {labels.length > 0 && (
          <>
            <svg className="label-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {labels.map((l) => (
                <line
                  key={l.text}
                  x1={l.at[0] + (l.align === 'left' ? 6 : l.align === 'right' ? -6 : 0)}
                  y1={l.at[1]}
                  x2={(l.to ?? l.at)[0]}
                  y2={(l.to ?? l.at)[1]}
                  data-wide={l.wide ? '' : undefined}
                  data-off={off(l)}
                />
              ))}
            </svg>
            <ul className="labels" aria-label="What I built in this scene">
              {labels.map((l) => (
                <li
                  key={l.text}
                  style={{ '--x': `${l.at[0]}%`, '--y': `${l.at[1]}%` } as CSSProperties}
                  data-align={l.align}
                  data-lit={times(l.lit)}
                  data-during={times(l.during)}
                  data-wide={l.wide ? '' : undefined}
                  data-off={off(l)}
                >
                  {l.text}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="loop-bar">
        {credit && <span className="credit">{credit}</span>}
        <button className="loop-toggle" type="button" hidden aria-label={`Pause ${name}`}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path className="when-playing" d="M5 3h3.6v14H5zM11.4 3H15v14h-3.6z" fill="currentColor" />
            <path className="when-paused" d="M5 2.6v14.8L17.5 10z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
};

const Code = ({ game }: { game: Game }) => (
  <a className="text-link" href={game.code}>
    <span className="hidden">{game.name}: </span>Source code on GitLab
  </a>
);

/* ---------- the page ---------- */

function Home() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <header className="top" data-top>
        <a className="brand" href="#top">
          <Mark />
          {site.name}
        </a>
        <nav aria-label="Main">
          <a href="#element-hop">Games</a>
          <a href="#client-work">Client work</a>
          <a href="#experience">Experience</a>
          <a href="/cv/">CV</a>
        </nav>
        <a className="button button-small" href="#contact">
          Hire me
        </a>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="hero-text">
            <h1>
              {hero.title.map((line) => (
                <span key={line}>{line} </span>
              ))}
            </h1>
            <p className="lead">{hero.intro}</p>
            <p className="hero-open">{hero.open}</p>
            <div className="actions">
              <a className="button" href="#contact">
                Hire me
              </a>
              <a className="button button-plain for-keys" href="#play">
                <Play />
                Play a game
              </a>
              <a className="button button-plain for-touch" href="#element-hop">
                See my games
              </a>
            </div>
            <a className="hero-review" href="#client-work">
              <Stars />
              <span>
                “{hero.review.quote}” <span className="soft">{hero.review.by}</span>
              </span>
            </a>
          </div>
          <Loop
            name="element-hop"
            alt="Element Hop gameplay: a leopard runs along a track of grass, lava and water tiles"
            width={588}
            height={984}
            labels={elementHop.labels}
            credit={elementHop.credit}
          />
        </section>

        <section className="hop" id="element-hop">
          <div className="wrap hop-grid">
            <div className="hop-text">
              <h2>{elementHop.name}</h2>
              <p className="lead">{elementHop.line}</p>
              <p>{elementHop.text}</p>
              <Built items={elementHop.built} />
              <div className="actions">
                <Watch video={elementHop.video} name={elementHop.name} className="button" />
              </div>
              <p className="facts">{elementHop.facts}</p>
            </div>
            <ul className="screens">
              {(
                [
                  ['menu', 'Element Hop main menu with the leopard logo'],
                  ['map', 'Element Hop level map with twelve levels and star ratings'],
                  ['win', 'Element Hop victory screen with three stars'],
                ] as const
              ).map(([n, alt]) => (
                <li key={n}>
                  <img src={`/media/element-hop-${n}.webp`} alt={alt} width={440} height={934} loading="lazy" decoding="async" />
                </li>
              ))}
            </ul>
            <nav className="more" aria-label="More games">
              <span>More games:</span>
              {[levelDemon, trustMaze, mam, quiz].map((game) => (
                <a key={game.id} href={`#${game.id}`}>
                  {game.name}
                </a>
              ))}
            </nav>
          </div>
        </section>

        <section className="client" id="client-work">
          <div className="wrap">
            <h2>
              {contract.title.map((line) => (
                <span key={line}>{line} </span>
              ))}
            </h2>
            <div className="client-text">
              <p className="lead">{contract.text}</p>
              <p>{contract.deliveries}</p>
              <p>{contract.facts}</p>
            </div>
            <ol className="map">
              {contract.milestones.map((m, i) => (
                <li key={m.name}>
                  <span className="node">
                    {i + 1}
                    {m.due && (
                      <svg className="node-star" viewBox="0 0 20 20" role="img" aria-label="deadline met">
                        <path d={STAR} />
                      </svg>
                    )}
                  </span>
                  <span className="node-name">{m.name}</span>
                  <span className="node-date">{m.approved}</span>
                </li>
              ))}
            </ol>
            <p className="map-legend">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d={STAR} />
              </svg>
              {contract.legend}
            </p>
            <p className="map-note">{contract.note}</p>
            <figure className="review">
              <Stars />
              <blockquote>“{contract.quote}”</blockquote>
              <figcaption>{contract.quoteBy}</figcaption>
            </figure>
          </div>
        </section>

        <section className="process" id="process">
          <div className="wrap">
            <h2>{process.title}</h2>
            <ol className="steps">
              {process.steps.map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <div className="ai">
              <h3>{process.ai.title}</h3>
              <p>{process.ai.text}</p>
            </div>
          </div>
        </section>

        <section className="demon" id="level-demon">
          <div className="wrap">
            <div className="game-head">
              <h2>{levelDemon.name}</h2>
              <p className="lead">
                {levelDemon.line} <span className="for-touch">{levelDemon.onPhone}</span>
              </p>
            </div>
            <div className="demon-grid">
              <div>
                <div className="play" id="play" data-play={levelDemon.embed}>
                  <img src="/media/level-demon.webp" alt="Level Demon: a penguin on a spiked ice platform next to an igloo" width={960} height={540} loading="lazy" decoding="async" />
                  <a className="button button-big for-keys" href={levelDemon.itch}>
                    <Play />
                    Play Level Demon
                  </a>
                  <Watch video={levelDemon.video} name={levelDemon.name} className="button for-touch" />
                </div>
                <p className="controls for-keys">
                  {levelDemon.controls}{' '}
                  <button type="button" className="button-line" data-stop hidden>
                    Stop the game
                  </button>
                </p>
              </div>
              <div className="demon-text">
                <p>{levelDemon.text}</p>
                <Built items={levelDemon.built} />
                <div className="actions">
                  <Watch video={levelDemon.video} name={levelDemon.name} className="button button-plain for-keys" />
                  <Code game={levelDemon} />
                </div>
                <p className="facts">{levelDemon.facts}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="trust" id="trust-maze">
          <Loop
            name="trust-maze"
            alt="Trust Maze gameplay: a player takes a teleport gate, chases another player and turns into the monster"
            width={1280}
            height={698}
            labels={trustMaze.labels}
          />
          <div className="wrap trust-text">
            <div>
              <h2>{trustMaze.name}</h2>
              <p className="lead">{trustMaze.line}</p>
              <p>{trustMaze.text}</p>
              <div className="actions">
                <Watch video={trustMaze.video} name={trustMaze.name} />
                <Code game={trustMaze} />
              </div>
              <p className="facts">{trustMaze.facts}</p>
            </div>
            <Built items={trustMaze.built} />
          </div>
        </section>

        <section className="mam" id="mam-mouse-maze">
          <div className="wrap">
            <div className="game-head">
              <h2>{mam.name}</h2>
              <p className="lead">{mam.line}</p>
            </div>
            <Loop
              name="mam-mouse-maze"
              alt="MAM Mouse Maze gameplay: running through a stone maze while a radar shows three monsters"
              width={960}
              height={436}
              labels={mam.labels}
            />
            <div className="mam-grid">
              <div>
                <p>{mam.text}</p>
                <div className="actions">
                  <Watch video={mam.video} name={mam.name} />
                  <Code game={mam} />
                </div>
                <p className="facts">{mam.facts}</p>
              </div>
              <Built items={mam.built} />
            </div>
          </div>
        </section>

        <section className="quiz" id="web3-quiz">
          <div className="wrap quiz-grid">
            <div className="quiz-text">
              <h2>{quiz.name}</h2>
              <p className="lead">{quiz.line}</p>
              <p>{quiz.text}</p>
              <Built items={quiz.built} />
              <div className="actions">
                <Watch video={quiz.video} name={quiz.name} />
                <Code game={quiz} />
              </div>
              <p className="facts">{quiz.facts}</p>
            </div>
            <figure className="match">
              <div>
                <img src="/media/quiz-player-1.webp" alt="Player one picks Yuan, the right answer" width={630} height={326} loading="lazy" decoding="async" />
                <img src="/media/quiz-player-2.webp" alt="Player two picks Yen, a wrong answer to the same question" width={630} height={326} loading="lazy" decoding="async" />
              </div>
              <figcaption>Two players in one match. The contract holds both bets: 2 ETH.</figcaption>
            </figure>
          </div>
        </section>

        <section className="experience" id="experience">
          <div className="wrap experience-grid">
            <div>
              <h2>{experience.title}</h2>
              <ol className="jobs">
                {[...experience.jobs, experience.school].map((job) => (
                  <li key={job.place}>
                    <h3>{job.place}</h3>
                    <p className="job-role">
                      {job.role}, <span>{job.when}</span>
                    </p>
                    <p>
                      {job.text}
                      {job.link && (
                        <>
                          {' '}
                          <a href={job.link.href}>{job.link.text}</a>
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="tools">
              <h2>{tools.title}</h2>
              <dl>
                {tools.list.map(([tool, where]) => (
                  <div key={tool}>
                    <dt>{tool}</dt>
                    <dd>{where}</dd>
                  </div>
                ))}
              </dl>
              <p>{tools.also}</p>
              <a className="button button-plain" href={links.cv} download>
                Download CV (PDF, one page)
              </a>
            </div>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="wrap contact-grid">
            <div className="contact-text">
              <h2>{contact.title}</h2>
              <p className="lead">{contact.text}</p>
              <div className="actions">
                <a className="button button-big" href={`mailto:${links.email}`}>
                  Email me
                </a>
                <span className="email">
                  <span>{links.email}</span>
                  <button type="button" className="button-line" data-copy={links.email} hidden>
                    Copy
                  </button>
                </span>
              </div>
              <ul className="profiles">
                <li>
                  <a href={links.linkedin}>LinkedIn</a>
                </li>
                <li>
                  <a href={links.gitlab}>GitLab</a>
                </li>
                <li>
                  <a href={links.youtube}>YouTube</a>
                </li>
                <li>
                  <a href="/cv/">CV</a>
                </li>
              </ul>
              <div className="person">
                <img src="/media/dang.webp" alt="Portrait of Dang" width={480} height={480} loading="lazy" decoding="async" />
                <p>
                  <strong lang="vi">{contact.person}</strong>
                  <br />
                  {contact.where}
                </p>
              </div>
            </div>
            <img className="goal" src="/media/element-hop-goal.webp" alt="" width={588} height={920} loading="lazy" decoding="async" />
          </div>
        </section>
      </main>

      <dialog className="lightbox" aria-label="Gameplay video">
        <button type="button" className="lightbox-close" autoFocus>
          Close
        </button>
        <div className="lightbox-frame" />
      </dialog>
    </>
  );
}

/* ---------- CV, one printed page ---------- */

const projects = { mam, trustMaze, levelDemon, quiz };

/** Links after a name, in brackets: "MAM Mouse Maze, Android (video, code)". */
const Links = ({ list }: { list: string[][] }) => (
  <span className="links">
    {' ('}
    {list.map(([text, href], i) => (
      <Fragment key={href}>
        {i > 0 && ', '}
        <a href={href}>{text}</a>
      </Fragment>
    ))}
    )
  </span>
);

/** Turns [text](address) inside a sentence into a link. */
const linked = (text: string) =>
  text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const link = part.match(/^\[(.+)\]\((.+)\)$/);
    return link ? (
      <a key={i} href={link[2]}>
        {link[1]}
      </a>
    ) : (
      part
    );
  });

function Cv() {
  return (
    <>
      <nav className="bar" aria-label="CV">
        <a href="/">Back to the games</a>
        <a href={links.cv} download>
          Download PDF
        </a>
      </nav>
      <main className="sheet">
        <header>
          <h1>{cv.name}</h1>
          <p className="role">{cv.role}</p>
          <ul>
            <li>{cv.where}</li>
            <li>
              <a href={`mailto:${links.email}`}>{links.email}</a>
            </li>
            <li>
              <a href={site.url}>{site.url.replace('https://', '')}</a>
            </li>
            <li>
              <a href={links.linkedin}>LinkedIn</a>
            </li>
            <li>
              <a href={links.gitlab}>GitLab</a>
            </li>
          </ul>
        </header>
        <p>{cv.summary}</p>
        <section>
          <h2>Experience</h2>
          {cv.jobs.map((job) => (
            <article key={job.place}>
              <h3>
                {job.role}, {job.place}
              </h3>
              <p className="when">{job.when}</p>
              <ul>
                {job.did.map((line) => (
                  <li key={line}>{linked(line)}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
        <section>
          <h2>Solo projects</h2>
          {cv.games.map((item) => {
            const game = projects[item.game as keyof typeof projects];
            return (
              <article key={item.name}>
                <h3>
                  {item.name}
                  <Links
                    list={[
                      ...('itch' in game ? [['play', game.itch as string]] : []),
                      ['video', `https://youtu.be/${game.video.id}${game.video.start ? `?t=${game.video.start}` : ''}`],
                      ['code', game.code],
                    ]}
                  />
                </h3>
                <p className="when">{item.when}</p>
                <p className="game">{item.text}</p>
              </article>
            );
          })}
        </section>
        <section>
          <h2>Skills</h2>
          <dl>
            {cv.skills.map(([name, list]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{list}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>Education</h2>
          <article>
            <h3>{cv.school.name}</h3>
            <p className="when">{cv.school.when}</p>
            <p className="game">{cv.school.text}</p>
          </article>
        </section>
      </main>
    </>
  );
}

/* ---------- head tags ---------- */

function Head({ title, description, path }: { title: string; description: string; path: string }) {
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={site.url + path} />
      <meta name="theme-color" content="#8FD5F7" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={site.url + path} />
      <meta property="og:image" content={`${site.url}/og.jpg`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Element Hop gameplay, art by DoubleD Studio, next to the words: One developer. The whole game." />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}

const person = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: 'Trần Đăng Tín',
    alternateName: ['Tran Dang Tin', 'Dang'],
    jobTitle: 'Unity game developer',
    url: site.url,
    image: `${site.url}/media/dang.webp`,
    email: `mailto:${links.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Da Nang', addressCountry: 'VN' },
    knowsAbout: ['Unity', 'C#', 'Game development', 'Photon PUN 2', 'WebGL', 'Mobile games', 'Cocos Creator'],
    knowsLanguage: ['vi', 'en'],
    sameAs: [links.linkedin, links.gitlab, links.youtube],
  },
};

const html = (node: ReactNode) => renderToStaticMarkup(node);

const pages: Record<string, () => { head: string; body: string }> = {
  home: () => ({
    head:
      html(<Head title={site.title} description={site.description} path="/" />) +
      '<link rel="preload" as="image" href="/media/element-hop.webp" fetchpriority="high">' +
      `<script type="application/ld+json">${JSON.stringify(person)}</script>`,
    body: html(<Home />),
  }),
  cv: () => ({
    head: html(<Head title={cv.title} description={cv.summary} path="/cv/" />),
    body: html(<Cv />),
  }),
};

export const render = (page: string) => pages[page]();
