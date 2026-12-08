import React, { useEffect, useState } from 'react';

export function RouteLoadingSkeleton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      className={`min-h-[60vh] w-full px-4 py-6 sm:px-6 lg:px-8 transition-opacity duration-150 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      role="status"
      aria-label="Loading page content"
    >
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="h-9 w-52 skeleton rounded-lg" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 skeleton rounded-xl" />
          ))}
        </div>
        <div className="h-64 skeleton rounded-xl" />
      </div>
    </div>
  );
}

export default RouteLoadingSkeleton;
