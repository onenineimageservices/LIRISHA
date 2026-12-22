"use client";

import React, { createContext, useContext } from "react";

// Server-decided (middleware + root layout) visibility of public pricing.
// India = hidden everywhere public; outside India / unknown = shown.
// Admin never consumes this context, so the pricing editor stays usable
// from India.
const GeoPricingContext = createContext<{ showPricing: boolean }>({
  showPricing: true,
});

export function GeoPricingProvider({
  showPricing,
  children,
}: {
  showPricing: boolean;
  children: React.ReactNode;
}) {
  return (
    <GeoPricingContext.Provider value={{ showPricing }}>
      {children}
    </GeoPricingContext.Provider>
  );
}

export function useShowPricing(): boolean {
  return useContext(GeoPricingContext).showPricing;
}
