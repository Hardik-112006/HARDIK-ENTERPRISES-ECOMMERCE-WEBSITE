import React from 'react';

export const HospitalBackground: React.FC = () => {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat blur-[0.5px]"
        style={{ backgroundImage: "url('/ege-surfaces.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-white/[0.66]"
      />
    </>
  );
};
