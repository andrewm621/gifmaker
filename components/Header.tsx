"use client";

import { Film } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="border-b border-border pb-4 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Film size={22} className="text-accent" /> GIF Maker
          </h1>
          <p className="text-sm text-text-muted">
            Create animated GIFs — entirely in your browser
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="text-xs text-text-muted">
            by{" "}
            <a
              href="https://github.com/andrewm621"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-secondary hover:text-accent transition-colors"
            >
              Andrew Miller
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
