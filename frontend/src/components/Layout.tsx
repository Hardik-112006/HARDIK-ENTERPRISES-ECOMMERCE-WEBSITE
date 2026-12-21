import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { HospitalBackground } from './HospitalBackground';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative flex min-h-screen flex-col">
      <HospitalBackground />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
};
