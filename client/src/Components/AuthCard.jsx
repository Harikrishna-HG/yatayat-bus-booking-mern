// The frame around login, sign-up and password pages.
const AuthCard = ({ title, intro, children }) => (
  <div className="page grid place-items-center">
    <div className="glass w-full max-w-md p-6 sm:p-8">
      <h1 className="text-2xl">{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
);

export default AuthCard;
