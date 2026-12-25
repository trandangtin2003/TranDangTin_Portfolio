import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cvFile, elementHop, email, links, phone, presentation, site } from './contact';
import { content, itch, type Content, type Game, type Lang } from './content';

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
  pause: <path d="M8 5v14M16 5v14" strokeWidth="3.4" />,
  down: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />,
  eye: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  gem: <path d="M12 2.5 19 12l-7 9.5L5 12z" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const youtube = (id: string, start?: number) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;
/** The two sites he worked on become links. */
const linked = (text: string) =>
  text.split(/((?:bstories\.beekids|bkids)\.edu\.vn)/).map((part, i) =>
    i % 2 ? (
      <a key={part} href={`https://${part}`}>
        {part}
      </a>
    ) : (
      part
    ),
  );
const home = (lang: Lang) => (lang === 'vi' ? '/vi/' : '/');

const Loop = ({ name, size, className, label }: { name: string; size: [number, number]; className?: string; label?: string }) => (
  <video
    className={className}
    width={size[0]}
    height={size[1]}
    poster={`/media/${name}.webp`}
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

/** The painted wall. The picture is there first, the live light replaces it. */
const Wall = ({ name, height }: { name: string; height: number }) => (
  <div className="wall" data-wall={name} aria-hidden="true">
    <picture>
      <source media="(max-width: 760px)" srcSet={`/media/${name}-tall.webp`} width="780" height={name === 'skills' ? 1353 : 860} />
      <img src={`/media/${name}.webp`} width="1601" height={height} alt="" loading="lazy" />
    </picture>
  </div>
);

const Motion = ({ t }: { t: Content }) => (
  <button type="button" className="quiet needs-js" data-motion data-pause={t.play.pause} data-resume={t.play.resume}>
    <span className="when-on">
      <Icon d={icons.pause} />
    </span>
    <span className="when-off">
      <Icon d={icons.play} />
    </span>
    <span data-label>{t.play.pause}</span>
  </button>
);

/* ---------- the page ---------- */

const Top = ({ t, lang }: { t: Content; lang: Lang }) => (
  <header className="top">
    <a className="brand" href={home(lang)}>
      <Icon d={icons.pad} />
      <span lang="vi">TínDev</span>
    </a>
    <nav className="menu" aria-label={t.nav.label}>
      {(['experience', 'games', 'skills', 'contact'] as const).map((id) => (
        <a key={id} href={`#${id}`}>
          {t.nav[id]}
        </a>
      ))}
    </nav>
    <div className="lang">
      <a href="/" hrefLang="en" lang="en" aria-current={lang === 'en' ? 'true' : undefined} data-lang>
        <span className="long">English</span>
        <abbr className="short" title="English">
          EN
        </abbr>
      </a>
      <a href="/vi/" hrefLang="vi" lang="vi" aria-current={lang === 'vi' ? 'true' : undefined} data-lang>
        <span className="long">Tiếng Việt</span>
        <abbr className="short" title="Tiếng Việt">
          VI
        </abbr>
      </a>
    </div>
  </header>
);

const Hero = ({ t, lang }: { t: Content; lang: Lang }) => (
  <section className="hero" id="top" data-hero>
    <div className="hero-picture">
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet="/media/hero-tall.webp" width="780" height="1688" />
        <source media="(min-aspect-ratio: 17/10)" srcSet="/media/hero-wide.webp" width="1600" height="900" />
        <img
          src="/media/hero.webp"
          width="1600"
          height="1000"
          fetchPriority="high"
          alt={
            lang === 'vi'
              ? 'Trần Đăng Tín đứng thành chữ Í giữa chữ T và chữ N khổng lồ màu đỏ, chiếc đèn trên đầu là dấu sắc'
              : 'Trần Đăng Tín stands as the letter Í between a giant red T and N. The lamp above his head is the accent.'
          }
        />
      </picture>
    </div>
    <div className="shade" aria-hidden="true" />
    <div className="hero-foot">
      <div className="who">
        <h1 lang="vi">Trần Đăng Tín</h1>
        <p className="role" lang="en">
          {t.hero.role}
        </p>
        <p className="say">
          <span className="wide">{t.hero.text}</span>
          {/* phones: the same facts in fewer words */}
          <span className="brief">{t.hero.brief[0]} </span>
          <span className="brief">{t.hero.brief[1]}</span>
        </p>
        <p className="open">
          <span>{t.hero.open}</span>
          <span>
            {t.hero.place.split(',')[0]}
            <span className="wide">,{t.hero.place.split(',')[1]}</span>
          </span>
        </p>
        <div className="go">
          <a className="button" href={cvFile[lang]} download>
            <Icon d={icons.down} />
            {t.hero.cv}
          </a>
          <a className="button line" href="#games" data-watch>
            <Icon d={icons.play} />
            {t.hero.watch}
          </a>
        </div>
      </div>
    </div>
    <div className="live needs-3d" data-live>
      <p className="live-title">{t.play.title}</p>
      <p>{t.play.about}</p>
      <p className="with-mouse">
        {t.play.click} {t.play.lens}
      </p>
      <p className="with-touch">{t.play.tap}</p>
      <div className="live-buttons">
        <button type="button" className="quiet" data-play>
          <Icon d={icons.pad} />
          {t.play.start}
        </button>
        <button type="button" className="quiet with-touch" data-lens data-on={t.play.game} data-off={t.play.view} aria-pressed="false">
          <Icon d={icons.eye} />
          <span data-label>{t.play.view}</span>
        </button>
        <Motion t={t} />
      </div>
    </div>
    <div
      className="hud"
      data-hud
      hidden
      data-caught={t.play.caught}
      data-bumped={t.play.bumped}
      data-gate={t.play.gate}
      data-won={t.play.won}
      data-again={t.play.again}
      data-keys={t.play.keys}
      data-tap={t.play.tap}
      data-seconds={t.play.seconds}
      data-best={t.play.best}
    >
      <p className="gems">
        <span className="sr">{t.play.gems}</span>
        {[0, 1, 2].map((i) => (
          <Icon key={i} d={icons.gem} />
        ))}
        <span className="time" data-time>
          0.0
        </span>
      </p>
      <p className="word" data-word role="status" />
      <button type="button" className="quiet" data-leave>
        <Icon d={icons.cross} />
        {t.play.stop}
      </button>
    </div>
  </section>
);

const Hop = () => (
  <div className="hop">
    <canvas className="spill" width="18" height="30" data-spill aria-hidden="true" />
    <Loop name="element-hop" size={[588, 984]} label="Element Hop" />
  </div>
);

const Experience = ({ t }: { t: Content }) => (
  <section className="experience" id="experience">
    <div className="strip" data-strip aria-hidden="true" />
    <h2>{t.jobs.title}</h2>
    <ol className="jobs">
      {t.jobs.list.map((job) => (
        <li key={job.studio} className={job.quiet ? 'job quiet-job' : 'job'} data-job>
          <p className="when">
            <Icon d={icons.gem} className="stone" />
            {job.when}
          </p>
          <div>
            <h3>{job.studio}</h3>
            <p className="as">
              <span>{job.role}</span>
              {job.tools && <span>{job.tools}</span>}
            </p>
            {job.text.length > 1 ? (
              <ul>
                {job.text.map((line) => (
                  <li key={line}>{linked(line)}</li>
                ))}
              </ul>
            ) : (
              job.text.map((line) => <p key={line}>{line}</p>)
            )}
            {job.studio === 'DoubleD Studio' && (
              <>
                <p className="hop-link">
                  <a href={youtube(elementHop)}>
                    <Icon d={icons.play} />
                    {t.jobs.hop}
                  </a>
                </p>
                <Hop />
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  </section>
);

const Fact = ({ t, game, on }: { t: Content; game: Game; on: boolean }) => (
  <div className={on ? 'fact is-on' : 'fact'} data-fact={game.id}>
    <h3>{game.name}</h3>
    <p className="fact-text">
      <b>{game.kind}</b> {game.text}
    </p>
    <p className="fact-links">
      {game.play && (
        <a className="button small" href={game.play}>
          <Icon d={icons.pad} />
          {t.games.play}
        </a>
      )}
      <a className="button small line" href={game.code ?? game.video}>
        <Icon d={game.code ? icons.code : icons.play} />
        {game.code ? t.games.code : t.games.video}
        <span className="sr">, {game.name}</span>
      </a>
    </p>
  </div>
);

/** How long he talks about a game: from its chapter to the next one, or to the end of the video at 6:53. */
const length = (start: number) => Math.min(413, ...content.en.games.list.map((g) => g.start).filter((s) => s > start)) - start;

const Games = ({ t }: { t: Content }) => (
  <section className="games" id="games" data-games data-video={presentation} data-close={t.games.close}>
    <canvas className="spill" width="48" height="27" data-spill aria-hidden="true" />
    <div className="games-head">
      <h2>{t.games.title}</h2>
      <p>
        {t.games.text} <a href={itch}>{t.games.tryIt}</a>
      </p>
    </div>
    <div className="screen" data-screen>
      {t.games.list.map((g, i) => (
        <Loop key={g.id} name={g.id} size={g.id === 'mam-mouse-maze' ? [1248, 702] : g.id === 'trust-maze' ? [1280, 698] : [960, 540]} className={i ? 'show' : 'show is-on'} />
      ))}
      <a className="button watch" href={youtube(presentation)} data-watch>
        <Icon d={icons.play} />
        {t.games.watch}
      </a>
    </div>
    <ol className="reel">
      {t.games.list.map((g, i) => (
        <li key={g.id}>
          <a href={youtube(presentation, g.start)} data-chapter={g.id} data-start={g.start} className={i ? undefined : 'is-on'}>
            <img src={`/media/${g.id}-thumb.webp`} width="320" height="180" alt="" loading="lazy" />
            <span className="reel-name">{g.name}</span>
            <span className="reel-pitch">{g.pitch}</span>
            <span className="reel-time">
              <Icon d={icons.play} />
              {clock(length(g.start))}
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
  </section>
);

const Skills = ({ t }: { t: Content }) => (
  <section className="skills" id="skills" data-lamp>
    <Wall name="skills" height={766} />
    <h2>{t.skills.title}</h2>
    <p className="words">
      <span className="sr">{t.skills.daily}: </span>
      <span data-raise="Unity">Unity</span>
      <span className="sr">, </span>
      <span data-raise="C#">C#</span>
    </p>
    <ul className="groups">
      {t.skills.groups.map((g) => (
        <li key={g.name}>
          <h3>{g.name}</h3>
          <p>{g.text}</p>
          {g.proof && (
            <p className="proof">
              <Icon d={icons.gem} className="stone" />
              {g.proof}
            </p>
          )}
        </li>
      ))}
    </ul>
    <p className="ai">{t.skills.ai}</p>
  </section>
);

const About = ({ t }: { t: Content }) => (
  <section className="about" id="about">
    <div className="about-picture" aria-hidden="true">
      <img src="/media/about.webp" width="1500" height="900" alt="" loading="lazy" />
    </div>
    <div className="about-text">
      <h2>{t.about.title}</h2>
      <p>{t.about.text}</p>
    </div>
    <div>
      <h3>{t.about.study.title}</h3>
      <p>{t.about.study.school}</p>
      <p>{t.about.study.course}</p>
      <p>
        <b>{t.about.study.grade}</b>
      </p>
    </div>
    <div>
      <h3>{t.about.facts.title}</h3>
      <dl>
        {t.about.facts.list.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

const Contact = ({ t, lang }: { t: Content; lang: Lang }) => (
  <section className="contact" id="contact" data-lamp>
    <Wall name="contact" height={733} />
    <i data-raise="T" aria-hidden="true" />
    <i data-raise="N" aria-hidden="true" />
    <div className="call">
      <h2>{t.contact.title}</h2>
      <p>
        <a className="mail" href={`mailto:${email}`}>
          {email}
        </a>
      </p>
      <p>
        <a className="tel" href={`tel:${phone.call}`} aria-label={`${t.contact.phone} ${phone[lang]}`}>
          {phone[lang]}
        </a>
      </p>
      <p className="call-links">
        <a className="button" href={cvFile[lang]} download>
          <Icon d={icons.down} />
          {t.contact.cv}
        </a>
        <a className="button dark" href={links.linkedin}>
          LinkedIn
        </a>
        <a className="button dark" href={links.gitlab}>
          GitLab
        </a>
        <a className="button dark" href={links.youtube}>
          YouTube
        </a>
      </p>
    </div>
  </section>
);

const Home = ({ t, lang }: { t: Content; lang: Lang }) => (
  <>
    <a className="skip" href="#experience">
      {t.nav.skip}
    </a>
    <Top t={t} lang={lang} />
    <main>
      <Hero t={t} lang={lang} />
      <Experience t={t} />
      <Games t={t} />
      <Skills t={t} />
      <About t={t} />
      <Contact t={t} lang={lang} />
    </main>
    <footer className="end">
      <p>{t.credit.text}</p>
      <p>
        <a href={links.source}>{t.credit.source}</a>
      </p>
      <Motion t={t} />
    </footer>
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
          {t.jobs.list
            .filter((j) => !j.study)
            .map((j) => (
              <article key={j.studio}>
                <h3>
                  {j.quiet ? j.studio : `${j.role}, ${j.studio}`}
                  <small>{j.quiet ? j.role : j.tools}</small>
                </h3>
                <p className="cv-when">{j.when}</p>
                {j.text.length > 0 && (
                  <ul>
                    {j.text.map((line) => (
                      <li key={line}>{linked(line)}</li>
                    ))}
                    {j.studio === 'DoubleD Studio' && (
                      <li>
                        <a href={youtube(elementHop)}>
                          {t.jobs.hop}: youtu.be/{elementHop}
                        </a>
                      </li>
                    )}
                  </ul>
                )}
              </article>
            ))}
        </section>
        <section>
          <h2>{t.cv.games}</h2>
          {t.games.list.map((g) => (
            <p key={g.id} className="cv-game">
              <b>{g.name}.</b> {g.kind} {g.text} {g.play && <a href={itch}>{short(itch)}</a>}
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
            {t.about.study.course} {t.about.study.grade}
          </p>
          <p>{t.cv.languages}</p>
          {lang === 'vi' && (
            <p>
              {t.about.facts.list
                .slice(0, 2)
                .map(([k, v]) => `${k}: ${v}`)
                .join('. ')}
            </p>
          )}
        </section>
      </main>
    </>
  );
};

/* ---------- documents ---------- */

export function render(page: 'home' | 'cv', lang: Lang) {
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
