import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cvFile, elementHop, email, links, phone, presentation, site } from './contact';
import { content, itch, stops, type Content, type Game, type Lang, type Stop } from './content';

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
  down: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />,
  note: (
    <>
      <path d="M9 18V6l11-2.5v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="15.5" r="2.5" />
    </>
  ),
  page: <path d="M6 3h9l4 4v14H6zM9.5 11h6M9.5 15h6" />,
  swell: <path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0" />,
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
      <button type="button" className="tool on-trip" data-sound aria-pressed="false">
        <Icon d={icons.note} />
        <span>{t.bay.sound}</span>
      </button>
      <button type="button" className="tool needs-js" data-view data-read={t.bay.read} data-row={t.bay.row}>
        <Icon d={icons.page} />
        <span data-label>{t.bay.read}</span>
      </button>
      <a className="tool cv" href={cvFile[lang]} download aria-label={t.hero.cv}>
        <Icon d={icons.down} />
        <span>CV</span>
      </a>
      <span className="lang">
        <a href="/" hrefLang="en" lang="en" aria-label="EN, English" aria-current={lang === 'en' ? 'true' : undefined} data-lang>
          EN
        </a>
        <a href="/vi/" hrefLang="vi" lang="vi" aria-label="VI, Tiếng Việt" aria-current={lang === 'vi' ? 'true' : undefined} data-lang>
          VI
        </a>
      </span>
    </div>
  </header>
);

const Start = ({ t, lang }: { t: Content; lang: Lang }) => (
  <section className="start" id="top">
    <picture className="poster" data-poster>
      <source media="(max-aspect-ratio: 1/1)" srcSet="/media/bay-tall.webp" width="780" height="1688" />
      <img
        src="/media/bay.webp"
        width="1600"
        height="900"
        fetchPriority="high"
        alt={lang === 'vi' ? 'Một cậu bé đội nón lá chèo thuyền nhỏ giữa vịnh đá lúc chập tối, đèn lồng trôi trên mặt nước, trăng vừa lên' : 'A boy in a conical hat rows a small boat through a bay of rock towers at dusk. Lanterns drift on the water and the moon is rising.'}
      />
    </picture>
    <div className="start-text">
      <h1 lang="vi">Trần Đăng Tín</h1>
      <p className="role" lang="en">
        {t.hero.role}
      </p>
      <p className="say">{t.hero.text}</p>
      <p className="open">
        {t.hero.open}. {t.hero.place}.
      </p>
      <div className="go on-trip">
        <button type="button" className="button" data-go="music">
          <Icon d={icons.note} />
          {t.bay.music}
        </button>
        <button type="button" className="button line" data-quick>
          <Icon d={icons.page} />
          {t.bay.read}
        </button>
      </div>
      <p className="hint on-trip" data-hint data-scroll={t.bay.scroll} data-touch={t.bay.touch}>
        <Icon d={icons.swell} />
        <span data-label>{t.bay.wait}</span>
      </p>
      <div className="go on-read">
        <a className="button" href={cvFile[lang]} download>
          <Icon d={icons.down} />
          {t.hero.cv}
        </a>
        <a className="button line" href={youtube(presentation)} data-watch>
          <Icon d={icons.play} />
          {t.hero.watch}
        </a>
      </div>
    </div>
  </section>
);

/** The section that a stone opens. In quick view the five follow each other as one page. */
const Leaf = ({ id, title, children }: { id: Stop; title: string; children: ReactNode }) => (
  <section className={`leaf leaf-${id}`} id={id} data-leaf={id} aria-labelledby={`${id}-title`} tabIndex={-1}>
    <i className="rim" aria-hidden="true" />
    <h2 id={`${id}-title`}>{title}</h2>
    {children}
  </section>
);

const About = ({ t }: { t: Content }) => (
  <Leaf id="about" title={t.about.title}>
    <div className="me">
      <div className="portrait">
        <img src="/media/tin.webp" width="760" height="860" alt="Trần Đăng Tín" loading="lazy" />
      </div>
      <div>
        <p className="lead">{t.about.text}</p>
        <h3>{t.about.study.title}</h3>
        <p>{t.about.study.school}</p>
        <p>
          {t.about.study.course} <b>{t.about.study.grade}</b>
        </p>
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
    </div>
  </Leaf>
);

const Experience = ({ t }: { t: Content }) => (
  <Leaf id="experience" title={t.jobs.title}>
    <ol className="jobs">
      {t.jobs.list.map((job) => (
        <li key={job.studio} className={job.quiet ? 'job quiet-job' : 'job'}>
          <p className="when">{job.when}</p>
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
              <a className="hop" href={youtube(elementHop)}>
                <Loop name="element-hop" size={[588, 984]} />
                <span>
                  <Icon d={icons.play} />
                  {t.jobs.hop}
                </span>
              </a>
            )}
          </div>
        </li>
      ))}
    </ol>
  </Leaf>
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
  <Leaf id="games" title={t.games.title}>
    <div data-games data-video={presentation} data-close={t.games.close}>
      <p className="lead">
        {t.games.text} <a href={itch}>{t.games.tryIt}</a>
      </p>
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
    </div>
  </Leaf>
);

const Skills = ({ t }: { t: Content }) => (
  <Leaf id="skills" title={t.skills.title}>
    <p className="daily">
      {t.skills.daily}: <b>Unity</b> <span className="sr">, </span>
      <b>C#</b>
    </p>
    <ul className="groups">
      {t.skills.groups.map((g) => (
        <li key={g.name}>
          <h3>{g.name}</h3>
          <p>{g.text}</p>
          {g.proof && <p className="proof">{g.proof}</p>}
        </li>
      ))}
    </ul>
    <p className="ai">{t.skills.ai}</p>
  </Leaf>
);

const Contact = ({ t, lang }: { t: Content; lang: Lang }) => (
  <Leaf id="contact" title={t.contact.title}>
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
      <a className="button line" href={links.linkedin}>
        LinkedIn
      </a>
      <a className="button line" href={links.gitlab}>
        GitLab
      </a>
      <a className="button line" href={links.youtube}>
        YouTube
      </a>
    </p>
    <p className="credit">
      {t.credit.text} <a href={links.source}>{t.credit.source}</a>
    </p>
  </Leaf>
);

const Home = ({ t, lang }: { t: Content; lang: Lang }) => (
  <>
    <a className="skip" href="#leaves" data-skip>
      {t.nav.skip}
    </a>
    <div className="bay" data-bay />
    <Bar t={t} lang={lang} />
    <main>
      <Start t={t} lang={lang} />
      <div className="way on-trip" data-way />
      <div className="leaves" id="leaves" data-leaves>
        <About t={t} />
        <Experience t={t} />
        <Games t={t} />
        <Skills t={t} />
        <Contact t={t} lang={lang} />
      </div>
    </main>
    {/* on the trip: where the boat is, and the way to every stone */}
    <nav className="river" aria-label={t.nav.label}>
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
    <button type="button" className="button open-stone on-trip" data-open hidden>
      {t.bay.open}
      <span className="sr" data-label />
    </button>
    <dialog className="stone" data-stone aria-labelledby="about-title">
      <button type="button" className="tool shut-stone" data-shut>
        <Icon d={icons.cross} />
        {t.bay.close}
      </button>
      <div data-body />
      <p className="onward">
        <button type="button" className="button" data-next>
          {t.bay.next} <span data-label />
        </button>
      </p>
    </dialog>
    <div className="veil on-trip" data-veil aria-hidden="true" />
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
