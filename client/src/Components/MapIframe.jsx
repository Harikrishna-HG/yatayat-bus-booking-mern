import { useState } from 'react';
import Icon from './Icon';

const MAP_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1508.121395314806!2d80.17872152846158!3d28.971786557143737!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39a1ab891b657d15%3A0xd7dfb3f347c7f594!2sBuspark%20%2C%20mahendranagar!5e0!3m2!1sen!2snp!4v1722010774898!5m2!1sen!2snp';

// Google is only contacted when someone asks for the map: it is heavy, and it sets its own cookies.
const MapIframe = () => {
  const [isShown, setIsShown] = useState(false);
  return (
    <section aria-labelledby="map" className="wrap pb-14 sm:pb-20">
      <h2 id="map" className="mb-4 text-xl">Mahendranagar bus park</h2>
      <div className="card grid h-80 place-items-center overflow-hidden">
        {isShown ? (
          <iframe src={MAP_URL} title="Map of Mahendranagar bus park" allowFullScreen referrerPolicy="no-referrer-when-downgrade" className="h-full w-full border-0" />
        ) : (
          <button type="button" onClick={() => setIsShown(true)} className="btn-plain"><Icon name="location-dot" />Show the map from Google</button>
        )}
      </div>
    </section>
  );
};

export default MapIframe;
