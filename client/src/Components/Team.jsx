import photo from '../assets/profile.png';

const DEVELOPERS = [
  {
    name: 'Harikrishna Gautam',
    role: 'Frontend developer',
    links: [['LinkedIn', 'https://www.linkedin.com/in/harikrishna2002/'], ['Instagram', 'https://www.instagram.com/harikrishna']],
  },
];

const Team = ({ isPage = false }) => {
  const Heading = isPage ? 'h1' : 'h2';
  const Name = isPage ? 'h2' : 'h3';
  return (
    <section aria-labelledby="team" className="wrap py-14">
      <Heading id="team" className="mb-6 text-2xl sm:text-3xl">Who builds Yatayat</Heading>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEVELOPERS.map(({ name, role, links }) => (
          <li key={name} className="card flex items-center gap-4 p-5">
            <img src={photo} alt="" loading="lazy" width="80" height="80" className="h-20 w-20 rounded-full object-cover" />
            <div>
              <Name className="text-lg">{name}</Name>
              <p className="text-muted">{role}</p>
              <p className="mt-2 flex gap-4 text-sm">
                {links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-link">{label}</a>)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Team;
