import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="pt-32 pb-20 text-center">
    <h1 className="text-2xl font-bold mb-4">Page not found</h1>
    <Link to="/" className="underline">Go to the home page</Link>
  </div>
);

export default NotFound;
