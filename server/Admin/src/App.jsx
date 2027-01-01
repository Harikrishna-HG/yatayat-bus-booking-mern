import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import img from './assets/profile.png';

function App() {
  const [token, setToken] = useState('');

  if (!token) return <Login onLogin={setToken} />;

  return (<>
   
<Dashboard  element={img} token={token} onSignOut={() => setToken('')} /> 

 </> 
  );
}

export default App;
