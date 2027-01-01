import Notice from './Notice';
import { PanelSkeleton } from './Skeletons';

// What to show while something loads, or when it could not be loaded.
const LoadState = ({ loading, error, onRetry, skeleton = <PanelSkeleton /> }) => {
  if (error) {
    return (
      <Notice tone="bad" action={onRetry && <button type="button" onClick={onRetry} className="btn-plain">Try again</button>}>
        {error.message}
      </Notice>
    );
  }
  return loading ? skeleton : null;
};

export default LoadState;
