import React from 'react';

export const ProductGridSkeleton: React.FC<{ count?: number; columnsClass?: string }> = ({
  count = 6,
  columnsClass = 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3',
}) => {
  return (
    <div className={columnsClass} aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-80 animate-pulse rounded-[14px] border border-[#E8EEEE] bg-white p-4"
        >
          <div className="mb-4 h-40 rounded-xl bg-[#F8FAFA]" />
          <div className="mb-2 h-4 w-1/3 rounded bg-[#E0F0F0]/60" />
          <div className="mb-2 h-5 w-3/4 rounded bg-[#F8FAFA]" />
          <div className="h-4 w-1/2 rounded bg-[#F8FAFA]" />
        </div>
      ))}
    </div>
  );
};

export const CategoryGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading categories">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="h-32 animate-pulse rounded-[14px] border border-[#E8EEEE] bg-[#F8FAFA]" />
    ))}
  </div>
);
