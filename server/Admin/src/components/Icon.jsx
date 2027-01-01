// Only the icons that are used are downloaded, instead of the whole Font Awesome set.
import arrowRight from '@fortawesome/fontawesome-free/svgs/solid/arrow-right.svg';
import ban from '@fortawesome/fontawesome-free/svgs/solid/ban.svg';
import bars from '@fortawesome/fontawesome-free/svgs/solid/bars.svg';
import building from '@fortawesome/fontawesome-free/svgs/solid/building.svg';
import bus from '@fortawesome/fontawesome-free/svgs/solid/bus.svg';
import calendarDays from '@fortawesome/fontawesome-free/svgs/solid/calendar-days.svg';
import camera from '@fortawesome/fontawesome-free/svgs/solid/camera.svg';
import chartLine from '@fortawesome/fontawesome-free/svgs/solid/chart-line.svg';
import check from '@fortawesome/fontawesome-free/svgs/solid/check.svg';
import chevronDown from '@fortawesome/fontawesome-free/svgs/solid/chevron-down.svg';
import chevronLeft from '@fortawesome/fontawesome-free/svgs/solid/chevron-left.svg';
import circleInfo from '@fortawesome/fontawesome-free/svgs/solid/circle-info.svg';
import clock from '@fortawesome/fontawesome-free/svgs/solid/clock.svg';
import clockRotateLeft from '@fortawesome/fontawesome-free/svgs/solid/clock-rotate-left.svg';
import creditCard from '@fortawesome/fontawesome-free/svgs/solid/credit-card.svg';
import envelope from '@fortawesome/fontawesome-free/svgs/solid/envelope.svg';
import eye from '@fortawesome/fontawesome-free/svgs/solid/eye.svg';
import eyeSlash from '@fortawesome/fontawesome-free/svgs/solid/eye-slash.svg';
import gear from '@fortawesome/fontawesome-free/svgs/solid/gear.svg';
import hourglass from '@fortawesome/fontawesome-free/svgs/solid/hourglass.svg';
import magnifyingGlass from '@fortawesome/fontawesome-free/svgs/solid/magnifying-glass.svg';
import moon from '@fortawesome/fontawesome-free/svgs/solid/moon.svg';
import pen from '@fortawesome/fontawesome-free/svgs/solid/pen.svg';
import plus from '@fortawesome/fontawesome-free/svgs/solid/plus.svg';
import print from '@fortawesome/fontawesome-free/svgs/solid/print.svg';
import qrcode from '@fortawesome/fontawesome-free/svgs/solid/qrcode.svg';
import rightFromBracket from '@fortawesome/fontawesome-free/svgs/solid/right-from-bracket.svg';
import rotate from '@fortawesome/fontawesome-free/svgs/solid/rotate.svg';
import rotateLeft from '@fortawesome/fontawesome-free/svgs/solid/rotate-left.svg';
import route from '@fortawesome/fontawesome-free/svgs/solid/route.svg';
import shieldHalved from '@fortawesome/fontawesome-free/svgs/solid/shield-halved.svg';
import star from '@fortawesome/fontawesome-free/svgs/solid/star.svg';
import sun from '@fortawesome/fontawesome-free/svgs/solid/sun.svg';
import ticket from '@fortawesome/fontawesome-free/svgs/solid/ticket.svg';
import trash from '@fortawesome/fontawesome-free/svgs/solid/trash.svg';
import triangleExclamation from '@fortawesome/fontawesome-free/svgs/solid/triangle-exclamation.svg';
import user from '@fortawesome/fontawesome-free/svgs/solid/user.svg';
import users from '@fortawesome/fontawesome-free/svgs/solid/users.svg';
import wallet from '@fortawesome/fontawesome-free/svgs/solid/wallet.svg';
import xmark from '@fortawesome/fontawesome-free/svgs/solid/xmark.svg';

const ICONS = {
  'arrow-right': arrowRight,
  ban,
  bars,
  building,
  bus,
  'calendar-days': calendarDays,
  camera,
  'chart-line': chartLine,
  check,
  'chevron-down': chevronDown,
  'chevron-left': chevronLeft,
  'circle-info': circleInfo,
  clock,
  'clock-rotate-left': clockRotateLeft,
  'credit-card': creditCard,
  envelope,
  eye,
  'eye-slash': eyeSlash,
  gear,
  hourglass,
  'magnifying-glass': magnifyingGlass,
  moon,
  pen,
  plus,
  print,
  qrcode,
  'right-from-bracket': rightFromBracket,
  rotate,
  'rotate-left': rotateLeft,
  route,
  'shield-halved': shieldHalved,
  star,
  sun,
  ticket,
  trash,
  'triangle-exclamation': triangleExclamation,
  user,
  users,
  wallet,
  xmark,
};

// Decoration only. Whatever it stands for must also be written next to it or in an aria-label.
const Icon = ({ name, className = '' }) => (
  <span aria-hidden="true" className={`icon ${className}`} style={{ '--icon': `url("${ICONS[name]}")` }} />
);

export default Icon;
