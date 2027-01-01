import React, { useState } from 'react';
import Sidebar from './Sidebar';
import PassengerTable from './PassengerTable';
import BookingTable from './BookingTable';
import BusCard  from './BusCard';
import BusTable from './BusTable';
import ContactInfo from './ContactInfo';
import Overview from './Overview';
import RoutesPage from './RoutesPage';
import SeatsPage from './SeatsPage';
import TripsPage from './TripsPage';

const Dashboard = ({ img, onSignOut, onSessionExpired }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // To track active tab
  const [seatsTripId, setSeatsTripId] = useState(null); // Trip shown on the Seats page

  const showSeats = (tripId) => {
    setSeatsTripId(tripId);
    setActiveTab('seats');
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-30 w-64 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          setActiveTab={setActiveTab}
        />
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between p-4 shadow-md bg-white">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="text-2xl md:hidden"
          >
            ☰
          </button>
          <h1 className="md:text-2xl text-lg font-semibold">Welcome, Admin</h1>
          <div className="flex items-center space-x-2 md:space-x-4">
            {/* Admin Photo */}
            <img
              src={img}
              alt="Admin"
              className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-white"
            />
            {/* Sign Out Button */}
            <button onClick={onSignOut} className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 md:px-4 md:py-2 rounded-lg text-xs md:text-sm">
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {/* Conditional Rendering based on activeTab */}
          {activeTab === 'dashboard' && (
            <Overview setActiveTab={setActiveTab} onSessionExpired={onSessionExpired} />
          )}

          {activeTab === 'passengers' && <PassengerTable onSessionExpired={onSessionExpired} />}
          {activeTab === 'booking' && <BookingTable onSessionExpired={onSessionExpired} />}
          {activeTab === 'routes' && <RoutesPage onSessionExpired={onSessionExpired} />}
          {activeTab === 'trips' && <TripsPage onSessionExpired={onSessionExpired} onShowSeats={showSeats} />}
          {activeTab === 'seats' && (
            <SeatsPage tripId={seatsTripId} onChooseTrip={() => setActiveTab('trips')} onSessionExpired={onSessionExpired} />
          )}
          {activeTab === 'buses' && <BusTable onSessionExpired={onSessionExpired} />}
          {activeTab === 'contacts' && <ContactInfo onSessionExpired={onSessionExpired} />}
          {activeTab === 'addbuses' && <BusCard onSessionExpired={onSessionExpired} />}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;

