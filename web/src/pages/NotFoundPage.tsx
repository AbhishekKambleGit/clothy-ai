import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Primitives';

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-20 text-center">
    <p className="font-mono-code text-xs font-bold uppercase tracking-widest text-[#A85238]">
      HTTP 404 • Route Not Found
    </p>
    <h1 className="mt-2 font-editorial text-4xl font-semibold text-[#40382F]">
      Studio Page Not Found
    </h1>
    <p className="mt-3 text-sm text-[#756B61]">
      The route you requested does not exist in Clothy AI. Return to the Customer Fashion Studio or
      the Store Owner Administration portal below without losing your active session.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Link to="/">
        <Button variant="primary">Customer Studio Home</Button>
      </Link>
      <Link to="/studio/upload">
        <Button variant="outline">Virtual Try-On Studio</Button>
      </Link>
      <Link to="/admin/dashboard">
        <Button variant="ghost">Admin Dashboard</Button>
      </Link>
    </div>
  </div>
);
