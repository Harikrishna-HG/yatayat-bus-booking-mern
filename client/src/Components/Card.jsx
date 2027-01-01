import boudhanath from '../assets/img2.jpg';
import dharahara from '../assets/img3.jpg';
import haridwar from '../assets/img8.jpg';
import kailash from '../assets/img9.jpg';
import pashupatinath from '../assets/img4.jpg';
import shiva from '../assets/img7.jpg';
import swayambhunath from '../assets/img1.jpg';
import tripura from '../assets/img6.jpg';

const PLACES = [
  ['Swayambhunath', swayambhunath], ['Boudhanath', boudhanath], ['Dharahara', dharahara], ['Pashupatinath', pashupatinath],
  ['Adiyogi Shiva', shiva], ['Tripura Mandir', tripura], ['Haridwar', haridwar], ['Mount Kailash', kailash],
];

// Top destinations.
const Card = () => (
  <section aria-labelledby="places" className="wrap py-14 sm:py-20">
    <h2 id="places" className="mb-6 text-2xl sm:text-3xl">Places worth the ride</h2>
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {PLACES.map(([name, image]) => (
        <li key={name} className="relative overflow-hidden rounded-2xl shadow-soft">
          <img src={image} alt="" loading="lazy" width="640" height="427" className="h-44 w-full object-cover sm:h-56" />
          <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-3 pt-12 font-semibold text-white">{name}</p>
        </li>
      ))}
    </ul>
  </section>
);

export default Card;
