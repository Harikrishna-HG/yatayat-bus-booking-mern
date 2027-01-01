import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { api } from "./api";
import NavBar from "./Components/NavBar";
import HeroSection from "./Components/HeroSection";
import Card from "./Components/Card";
import About from "./Components/About";
import Accordion from "./Components/Accordion";
import Contact from "./Components/Contact";
import MapIframe from "./Components/MapIframe";
import Footer from "./Components/Footer";
import ScrollToTop from "./Components/ScrollToTop";

// The home page loads up front. Other pages load when they are first opened.
const Login = lazy(() => import("./Components/Login"));
const Logout = lazy(() => import("./Components/Logout"));
const Signup = lazy(() => import("./Components/Signup"));
const BookNow = lazy(() => import("./Components/BookNow"));
const MyBookings = lazy(() => import("./Components/MyBookings"));
const BusCard = lazy(() => import("./Components/BusCard"));
const Page = lazy(() => import("./Components/Page"));
const Team = lazy(() => import("./Components/Team"));
const NotFound = lazy(() => import("./Components/NotFound"));

const App = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [user, setUser] = useState(null);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);
  const sessionCheck = useRef(null);

  // Login and logout cancel a session check that is still running, so an old answer cannot win.
  const changeUser = useCallback((nextUser) => {
    sessionCheck.current?.abort();
    setUser(nextUser);
  }, []);
  const handleLogout = useCallback(() => changeUser(null), [changeUser]);

  // Restore the session after a page reload. The site still works if the API is down.
  useEffect(() => {
    const controller = new AbortController();
    sessionCheck.current = controller;
    api("/api/auth/me", { signal: controller.signal })
      .then(({ data }) => setUser(data.user))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <BrowserRouter>
    <ScrollToTop />
      <div className={isDarkMode ? "bg-purple-700 text-white" : "bg-white text-purple-700"}>
        <NavBar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} toggleMenu={toggleMenu} isMenuOpen={isMenuOpen} user={user} />

        <Suspense fallback={<p className="min-h-screen pt-32 text-center">Loading...</p>}>
        <Routes>
          <Route path="/" element={<><HeroSection isDarkMode={isDarkMode} /><Card isDarkMode={isDarkMode} /><About isDarkMode={isDarkMode} /><Accordion isDarkMode={isDarkMode} /><Contact isDarkMode={isDarkMode} /></>} />
          <Route path="/login" element={<Login isDarkMode={isDarkMode} onLogin={changeUser} />} />
          <Route path="/loginout" element={<Logout onLogout={handleLogout} />} />
          <Route path="/booknow" element={<BookNow user={user} />} />
          <Route path="/mybookings" element={<MyBookings />} />
          <Route path="/about" element={<><Card isDarkMode={isDarkMode} element='pt-20' /><About isDarkMode={isDarkMode} /></>} />
          <Route path="/accordion" element={<Accordion isDarkMode={isDarkMode} />} />
          <Route path="/contact" element={<><Contact isDarkMode={isDarkMode} /><Team isDarkMode={isDarkMode}/></>} />
          <Route path="/pages" element={<Page />} />
          <Route path="/signup" element={<Signup isDarkMode={isDarkMode} />} />

          <Route path="/faq" element={<Accordion isDarkMode={isDarkMode}/>} />
          <Route path="/services" element={<><About isDarkMode={isDarkMode}/> <Accordion isDarkMode={isDarkMode}/></>} />
          <Route path="/bus" element={<BusCard />} />
          <Route path="/team" element={<Team isDarkMode={isDarkMode} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>

        <MapIframe />
        <Footer isDarkMode={isDarkMode} />
      </div>

    </BrowserRouter>
  );
};

export default App;
