import React from 'react';
import { Link } from 'react-router-dom';

function Footer(): React.ReactElement {
  return (
    <footer className="mt-12 border-t border-border py-6 text-center text-sm text-muted-foreground">
      <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0">
        <Link to="/gifts" className="inline-flex min-h-11 items-center px-2 hover:underline">Gift Ideas</Link>
        <Link to="/examples" className="inline-flex min-h-11 items-center px-2 hover:underline">Examples</Link>
        <Link to="/collect" className="inline-flex min-h-11 items-center px-2 hover:underline">Group Collage</Link>
        <Link to="/photographers" className="inline-flex min-h-11 items-center px-2 hover:underline">Photographers</Link>
        <Link to="/terms" className="inline-flex min-h-11 items-center px-2 hover:underline">Terms of Service</Link>
        <Link to="/privacy" className="inline-flex min-h-11 items-center px-2 hover:underline">Privacy Policy</Link>
        <Link to="/refund-policy" className="inline-flex min-h-11 items-center px-2 hover:underline">Refund &amp; Return Policy</Link>
        <Link to="/support" className="inline-flex min-h-11 items-center px-2 hover:underline">Support</Link>
      </nav>
      <p className="mt-3">&copy; {new Date().getFullYear()} Collage Creations</p>
    </footer>
  );
}

export default Footer;
