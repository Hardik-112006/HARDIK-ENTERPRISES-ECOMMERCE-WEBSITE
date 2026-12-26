import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { HospitalBackground } from './HospitalBackground';
import { WhatsAppFloatingButton } from './WhatsAppFloatingButton';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="relative flex min-h-screen flex-col">
      <HospitalBackground />
      <Navbar />
      <main className="relative z-10 flex-1">{children}</main>
      <Footer />
      <WhatsAppFloatingButton />
    </div>
  );
};
