import Icon from './Icon';

const BENEFITS = [
  ['couch', 'The seat you chose', 'The seat map shows the real bus. Once you pick a seat it is held for you while you pay, and nobody else can take it.'],
  ['shield-halved', 'Paid means booked', 'We check every payment with eSewa or Khalti directly. If money arrives too late for your seat, a refund is opened for you.'],
  ['ticket', 'A ticket you cannot lose', 'Show the code on your phone, print it, or download it again at any time from your bookings.'],
];

const STEPS = [
  ['Search', 'Tell us where, when and how many of you are travelling.'],
  ['Choose', 'Compare buses, then tap the seats you want.'],
  ['Pay', 'Use your eSewa or Khalti wallet.'],
  ['Ride', 'Show your ticket when you board.'],
];

const About = ({ isPage = false }) => {
  const Heading = isPage ? 'h1' : 'h2';
  return (
    <>
      <section aria-labelledby="benefits" className="wrap py-14 sm:py-20">
        <Heading id="benefits" className="mb-8 max-w-xl text-2xl sm:text-3xl">No more asking at the counter which seats are left</Heading>
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {BENEFITS.map(([icon, title, text]) => (
            <li key={title}>
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-xl text-accent-ink shadow-soft">
                <Icon name={icon} />
              </span>
              <h3 className="mb-2 text-lg">{title}</h3>
              <p className="leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps" className="wrap pb-14 sm:pb-20">
        <h2 id="steps" className="mb-10 text-2xl sm:text-3xl">How booking works</h2>
        {/* The steps are stops along one route. */}
        <ol className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
          <span aria-hidden="true" className="absolute bottom-6 left-[15px] top-4 w-0.5 bg-line md:bottom-auto md:left-4 md:right-1/4 md:top-[15px] md:h-0.5 md:w-auto" />
          {STEPS.map(([title, text], index) => (
            <li key={title} className="relative pl-14 md:pl-0">
              <span aria-hidden="true" className="absolute left-0 top-0 grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-bold text-white md:static md:mb-4">
                {index + 1}
              </span>
              <h3 className="mb-1 text-lg">{title}</h3>
              <p className="text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
};

export default About;
