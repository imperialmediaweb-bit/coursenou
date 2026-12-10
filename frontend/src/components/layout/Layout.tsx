import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import { HomeFooter as Footer } from '../home/HomeSections';

const Layout = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  return (
    <div className="flex flex-col min-h-screen bg-base font-sans">
      <Navbar />
      <main className="flex flex-1 flex-col">
        {isAdmin ? (
          <div className="paper-grain relative flex-1 bg-[#EAE3D5] text-ink">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
              <Outlet />
            </div>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
