import React from "react";
import { COMPANY_FACTS } from "@/constants/companyFacts";

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
      <div className="max-w-7xl mx-auto px-4">
        © {new Date().getFullYear()} {COMPANY_FACTS.brandName}. All Rights Reserved.
      </div>
    </footer>
  );
};
