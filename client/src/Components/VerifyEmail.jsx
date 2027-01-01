import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import AuthCard from './AuthCard';
import Notice from './Notice';

// React runs effects twice in development. The link only works once, so the answer is shared.
let request;

const VerifyEmail = () => {
  const [result, setResult] = useState(null);

  useEffect(() => {
    request ??= api('/api/auth/verify-email', { method: 'POST', body: { code: window.location.hash.slice(1) } })
      .then(({ data }) => ({ tone: 'good', text: data.message }))
      .catch((error) => ({ tone: 'bad', text: error.message }));
    request.then(setResult);
  }, []);

  return (
    <AuthCard title="Confirm your email address">
      {result ? <Notice tone={result.tone}>{result.text}</Notice> : <div role="status" className="skeleton h-12"><span className="sr-only">Loading</span></div>}
      <p className="mt-5 text-sm"><Link to="/profile" className="inline-link">Go to your profile</Link></p>
    </AuthCard>
  );
};

export default VerifyEmail;
