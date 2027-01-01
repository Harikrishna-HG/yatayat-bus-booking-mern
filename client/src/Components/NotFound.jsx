import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="page grid place-items-center text-center">
    <div>
      <h1 className="text-3xl">This stop does not exist</h1>
      <p className="mt-3 text-muted">The page may have moved, or the address has a typing mistake.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="btn-brand">Home</Link>
        <Link to="/booknow" className="btn-plain">Find a bus</Link>
      </div>
    </div>
  </div>
);

export default NotFound;
