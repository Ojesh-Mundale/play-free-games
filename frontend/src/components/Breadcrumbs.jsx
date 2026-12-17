import React from "react";
import { ChevronRight } from "lucide-react";

export default function Breadcrumbs({ items = [], onNavigate }) {
  if (!items || items.length === 0) return null;
  return (
    <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={item.path || item.name || idx}>
            {idx > 0 && (
              <ChevronRight
                size={14}
                strokeWidth={2.2}
                className="pf-crumb-sep"
                aria-hidden="true"
              />
            )}
            {isLast ? (
              <span className="pf-crumb-current" aria-current="page">
                {item.name}
              </span>
            ) : (
              <a
                href={item.path}
                className="pf-crumb-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.(item.path);
                }}
              >
                {item.name}
              </a>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
