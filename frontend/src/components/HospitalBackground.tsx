import React from 'react';

export const HospitalBackground: React.FC = () => {
  const imageUrl = `${import.meta.env.BASE_URL}ege-surfaces.jpg`;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat blur-[0.5px]"
        style={{ backgroundImage: `url('${imageUrl}')` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-white/[0.66]"
      />
    </>
  );
};
