// Only the icons that are used are downloaded, instead of the whole Font Awesome set.
import arrowRight from '@fortawesome/fontawesome-free/svgs/solid/arrow-right.svg';
import arrowRightArrowLeft from '@fortawesome/fontawesome-free/svgs/solid/arrow-right-arrow-left.svg';
import ban from '@fortawesome/fontawesome-free/svgs/solid/ban.svg';
import bars from '@fortawesome/fontawesome-free/svgs/solid/bars.svg';
import bolt from '@fortawesome/fontawesome-free/svgs/solid/bolt.svg';
import bus from '@fortawesome/fontawesome-free/svgs/solid/bus.svg';
import calendarDays from '@fortawesome/fontawesome-free/svgs/solid/calendar-days.svg';
import check from '@fortawesome/fontawesome-free/svgs/solid/check.svg';
import chevronDown from '@fortawesome/fontawesome-free/svgs/solid/chevron-down.svg';
import circleInfo from '@fortawesome/fontawesome-free/svgs/solid/circle-info.svg';
import clock from '@fortawesome/fontawesome-free/svgs/solid/clock.svg';
import couch from '@fortawesome/fontawesome-free/svgs/solid/couch.svg';
import creditCard from '@fortawesome/fontawesome-free/svgs/solid/credit-card.svg';
import download from '@fortawesome/fontawesome-free/svgs/solid/download.svg';
import envelope from '@fortawesome/fontawesome-free/svgs/solid/envelope.svg';
import filter from '@fortawesome/fontawesome-free/svgs/solid/filter.svg';
import hourglass from '@fortawesome/fontawesome-free/svgs/solid/hourglass.svg';
import locationDot from '@fortawesome/fontawesome-free/svgs/solid/location-dot.svg';
import lock from '@fortawesome/fontawesome-free/svgs/solid/lock.svg';
import magnifyingGlass from '@fortawesome/fontawesome-free/svgs/solid/magnifying-glass.svg';
import moon from '@fortawesome/fontawesome-free/svgs/solid/moon.svg';
import phone from '@fortawesome/fontawesome-free/svgs/solid/phone.svg';
import print from '@fortawesome/fontawesome-free/svgs/solid/print.svg';
import qrcode from '@fortawesome/fontawesome-free/svgs/solid/qrcode.svg';
import route from '@fortawesome/fontawesome-free/svgs/solid/route.svg';
import shieldHalved from '@fortawesome/fontawesome-free/svgs/solid/shield-halved.svg';
import star from '@fortawesome/fontawesome-free/svgs/solid/star.svg';
import sun from '@fortawesome/fontawesome-free/svgs/solid/sun.svg';
import ticket from '@fortawesome/fontawesome-free/svgs/solid/ticket.svg';
import triangleExclamation from '@fortawesome/fontawesome-free/svgs/solid/triangle-exclamation.svg';
import user from '@fortawesome/fontawesome-free/svgs/solid/user.svg';
import users from '@fortawesome/fontawesome-free/svgs/solid/users.svg';
import wifi from '@fortawesome/fontawesome-free/svgs/solid/wifi.svg';
import snowflake from '@fortawesome/fontawesome-free/svgs/solid/snowflake.svg';
import plug from '@fortawesome/fontawesome-free/svgs/solid/plug.svg';
import bottleWater from '@fortawesome/fontawesome-free/svgs/solid/bottle-water.svg';
import film from '@fortawesome/fontawesome-free/svgs/solid/film.svg';
import toilet from '@fortawesome/fontawesome-free/svgs/solid/toilet.svg';
import xmark from '@fortawesome/fontawesome-free/svgs/solid/xmark.svg';

const ICONS = {
  'arrow-right': arrowRight,
  'arrow-right-arrow-left': arrowRightArrowLeft,
  ban,
  bars,
  bolt,
  bus,
  'calendar-days': calendarDays,
  check,
  'chevron-down': chevronDown,
  'circle-info': circleInfo,
  clock,
  couch,
  'credit-card': creditCard,
  download,
  envelope,
  filter,
  hourglass,
  'location-dot': locationDot,
  lock,
  'magnifying-glass': magnifyingGlass,
  moon,
  phone,
  print,
  qrcode,
  route,
  'shield-halved': shieldHalved,
  star,
  sun,
  ticket,
  'triangle-exclamation': triangleExclamation,
  user,
  users,
  wifi,
  snowflake,
  plug,
  'bottle-water': bottleWater,
  film,
  toilet,
  xmark,
};

// Decoration only. Whatever it stands for must also be written next to it or in an aria-label.
const Icon = ({ name, className = '' }) => (
  <span aria-hidden="true" className={`icon ${className}`} style={{ '--icon': `url("${ICONS[name]}")` }} />
);

export default Icon;
