import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom'; // Import the hook for navigation
import googleLogo from '../assets/google-icon.svg'; 
import microsoftLogo from '../assets/microsoft-icon.svg';
import loginImage from '../assets/img5.jpg'; 
import { toast } from 'react-toastify';
import { api } from '../api';



const Login = ({ isDarkMode, onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate(); // Use the hook for navigation
  const location = useLocation();
  const [user, setUser] = useState({  
    email: '',
    password: '',
  });

  const handleInput = (e) => {
    let name = e.target.name;
    let value = e.target.value;

    setUser({
      ...user,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data } = await api('/api/auth/login', { method: 'POST', body: user });
      onLogin(data.user);
      toast.success("Login Successful");
      // Go back to the page that asked for a login, if there was one.
      navigate(location.state?.from ?? "/");
    } catch (error) {
      toast.error(error.message);
      setIsLoading(false);
    }
  };

  const handleSignupClick = () => {
    navigate('/signup', { state: location.state }); // Navigate to the signup page
  };

  return (
    <div>
          
      <section className={`min-h-screen flex items-center justify-center ${isDarkMode ? "bg-purple-700" : "bg-white"}`}>
        <div className="flex flex-col md:flex-row items-center justify-center w-full max-w-4xl">
          
          {/* Left Section (Image) */}
          <div className="md:w-1/2 p-4 m-4">
            <img
              className="rounded-xl shadow-xl w-full h-auto"
              src={loginImage}
              alt="Login Illustration"
            />
          </div>

          {/* Right Section (Login Form) */}
          <div className={`md:w-1/2 p-6 md:pl-12 bg-white rounded-lg shadow-lg text-purple-700 ${isDarkMode ? "bg-purple-700" : "bg-white"}`}>
            <h2 className="text-2xl font-bold mb-6 text-center">
              Login Form
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label htmlFor="login-email" className="block mb-2 text-purple-700">Email:</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  placeholder="Enter your email"
                  name="email"
                  value={user.email}
                  onChange={handleInput}
                  autoComplete='off'
                  className="w-full px-4 py-2 rounded-md border border-gray-300"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="login-password" className="block mb-2 text-purple-700">Password:</label>
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  name="password"
                  value={user.password}
                  onChange={handleInput}
                  autoComplete='off'
                  className="w-full px-4 py-2 rounded-md border border-gray-300"
                />
              </div>

              <button
                type='submit'
                disabled={isLoading}
                className={`w-full py-2 px-4 rounded-md text-white bg-purple-700 flex items-center justify-center mb-4`}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24"></svg>
                    Logging in...
                  </>
                ) : (
                  "Login"
                )}
              </button>
            </form>
            {/* Signup Button */}
            <button
              onClick={handleSignupClick} // Navigate to signup
              className={`w-full py-2 px-4 rounded-md text-white bg-purple-700 flex items-center justify-center mb-4`}
            >
              Make a new account
            </button>

            <div className="flex items-center justify-center gap-4 mb-4">
              <button className="flex items-center justify-center w-full px-4 py-2 border rounded-md">
                <img src={googleLogo} alt="Google Logo" className="w-6 h-6 mr-2" />
                Login with Google
              </button>
              <button className="flex items-center justify-center w-full px-4 py-2 border rounded-md">
                <img src={microsoftLogo} alt="Microsoft Logo" className="w-6 h-6 mr-2" />
                Login with Microsoft
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Login;
