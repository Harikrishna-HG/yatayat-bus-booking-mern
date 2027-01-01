import SearchForm from './SearchForm';

// The hills are drawn, not loaded, so the first screen needs no picture.
const Hills = () => (
  <svg viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 w-full sm:h-56">
    <path d="M0 170 160 90l90 60 170-120 130 105 120-70 160 110 150-130 170 120 110-60 180 85v160H0Z" fill="rgb(255 255 255 / .07)" />
    <path d="m0 215 200-70 150 55 210-95 190 90 170-60 200 75 170-55 150 50v95H0Z" fill="rgb(255 255 255 / .08)" />
    <path d="M0 246c240-40 420 10 700-8s430-34 740 2v60H0Z" fill="rgb(var(--canvas))" />
  </svg>
);

const HeroSection = () => (
  <section className="relative -mt-[76px] overflow-hidden bg-brand-deep pt-[76px] text-white">
    {/* The same ambient light as the page, brighter on the dark sky. */}
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{
        background:
          'radial-gradient(40rem 26rem at 78% 12%, rgb(72 126 255 / .55), transparent 70%), radial-gradient(34rem 22rem at 12% 78%, rgb(16 185 129 / .38), transparent 70%)',
      }}
    />
    <Hills />
    <div className="wrap relative pb-28 pt-12 sm:pb-40 sm:pt-20">
      <h1 className="max-w-3xl text-4xl leading-[1.1] sm:text-6xl">Pick your seat before you reach the bus park.</h1>
      <p className="mt-5 max-w-xl text-lg text-white/85">
        See every bus on your route, choose the exact seat you want, and carry the ticket on your phone.
      </p>
      <div className="glass mt-9 p-4 text-ink sm:p-6">
        <SearchForm />
      </div>
    </div>
  </section>
);

export default HeroSection;
