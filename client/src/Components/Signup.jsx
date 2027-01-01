import React, { useState } from 'react';
import googleLogo from '../assets/google-icon.svg'; // Ensure you have the logo assets
import microsoftLogo from '../assets/microsoft-icon.svg';
import { useLocation, useNavigate } from 'react-router-dom'; // Import the hook for navigation
import { toast } from 'react-toastify';
import { api } from '../api';


const Signup = ({ isDarkMode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
  });



  const handleInput = (e) => {
    let name = e.target.name;
    let value = e.target.value;


    setUser({
      ...user,
      [name]: value,
    });



  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api('/api/auth/register', { method: 'POST', body: user });
      toast.success("User Registered Successfully");
      navigate("/login", { state: location.state });
    } catch (error) {
      toast.error(error.message);
      setIsLoading(false);
    }
  };

  return (
    <div>
      <section className={` pt-24 pb-8 flex items-center justify-center ${isDarkMode ? "bg-purple-700" : "bg-white"}`}>
        <div className="flex flex-col md:flex-row items-center justify-center w-full max-w-4xl">



          {/* Right Section (Signup Form) */}
          <div className={` border-purple-700  border-2
            
            
            
            
            md:w-1/2 p-6 md:pl-12 bg-white rounded-lg shadow-lg ${isDarkMode ? "bg-purple-700 text-white" : "bg-white text-black"}`}>
            <h2 className="text-2xl font-bold mb-6 text-center  text-purple-700">Signup Form</h2>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label htmlFor="signup-username" className="block mb-2  text-purple-700">Username:</label>
                <input
                  id="signup-username"
                  type="text"
                  required
                  minLength={3}
                  name="username"
                  value={user.username}
                  onChange={handleInput}
                  autoComplete='off'

                  placeholder="Enter your username"
                  className="w-full px-4 py-2 rounded-md border  text-purple-700 border-gray-300"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="signup-email" className="block mb-2  text-purple-700">Email:</label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  name="email"
                  value={user.email}
                  onChange={handleInput}
                  autoComplete='off'

                  placeholder="Enter your email"
                  className="w-full px-4 py-2 rounded-md border text-purple-700 border-gray-300"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="signup-phone" className="block mb-2 text-purple-700">Phone:</label>
                <input
                  id="signup-phone"
                  type="tel"
                  required
                  minLength={10}
                  name="phone"
                  value={user.phone}
                  onChange={handleInput}
                  autoComplete='off'

                  placeholder="Enter your phone number"
                  className="w-full px-4 py-2 rounded-md border text-purple-700 border-gray-300"
                />
              </div>

              <div className="mb-4">
                <label htmlFor="signup-password" className="block mb-2 text-purple-700">Password:</label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={8}
                  name="password"
                  value={user.password}
                  autoComplete='off'

                  onChange={handleInput}
                  placeholder="Enter your password"
                  className="w-full px-4 py-2 rounded-md border text-purple-700 border-gray-300"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 px-4 rounded-md text-white bg-purple-700 flex items-center justify-center mb-4"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24"></svg>
                    Signing up...
                  </>
                ) : (
                  "Signup"
                )}
              </button>
            </form>

            <div className="flex items-center justify-center gap-4 ">
              <button className=" text-purple-700 flex items-center justify-center w-full px-4 py-2 border rounded-md">
                <img src={googleLogo} alt="Google Logo" className="w-6 h-6 mr-2" />
                Signup with Google
              </button>
              <button className="  text-purple-700 flex items-center justify-center w-full px-4 py-2 border rounded-md">
                <img src={microsoftLogo} alt="Microsoft Logo" className="w-6 h-6 mr-2" />
                Signup with Microsoft
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Signup;
