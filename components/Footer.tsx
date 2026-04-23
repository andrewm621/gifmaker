"use client";

import { Heart, ExternalLink, Bug } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border mt-8 pt-4 pb-6 text-center text-xs text-text-muted">
      <p className="flex items-center justify-center gap-1">
        Made with <Heart size={12} className="text-danger" /> — All processing happens in your browser. No data is uploaded.
      </p>
      <div className="mt-2 flex items-center justify-center gap-4">
        <a
          href="https://github.com/andrewm621/gifmaker"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 hover:text-text-secondary transition-colors"
        >
          <ExternalLink size={12} /> GitHub
        </a>
        <a
          href="https://github.com/andrewm621/gifmaker/issues/new"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 hover:text-text-secondary transition-colors"
        >
          <Bug size={12} /> Report a Bug
        </a>
      </div>
    </footer>
  );
}
