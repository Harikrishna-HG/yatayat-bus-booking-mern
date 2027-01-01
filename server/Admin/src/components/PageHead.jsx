import { linkTo } from '../navigation';
import Icon from './Icon';

// The title of a page, with its search and buttons on the other side.
const PageHead = ({ title, intro, back, children }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
    <div className="min-w-0">
      {back && <a href={linkTo(back.to)} className="text-action no-print mb-1 gap-1 text-sm"><Icon name="chevron-left" />{back.label}</a>}
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
    </div>
    {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export default PageHead;
